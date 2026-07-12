import { router, publicProcedure } from '../trpc';
import { z } from 'zod';
import { UserProfile } from '@/models/UserProfile.models';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ToolUsageModel = any;

// Variable reference so prettier cannot collapse ['then'] → then: (which SonarQube flags as a thenable)
const THEN = 'then';

function makeStartDate(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function topNMetadata(
  col: ToolUsageModel,
  baseMatch: object,
  metaField: string,
  limit = 10
) {
  const pipeline: object[] = [
    { $match: { ...baseMatch, [metaField]: { $exists: true, $ne: '' } } },
    { $group: { _id: `$${metaField}`, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ];
  if (limit > 0) pipeline.push({ $limit: limit });
  return col.aggregate(pipeline);
}

// Computes current/longest streak from a set of YYYY-MM-DD activity dates.
// "Current" still counts if the user was active yesterday but not yet today.
function computeStreak(dates: string[]): { current: number; longest: number } {
  const unique = Array.from(new Set(dates)).sort();
  if (unique.length === 0) return { current: 0, longest: 0 };

  const dateSet = new Set(unique);
  const oneDay = 24 * 60 * 60 * 1000;
  const toTime = (s: string) => new Date(`${s}T00:00:00Z`).getTime();

  let longest = 1;
  let run = 1;
  for (let i = 1; i < unique.length; i++) {
    const diff = (toTime(unique[i]) - toTime(unique[i - 1])) / oneDay;
    run = diff === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayStr = new Date(Date.now() - oneDay).toISOString().slice(0, 10);
  let cursorTime: number;
  if (dateSet.has(todayStr)) cursorTime = toTime(todayStr);
  else if (dateSet.has(yesterdayStr)) cursorTime = toTime(yesterdayStr);
  else return { current: 0, longest };

  let current = 0;
  while (dateSet.has(new Date(cursorTime).toISOString().slice(0, 10))) {
    current += 1;
    cursorTime -= oneDay;
  }
  return { current, longest };
}

function streakBucket(current: number): string {
  if (current === 0) return '0';
  if (current <= 3) return '1';
  if (current <= 7) return '4';
  if (current <= 14) return '8';
  if (current <= 30) return '15';
  return '30+';
}

function dailyTrendPipeline(col: ToolUsageModel, baseMatch: object) {
  return col.aggregate([
    { $match: baseMatch },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        total: { $sum: 1 },
        success: { $sum: { $cond: ['$success', 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);
}

export const statsRouter = router({
  getStudyPlans: publicProcedure
    .input(
      z.object({
        page: z.number().default(1),
        limit: z.number().default(20),
        search: z.string().optional(),
        level: z.string().optional(),
        sortBy: z
          .enum([
            'createdAt',
            'totalDays',
            'hoursPerDay',
            'currentStreak',
            'longestStreak',
          ])
          .default('createdAt'),
        sortDir: z.enum(['asc', 'desc']).default('desc'),
      })
    )
    .query(async (opts) => {
      const { input } = opts;
      const col = opts.ctx.db.StudyPlan;
      const skip = (input.page - 1) * input.limit;

      const andConditions: object[] = [];
      if (input.search) {
        const re = { $regex: input.search, $options: 'i' };
        andConditions.push({ $or: [{ company: re }, { email: re }] });
      }
      if (input.level) andConditions.push({ experienceLevel: input.level });

      const sortStage: Record<string, 1 | -1> = {
        [input.sortBy]: input.sortDir === 'asc' ? 1 : -1,
      };
      if (input.sortBy !== 'createdAt') sortStage.createdAt = -1;

      const pipeline: object[] = [
        {
          $lookup: {
            from: 'userprofiles',
            localField: 'userId',
            foreignField: 'userId',
            as: '_profile',
          },
        },
        {
          $addFields: {
            email: {
              $ifNull: [{ $arrayElemAt: ['$_profile.email', 0] }, null],
            },
          },
        },
        { $project: { _profile: 0, days: 0, overview: 0 } },
        ...(andConditions.length > 0
          ? [{ $match: { $and: andConditions } }]
          : []),
        {
          $facet: {
            data: [
              { $sort: sortStage },
              { $skip: skip },
              { $limit: input.limit },
            ],
            total: [{ $count: 'n' }],
          },
        },
      ];

      const [result] = await col.aggregate(pipeline);
      const plans =
        (result as { data: unknown[]; total: { n: number }[] }).data ?? [];
      const total =
        (result as { data: unknown[]; total: { n: number }[] }).total[0]?.n ??
        0;

      return {
        plans,
        total,
        page: input.page,
        totalPages: Math.ceil(total / input.limit),
      };
    }),

  getStudyPlanAggStats: publicProcedure
    .input(z.object({ days: z.number().default(30) }))
    .query(async (opts) => {
      const col = opts.ctx.db.StudyPlan;
      const since = makeStartDate(opts.input.days);
      const match = { createdAt: { $gte: since } };

      const [
        overall,
        topCompanies,
        topRoles,
        expLevels,
        dailyTrend,
        planDuration,
        streakDist,
      ] = await Promise.all([
        col.aggregate([
          { $match: match },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              uniqueUsers: { $addToSet: '$userId' },
              avgDays: { $avg: '$totalDays' },
              avgHours: { $avg: '$hoursPerDay' },
              avgStreak: { $avg: '$currentStreak' },
              maxStreak: { $max: '$longestStreak' },
              activeStreaks: {
                $sum: { $cond: [{ $gt: ['$currentStreak', 0] }, 1, 0] },
              },
            },
          },
          {
            $project: {
              _id: 0,
              total: 1,
              activeStreaks: 1,
              maxStreak: 1,
              uniqueUsers: { $size: '$uniqueUsers' },
              avgDays: { $round: ['$avgDays', 1] },
              avgHours: { $round: ['$avgHours', 1] },
              avgStreak: { $round: ['$avgStreak', 1] },
            },
          },
        ]),
        col.aggregate([
          { $match: match },
          { $group: { _id: '$company', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ]),
        col.aggregate([
          { $match: match },
          { $group: { _id: '$targetRole', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ]),
        col.aggregate([
          { $match: match },
          { $group: { _id: '$experienceLevel', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        col.aggregate([
          { $match: match },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        col.aggregate([
          { $match: match },
          {
            $bucket: {
              groupBy: '$totalDays',
              boundaries: [7, 15, 22, 31, 61, 91],
              default: '90+',
              output: { count: { $sum: 1 } },
            },
          },
        ]),
        col.aggregate([
          { $match: { ...match, longestStreak: { $gt: 0 } } },
          {
            $bucket: {
              groupBy: '$longestStreak',
              boundaries: [1, 4, 8, 15, 31],
              default: '30+',
              output: { count: { $sum: 1 } },
            },
          },
        ]),
      ]);

      return {
        overall: overall[0] ?? {
          total: 0,
          uniqueUsers: 0,
          avgDays: 0,
          avgHours: 0,
          avgStreak: 0,
          maxStreak: 0,
          activeStreaks: 0,
        },
        topCompanies,
        topRoles,
        expLevels,
        dailyTrend,
        planDuration,
        streakDist,
      };
    }),

  getDistinctTools: publicProcedure.query(async (opts) => {
    const col = opts.ctx.db.ToolUsage;
    const tools = await col.distinct('tool');
    const recent = await col
      .find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select('tool action createdAt')
      .lean();
    return { tools, recent };
  }),

  getToolUsageStats: publicProcedure
    .input(
      z.object({
        days: z.number().default(30),
      })
    )
    .query(async (opts) => {
      const { input } = opts;
      const db = opts.ctx.db;

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const baseMatch = {
        createdAt: { $gte: startDate },
        tool: { $nin: ['resume_builder', 'job_tracker'] },
      };

      // Total tool usage by type
      const toolUsageByType = await db.ToolUsage.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: '$tool',
            count: { $sum: 1 },
            successCount: { $sum: { $cond: ['$success', 1, 0] } },
            avgResponseTime: { $avg: '$responseTimeMs' },
          },
        },
        { $sort: { count: -1 } },
      ]);

      // Success rate by tool
      const successRateByTool = await db.ToolUsage.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: '$tool',
            total: { $sum: 1 },
            success: { $sum: { $cond: ['$success', 1, 0] } },
          },
        },
        {
          $project: {
            tool: '$_id',
            _id: 0,
            total: 1,
            success: 1,
            successRate: {
              $round: [
                { $multiply: [{ $divide: ['$success', '$total'] }, 100] },
                2,
              ],
            },
          },
        },
        { $sort: { total: -1 } },
      ]);

      // Usage trends over time
      const usageTrends = await db.ToolUsage.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
            successCount: { $sum: { $cond: ['$success', 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      // Action breakdown
      const actionBreakdown = await db.ToolUsage.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: '$action',
            count: { $sum: 1 },
            successCount: { $sum: { $cond: ['$success', 1, 0] } },
          },
        },
        { $sort: { count: -1 } },
      ]);

      // Overall stats
      const overallStats = await db.ToolUsage.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: null,
            totalUsage: { $sum: 1 },
            successCount: { $sum: { $cond: ['$success', 1, 0] } },
            failureCount: { $sum: { $cond: ['$success', 0, 1] } },
            avgResponseTime: { $avg: '$responseTimeMs' },
            maxResponseTime: { $max: '$responseTimeMs' },
            minResponseTime: { $min: '$responseTimeMs' },
            uniqueUsers: { $addToSet: '$userId' },
          },
        },
        {
          $project: {
            _id: 0,
            totalUsage: 1,
            successCount: 1,
            failureCount: 1,
            successRate: {
              $round: [
                {
                  $multiply: [
                    { $divide: ['$successCount', '$totalUsage'] },
                    100,
                  ],
                },
                2,
              ],
            },
            avgResponseTime: { $round: ['$avgResponseTime', 2] },
            maxResponseTime: 1,
            minResponseTime: 1,
            uniqueUsers: { $size: '$uniqueUsers' },
          },
        },
      ]);

      return {
        toolUsageByType,
        successRateByTool,
        usageTrends,
        actionBreakdown,
        overallStats: overallStats[0] || {
          totalUsage: 0,
          successCount: 0,
          failureCount: 0,
          successRate: 0,
          avgResponseTime: 0,
          maxResponseTime: 0,
          minResponseTime: 0,
          uniqueUsers: 0,
        },
      };
    }),

  getToolDetailStats: publicProcedure
    .input(
      z.object({
        tool: z.string(),
        days: z.number().default(30),
      })
    )
    .query(async (opts) => {
      const { input } = opts;
      const db = opts.ctx.db;

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const detailStats = await db.ToolUsage.aggregate([
        {
          $match: {
            tool: input.tool,
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: '$action',
            count: { $sum: 1 },
            successCount: { $sum: { $cond: ['$success', 1, 0] } },
            avgResponseTime: { $avg: '$responseTimeMs' },
          },
        },
        { $sort: { count: -1 } },
      ]);

      return detailStats;
    }),

  getResumeBuilderStats: publicProcedure
    .input(z.object({ days: z.number().default(30) }))
    .query(async (opts) => {
      const { input } = opts;
      const db = opts.ctx.db;

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const match = { tool: 'resume_builder', createdAt: { $gte: startDate } };

      const [actionCounts, dailyTrend, userBreakdown, uniqueUsersResult] =
        await Promise.all([
          db.ToolUsage.aggregate([
            { $match: match },
            { $group: { _id: '$action', count: { $sum: 1 } } },
          ]),
          db.ToolUsage.aggregate([
            { $match: match },
            {
              $group: {
                _id: {
                  date: {
                    $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
                  },
                  action: '$action',
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { '_id.date': 1 } },
          ]),
          db.ToolUsage.aggregate([
            { $match: match },
            {
              $group: {
                _id: {
                  $cond: [
                    { $eq: ['$userId', 'guest'] },
                    'guest',
                    'authenticated',
                  ],
                },
                count: { $sum: 1 },
              },
            },
          ]),
          db.ToolUsage.aggregate([
            { $match: match },
            { $group: { _id: '$userId' } },
            { $count: 'total' },
          ]),
        ]);

      const actions: Record<string, number> = {};
      actionCounts.forEach((a: { _id: string; count: number }) => {
        actions[a._id] = a.count;
      });

      const opens = actions['open'] || 0;
      const downloads = actions['download'] || 0;
      const saves = actions['save'] || 0;
      const updates = actions['update'] || 0;

      return {
        summary: {
          opens,
          downloads,
          saves,
          updates,
          total: opens + downloads + saves + updates,
          downloadRate:
            opens > 0 ? Math.round((downloads / opens) * 100 * 100) / 100 : 0,
          saveRate:
            opens > 0 ? Math.round((saves / opens) * 100 * 100) / 100 : 0,
          uniqueUsers:
            (uniqueUsersResult[0] as { total: number } | undefined)?.total || 0,
        },
        dailyTrend,
        userBreakdown,
      };
    }),

  getJobTrackerStats: publicProcedure
    .input(z.object({ days: z.number().default(1) }))
    .query(async (opts) => {
      const { input } = opts;
      const db = opts.ctx.db;

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      const match = { tool: 'job_tracker', createdAt: { $gte: startDate } };

      const [
        actionCounts,
        statusDistribution,
        statusTransitions,
        topCompanies,
        appliedFromSources,
        dailyTrend,
        topUsers,
      ] = await Promise.all([
        // Action counts
        db.ToolUsage.aggregate([
          { $match: match },
          { $group: { _id: '$action', count: { $sum: 1 } } },
        ]),

        // Status distribution from job_added metadata
        db.ToolUsage.aggregate([
          { $match: { ...match, action: 'job_added' } },
          { $group: { _id: '$metadata.status', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),

        // Status transitions (status_changed)
        db.ToolUsage.aggregate([
          { $match: { ...match, action: 'status_changed' } },
          {
            $group: {
              _id: {
                from: '$metadata.oldStatus',
                to: '$metadata.newStatus',
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ]),

        // Top companies applied to
        db.ToolUsage.aggregate([
          { $match: { ...match, action: 'job_added' } },
          { $group: { _id: '$metadata.companyName', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ]),

        // Applied from sources
        db.ToolUsage.aggregate([
          { $match: { ...match, action: 'job_added' } },
          { $group: { _id: '$metadata.appliedFrom', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),

        // Daily trend by action
        db.ToolUsage.aggregate([
          { $match: match },
          {
            $group: {
              _id: {
                date: {
                  $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
                },
                action: '$action',
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { '_id.date': 1 } },
        ]),

        // Top active users (from metadata.userEmail)
        db.ToolUsage.aggregate([
          { $match: { ...match, action: 'job_added' } },
          {
            $group: {
              _id: '$metadata.userEmail',
              name: { $first: '$metadata.userName' },
              jobsAdded: { $sum: 1 },
            },
          },
          { $sort: { jobsAdded: -1 } },
          { $limit: 10 },
        ]),
      ]);

      const actions: Record<string, number> = {};
      actionCounts.forEach((a: { _id: string; count: number }) => {
        actions[a._id] = a.count;
      });

      const uniqueUsersResult = await db.ToolUsage.aggregate([
        { $match: match },
        { $group: { _id: '$metadata.userEmail' } },
        { $count: 'total' },
      ]);

      return {
        summary: {
          jobsAdded: actions['job_added'] || 0,
          statusChanges: actions['status_changed'] || 0,
          jobsEdited: actions['job_edited'] || 0,
          jobsDeleted: actions['job_deleted'] || 0,
          totalEvents:
            (actions['job_added'] || 0) +
            (actions['status_changed'] || 0) +
            (actions['job_edited'] || 0) +
            (actions['job_deleted'] || 0),
          uniqueUsers:
            (uniqueUsersResult[0] as { total: number } | undefined)?.total || 0,
        },
        statusDistribution,
        statusTransitions,
        topCompanies,
        appliedFromSources,
        dailyTrend,
        topUsers,
      };
    }),

  getStudyPlanStats: publicProcedure
    .input(z.object({ days: z.number().default(30) }))
    .query(async (opts) => {
      const { input } = opts;
      const col = opts.ctx.db.ToolUsage;
      const match = {
        tool: 'study_plan',
        createdAt: { $gte: makeStartDate(input.days) },
      };

      const [
        overallResult,
        topCompanies,
        topRoles,
        experienceLevels,
        planConfig,
        dailyTrend,
      ] = await Promise.all([
        col.aggregate([
          { $match: match },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              successCount: { $sum: { $cond: ['$success', 1, 0] } },
              failureCount: { $sum: { $cond: ['$success', 0, 1] } },
              avgResponseTime: { $avg: '$responseTimeMs' },
              uniqueUsers: { $addToSet: '$userId' },
              avgTotalDays: { $avg: '$metadata.totalDays' },
              avgHoursPerDay: { $avg: '$metadata.hoursPerDay' },
            },
          },
          {
            $project: {
              _id: 0,
              total: 1,
              successCount: 1,
              failureCount: 1,
              avgResponseTime: { $round: ['$avgResponseTime', 0] },
              uniqueUsers: { $size: '$uniqueUsers' },
              avgTotalDays: { $round: ['$avgTotalDays', 1] },
              avgHoursPerDay: { $round: ['$avgHoursPerDay', 1] },
              successRate: {
                $round: [
                  {
                    $multiply: [
                      {
                        $cond: [
                          { $eq: ['$total', 0] },
                          0,
                          { $divide: ['$successCount', '$total'] },
                        ],
                      },
                      100,
                    ],
                  },
                  1,
                ],
              },
            },
          },
        ]),
        topNMetadata(col, match, 'metadata.company'),
        topNMetadata(col, match, 'metadata.targetRole'),
        topNMetadata(col, match, 'metadata.experienceLevel', 0),
        col.aggregate([
          { $match: { ...match, success: true } },
          {
            $addFields: {
              _days: { $toInt: { $ifNull: ['$metadata.totalDays', 0] } },
            },
          },
          {
            $addFields: {
              daysBucket: {
                $switch: {
                  branches: [
                    { case: { $lte: ['$_days', 7] }, [THEN]: '1–7 days' },
                    { case: { $lte: ['$_days', 14] }, [THEN]: '8–14 days' },
                    { case: { $lte: ['$_days', 21] }, [THEN]: '15–21 days' },
                    { case: { $lte: ['$_days', 30] }, [THEN]: '22–30 days' },
                    { case: { $lte: ['$_days', 60] }, [THEN]: '31–60 days' },
                    { case: { $lte: ['$_days', 90] }, [THEN]: '61–90 days' },
                  ],
                  default: '90+ days',
                },
              },
            },
          },
          { $group: { _id: '$daysBucket', count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ]),
        dailyTrendPipeline(col, match),
      ]);

      const overall = overallResult[0] ?? {
        total: 0,
        successCount: 0,
        failureCount: 0,
        avgResponseTime: 0,
        uniqueUsers: 0,
        avgTotalDays: 0,
        avgHoursPerDay: 0,
        successRate: 0,
      };

      return {
        overall,
        topCompanies,
        topRoles,
        experienceLevels,
        planConfig,
        dailyTrend,
      };
    }),

  getStudyPlanRaw: publicProcedure
    .input(
      z.object({ days: z.number().default(30), limit: z.number().default(200) })
    )
    .query(async (opts) => {
      const { input } = opts;
      const col = opts.ctx.db.ToolUsage;
      const docs = await col
        .find({
          tool: 'study_plan',
          createdAt: { $gte: makeStartDate(input.days) },
        })
        .sort({ createdAt: -1 })
        .limit(input.limit)
        .lean();

      const total = docs.length;
      const successCount = docs.filter(
        (d: { success?: boolean }) => d.success
      ).length;
      const failureCount = total - successCount;
      const responseTimes = docs
        .map((d: { responseTimeMs?: number }) => d.responseTimeMs ?? 0)
        .filter((t: number) => t > 0);
      const avgResponseTime =
        responseTimes.length > 0
          ? Math.round(
              responseTimes.reduce((a: number, b: number) => a + b, 0) /
                responseTimes.length
            )
          : 0;
      const uniqueUsers = new Set(
        docs.map((d: { userId?: string }) => d.userId)
      ).size;
      const successRate =
        total > 0 ? Math.round((successCount / total) * 1000) / 10 : 0;

      const companyCounts: Record<string, number> = {};
      const roleCounts: Record<string, number> = {};
      const levelCounts: Record<string, number> = {};
      const dayCounts: Record<string, number> = {};

      docs.forEach(
        (d: { metadata?: Record<string, unknown>; createdAt?: Date }) => {
          const m = d.metadata ?? {};
          if (m.company)
            companyCounts[m.company as string] =
              (companyCounts[m.company as string] ?? 0) + 1;
          if (m.targetRole)
            roleCounts[m.targetRole as string] =
              (roleCounts[m.targetRole as string] ?? 0) + 1;
          if (m.experienceLevel)
            levelCounts[m.experienceLevel as string] =
              (levelCounts[m.experienceLevel as string] ?? 0) + 1;
          const day = d.createdAt
            ? new Date(d.createdAt).toISOString().slice(0, 10)
            : null;
          if (day) dayCounts[day] = (dayCounts[day] ?? 0) + 1;
        }
      );

      const toSorted = (rec: Record<string, number>, limit = 10) =>
        Object.entries(rec)
          .sort((a, b) => b[1] - a[1])
          .slice(0, limit || undefined)
          .map(([_id, count]) => ({ _id, count }));

      return {
        overall: {
          total,
          successCount,
          failureCount,
          avgResponseTime,
          uniqueUsers,
          successRate,
          avgTotalDays: 0,
          avgHoursPerDay: 0,
        },
        topCompanies: toSorted(companyCounts),
        topRoles: toSorted(roleCounts),
        experienceLevels: toSorted(levelCounts, 0),
        planConfig: [],
        dailyTrend: Object.entries(dayCounts)
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([_id, total]) => ({ _id, total, success: total })),
      };
    }),

  getUserJobPipeline: publicProcedure
    .input(z.object({ days: z.number().default(30) }))
    .query(async (opts) => {
      const { input } = opts;
      const db = opts.ctx.db;

      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      // Get all jobs added per user, then reconstruct latest status
      // by applying status_changed events on top
      const jobsAdded = await db.ToolUsage.aggregate([
        {
          $match: {
            tool: 'job_tracker',
            action: 'job_added',
            createdAt: { $gte: startDate },
          },
        },
        { $sort: { createdAt: 1 } },
        {
          $group: {
            _id: '$metadata.userEmail',
            userName: { $first: '$metadata.userName' },
            jobs: {
              $push: {
                jobId: '$metadata.jobId',
                company: '$metadata.companyName',
                role: '$metadata.role',
                status: '$metadata.status',
                appliedFrom: '$metadata.appliedFrom',
                addedAt: '$createdAt',
              },
            },
          },
        },
        { $addFields: { totalJobs: { $size: '$jobs' } } },
        { $sort: { totalJobs: -1 } },
        { $limit: 100 },
      ]);

      // Fetch status_changed events to update job statuses
      const statusChanges = await db.ToolUsage.aggregate([
        {
          $match: {
            tool: 'job_tracker',
            action: 'status_changed',
            createdAt: { $gte: startDate },
          },
        },
        { $sort: { createdAt: 1 } },
        {
          $group: {
            _id: {
              userEmail: '$metadata.userEmail',
              jobId: '$metadata.jobId',
            },
            latestStatus: { $last: '$metadata.newStatus' },
          },
        },
      ]);

      // Build a lookup map for latest status by (userEmail, jobId)
      const statusMap = new Map<string, string>();
      statusChanges.forEach(
        (s: {
          _id: { userEmail: string; jobId: string };
          latestStatus: string;
        }) => {
          if (s._id.jobId) {
            statusMap.set(`${s._id.userEmail}::${s._id.jobId}`, s.latestStatus);
          }
        }
      );

      // Merge latest status into each user's jobs
      const pipeline = jobsAdded.map(
        (user: {
          _id: string;
          userName: string;
          totalJobs: number;
          jobs: Array<{
            jobId?: string;
            company: string;
            role?: string;
            status: string;
            appliedFrom: string;
            addedAt: string;
          }>;
        }) => ({
          email: user._id,
          userName: user.userName,
          totalJobs: user.totalJobs,
          jobs: user.jobs.map((job) => ({
            ...job,
            status:
              (job.jobId && statusMap.get(`${user._id}::${job.jobId}`)) ||
              job.status ||
              'Applied',
          })),
        })
      );

      return pipeline;
    }),

  getDsaSheetAggStats: publicProcedure
    .input(z.object({ days: z.number().default(30) }))
    .query(async (opts) => {
      const db = opts.ctx.db;
      const since = makeStartDate(opts.input.days);
      const sinceStr = since.toISOString().slice(0, 10);

      interface ProgressDoc {
        userId: string;
        sheet: string;
        completedProblemIds?: string[];
        activityDates?: string[];
      }

      const [progressDocs, sheetTotals, buddyStatusCounts] = await Promise.all([
        db.DsaSheetProgress.find({})
          .select('userId sheet completedProblemIds activityDates')
          .lean() as unknown as Promise<ProgressDoc[]>,
        db.DsaSheetProgress.aggregate([
          {
            $group: {
              _id: '$sheet',
              completions: { $sum: { $size: '$completedProblemIds' } },
              users: { $addToSet: '$userId' },
            },
          },
          {
            $project: {
              _id: 1,
              completions: 1,
              userCount: { $size: '$users' },
            },
          },
        ]),
        db.DsaBuddy.aggregate([
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
      ]);

      const byUser = new Map<
        string,
        { completed: number; dates: Set<string> }
      >();
      for (const doc of progressDocs) {
        const entry = byUser.get(doc.userId) ?? {
          completed: 0,
          dates: new Set<string>(),
        };
        entry.completed += doc.completedProblemIds?.length ?? 0;
        for (const d of doc.activityDates ?? []) entry.dates.add(d);
        byUser.set(doc.userId, entry);
      }

      let totalCompleted = 0;
      let activeStreaks = 0;
      let streakSum = 0;
      let maxStreak = 0;
      const streakBuckets: Record<string, number> = {
        '0': 0,
        '1': 0,
        '4': 0,
        '8': 0,
        '15': 0,
        '30+': 0,
      };
      const dailyActivity = new Map<string, Set<string>>();

      for (const [userId, entry] of Array.from(byUser.entries())) {
        totalCompleted += entry.completed;
        const { current, longest } = computeStreak(Array.from(entry.dates));
        if (current > 0) {
          activeStreaks += 1;
          streakSum += current;
        }
        if (longest > maxStreak) maxStreak = longest;
        streakBuckets[streakBucket(current)] += 1;

        for (const d of Array.from(entry.dates)) {
          if (d >= sinceStr) {
            if (!dailyActivity.has(d)) dailyActivity.set(d, new Set());
            dailyActivity.get(d)!.add(userId);
          }
        }
      }

      const dailyTrend = Array.from(dailyActivity.entries())
        .map(([date, users]) => ({ _id: date, count: users.size }))
        .sort((a, b) => (a._id < b._id ? -1 : 1));

      const buddyStatus = { pending: 0, accepted: 0, declined: 0 };
      for (const row of buddyStatusCounts as { _id: string; count: number }[]) {
        if (row._id in buddyStatus) {
          buddyStatus[row._id as keyof typeof buddyStatus] = row.count;
        }
      }

      return {
        overall: {
          totalUsers: byUser.size,
          totalCompleted,
          activeStreaks,
          avgStreak:
            activeStreaks > 0
              ? Math.round((streakSum / activeStreaks) * 10) / 10
              : 0,
          maxStreak,
          totalInvites:
            buddyStatus.pending + buddyStatus.accepted + buddyStatus.declined,
          acceptedBuddies: buddyStatus.accepted,
          pendingInvites: buddyStatus.pending,
        },
        sheetTotals,
        streakBuckets: Object.entries(streakBuckets).map(([_id, count]) => ({
          _id,
          count,
        })),
        buddyStatus: Object.entries(buddyStatus).map(([_id, count]) => ({
          _id,
          count,
        })),
        dailyTrend,
      };
    }),

  getDsaSheetUsers: publicProcedure
    .input(
      z.object({
        page: z.number().default(1),
        limit: z.number().default(20),
        search: z.string().optional(),
        sortBy: z
          .enum([
            'totalCompleted',
            'serviceCompleted',
            'productCompleted',
            'currentStreak',
            'longestStreak',
            'buddyCount',
            'lastActive',
          ])
          .default('totalCompleted'),
        sortDir: z.enum(['asc', 'desc']).default('desc'),
      })
    )
    .query(async (opts) => {
      const db = opts.ctx.db;
      const { input } = opts;

      interface ProgressDoc {
        userId: string;
        sheet: string;
        completedProblemIds?: string[];
        activityDates?: string[];
      }

      const progressDocs = (await db.DsaSheetProgress.find({})
        .select('userId sheet completedProblemIds activityDates')
        .lean()) as unknown as ProgressDoc[];

      const byUser = new Map<
        string,
        {
          serviceCompleted: number;
          productCompleted: number;
          dates: Set<string>;
        }
      >();
      for (const doc of progressDocs) {
        const entry = byUser.get(doc.userId) ?? {
          serviceCompleted: 0,
          productCompleted: 0,
          dates: new Set<string>(),
        };
        const count = doc.completedProblemIds?.length ?? 0;
        if (doc.sheet === 'service-based') entry.serviceCompleted += count;
        else if (doc.sheet === 'product-based') entry.productCompleted += count;
        for (const d of doc.activityDates ?? []) entry.dates.add(d);
        byUser.set(doc.userId, entry);
      }

      const userIds = Array.from(byUser.keys());
      const userIdSet = new Set(userIds);

      interface ProfileDoc {
        userId: string;
        email?: string;
        username?: string;
        firstname?: string;
        lastname?: string;
      }
      interface BuddyDoc {
        requesterId: string;
        recipientId: string;
      }

      const [profiles, acceptedBuddyRows] = await Promise.all([
        UserProfile.find({ userId: { $in: userIds } })
          .select('userId email username firstname lastname')
          .lean() as unknown as Promise<ProfileDoc[]>,
        db.DsaBuddy.find({
          status: 'accepted',
          $or: [
            { requesterId: { $in: userIds } },
            { recipientId: { $in: userIds } },
          ],
        })
          .select('requesterId recipientId')
          .lean() as unknown as Promise<BuddyDoc[]>,
      ]);

      const profileMap = new Map(profiles.map((p) => [p.userId, p]));
      const buddyCountMap = new Map<string, number>();
      for (const row of acceptedBuddyRows) {
        if (userIdSet.has(row.requesterId)) {
          buddyCountMap.set(
            row.requesterId,
            (buddyCountMap.get(row.requesterId) ?? 0) + 1
          );
        }
        if (userIdSet.has(row.recipientId)) {
          buddyCountMap.set(
            row.recipientId,
            (buddyCountMap.get(row.recipientId) ?? 0) + 1
          );
        }
      }

      const rows = userIds.map((userId) => {
        const entry = byUser.get(userId)!;
        const totalCompleted = entry.serviceCompleted + entry.productCompleted;
        const { current, longest } = computeStreak(Array.from(entry.dates));
        const sortedDates = Array.from(entry.dates).sort();
        const lastActive =
          sortedDates.length > 0 ? sortedDates[sortedDates.length - 1] : null;
        const profile = profileMap.get(userId);
        return {
          userId,
          email: profile?.email ?? null,
          username: profile?.username ?? null,
          name:
            profile?.firstname && profile?.lastname
              ? `${profile.firstname} ${profile.lastname}`
              : null,
          serviceCompleted: entry.serviceCompleted,
          productCompleted: entry.productCompleted,
          totalCompleted,
          currentStreak: current,
          longestStreak: longest,
          buddyCount: buddyCountMap.get(userId) ?? 0,
          lastActive,
        };
      });

      let filtered = rows;
      if (input.search) {
        const term = input.search.toLowerCase();
        filtered = rows.filter(
          (r) =>
            r.email?.toLowerCase().includes(term) ||
            r.username?.toLowerCase().includes(term) ||
            r.name?.toLowerCase().includes(term)
        );
      }

      filtered = [...filtered].sort((a, b) => {
        const av = a[input.sortBy] ?? (input.sortBy === 'lastActive' ? '' : 0);
        const bv = b[input.sortBy] ?? (input.sortBy === 'lastActive' ? '' : 0);
        if (av === bv) return 0;
        const cmp = av > bv ? 1 : -1;
        return input.sortDir === 'asc' ? cmp : -cmp;
      });

      const total = filtered.length;
      const start = (input.page - 1) * input.limit;
      const pageRows = filtered.slice(start, start + input.limit);

      return {
        users: pageRows,
        total,
        page: input.page,
        totalPages: Math.max(1, Math.ceil(total / input.limit)),
      };
    }),
});
