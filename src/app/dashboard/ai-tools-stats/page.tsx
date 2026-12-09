'use client';

import { useEffect, useState } from 'react';
import { trpc } from '@/app/_trpc/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PeriodSelector } from '@/app/dashboard/component/PeriodSelector';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Loader2, BookOpen, Users, CheckCircle2, Clock } from 'lucide-react';

interface ToolUsageStat {
  _id: string;
  count: number;
  successCount: number;
  avgResponseTime: number | null;
}

interface SuccessRateStat {
  tool: string;
  total: number;
  success: number;
  successRate: number;
}

interface UsageTrend {
  _id: string;
  count: number;
  successCount: number;
}

interface ActionStat {
  _id: string;
  count: number;
  successCount: number;
}

interface OverallStats {
  totalUsage: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  avgResponseTime: number;
  maxResponseTime: number;
  minResponseTime: number;
  uniqueUsers: number;
}

interface StatsData {
  toolUsageByType: ToolUsageStat[];
  successRateByTool: SuccessRateStat[];
  usageTrends: UsageTrend[];
  actionBreakdown: ActionStat[];
  overallStats: OverallStats;
}

interface StudyPlanData {
  overall: {
    total: number;
    successCount: number;
    failureCount: number;
    avgResponseTime: number;
    uniqueUsers: number;
    successRate: number;
    avgTotalDays: number;
    avgHoursPerDay: number;
  };
  topCompanies: { _id: string; count: number }[];
  topRoles: { _id: string; count: number }[];
  experienceLevels: { _id: string; count: number }[];
  planConfig: { _id: number | string; count: number }[];
  dailyTrend: { _id: string; total: number; success: number }[];
}

const COLORS = [
  '#3b82f6',
  '#ef4444',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
];

const STUDY_COLORS = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
];

const TOOL_NAMES: Record<string, string> = {
  resume_optimizer: 'Resume Optimizer',
  cover_letter: 'Cover Letter',
  job_finder: 'Job Finder',
  linkedin_optimizer: 'LinkedIn Optimizer',
  job_ready_score: 'Job Ready Score',
  mock_test: 'Mock Test',
  github_optimizer: 'GitHub Optimizer',
  study_plan: 'Study Plan Generator',
};

export default function AIToolsStats() {
  const [days, setDays] = useState(1);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [studyPlan, setStudyPlan] = useState<StudyPlanData | null>(null);
  const [loading, setLoading] = useState(true);
  const [studyLoading, setStudyLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    trpc.stats.getToolUsageStats
      .query({ days })
      .then(setStats)
      .catch((err) => console.error('Failed to fetch stats:', err))
      .finally(() => setLoading(false));
  }, [days]);

  useEffect(() => {
    setStudyLoading(true);
    trpc.stats.getStudyPlanStats
      .query({ days })
      .then((data) => {
        if (data.overall.total > 0) {
          setStudyPlan(data);
        } else {
          return trpc.stats.getStudyPlanRaw.query({ days }).then(setStudyPlan);
        }
      })
      .catch(() =>
        trpc.stats.getStudyPlanRaw
          .query({ days })
          .then(setStudyPlan)
          .catch(console.error)
      )
      .finally(() => setStudyLoading(false));
  }, [days]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="p-6">
        <p className="text-center text-gray-500">No data available</p>
      </div>
    );
  }

  const overall = stats.overallStats;

  const toolChartData = stats.toolUsageByType.map((item) => ({
    name: TOOL_NAMES[item._id] || item._id,
    value: item.count,
    success: item.successCount,
  }));

  const successRateData = stats.successRateByTool.map((item) => ({
    name: TOOL_NAMES[item.tool] || item.tool,
    rate: item.successRate,
    total: item.total,
  }));

  const trendData = stats.usageTrends.map((item) => ({
    date: item._id,
    usage: item.count,
    success: item.successCount,
  }));

  const actionData = stats.actionBreakdown.map((item) => ({
    action: item._id,
    count: item.count,
    success: item.successCount,
  }));

  const sp = studyPlan?.overall;
  const spTrend = (studyPlan?.dailyTrend ?? []).map((d) => ({
    date: d._id,
    total: d.total,
    success: d.success,
    failed: d.total - d.success,
  }));
  const spCompanies = (studyPlan?.topCompanies ?? []).slice(0, 8);
  const spRoles = (studyPlan?.topRoles ?? []).slice(0, 8);
  const spLevels = studyPlan?.experienceLevels ?? [];

  return (
    <div className="w-full mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">AI Tools Analytics</h1>
        <PeriodSelector value={days} onChange={setDays} />
      </div>

      {/* Overall Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{overall.totalUsage}</div>
            <p className="text-xs text-gray-500 mt-1">
              {overall.uniqueUsers} unique users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Success Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {overall.successRate}%
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {overall.successCount} successful
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Avg Response Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {overall.avgResponseTime}ms
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Max: {overall.maxResponseTime}ms
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Failed Operations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">
              {overall.failureCount}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {overall.totalUsage > 0
                ? ((overall.failureCount / overall.totalUsage) * 100).toFixed(2)
                : '0.00'}
              % failure rate
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Tool Usage Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={toolChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#3b82f6" name="Total Usage" />
                <Bar dataKey="success" fill="#10b981" name="Successful" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Success Rate by Tool</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={successRateData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis domain={[0, 100]} />
                <Tooltip formatter={(value) => `${value}%`} />
                <Bar dataKey="rate" fill="#ef4444" name="Success Rate %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Usage Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Usage Trend Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="usage"
                stroke="#3b82f6"
                name="Total Usage"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="success"
                stroke="#10b981"
                name="Successful"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Action Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Action Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={actionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ action, count }) => `${action}: ${count}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {actionData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tool Performance Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.toolUsageByType.map((tool) => (
                <div
                  key={tool._id}
                  className="flex items-center justify-between border-b pb-3"
                >
                  <div>
                    <p className="font-medium">
                      {TOOL_NAMES[tool._id] || tool._id}
                    </p>
                    <p className="text-sm text-gray-500">
                      {tool.count} total uses
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg">
                      {((tool.successCount / tool.count) * 100).toFixed(1)}%
                    </p>
                    <p className="text-sm text-gray-500">
                      Avg: {(tool.avgResponseTime ?? 0).toFixed(0)}ms
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Action Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Action Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-4 font-semibold">Action</th>
                  <th className="text-left py-2 px-4 font-semibold">
                    Total Count
                  </th>
                  <th className="text-left py-2 px-4 font-semibold">Success</th>
                  <th className="text-left py-2 px-4 font-semibold">
                    Success Rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {actionData.map((action) => (
                  <tr key={action.action} className="border-b hover:bg-gray-50">
                    <td className="py-2 px-4">{action.action}</td>
                    <td className="py-2 px-4">{action.count}</td>
                    <td className="py-2 px-4">{action.success}</td>
                    <td className="py-2 px-4">
                      <span
                        className={`font-semibold ${(action.success / action.count) * 100 >= 90 ? 'text-green-600' : 'text-orange-600'}`}
                      >
                        {((action.success / action.count) * 100).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* ── Study Plan Generator Section ── */}
      <div className="border-t pt-6">
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-indigo-500" />
          Study Plan Generator
        </h2>

        {studyLoading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="animate-spin w-6 h-6 text-indigo-500" />
          </div>
        ) : !sp || sp.total === 0 ? (
          <div className="text-center text-gray-400 py-8">
            No study plan data found for this period.
          </div>
        ) : (
          <div className="space-y-6">
            {/* Study Plan KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-indigo-500">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-1">
                    <BookOpen className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs text-gray-500">Total Plans</span>
                  </div>
                  <div className="text-2xl font-bold">{sp.total}</div>
                  <p className="text-xs text-gray-400">
                    {sp.failureCount} failed
                  </p>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-green-500">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span className="text-xs text-gray-500">Success Rate</span>
                  </div>
                  <div className="text-2xl font-bold text-green-600">
                    {sp.successRate}%
                  </div>
                  <p className="text-xs text-gray-400">
                    {sp.successCount} successful
                  </p>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Users className="w-4 h-4 text-blue-500" />
                    <span className="text-xs text-gray-500">Unique Users</span>
                  </div>
                  <div className="text-2xl font-bold">{sp.uniqueUsers}</div>
                  <p className="text-xs text-gray-400">
                    {sp.uniqueUsers > 0
                      ? (sp.total / sp.uniqueUsers).toFixed(1)
                      : 0}{' '}
                    plans/user
                  </p>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-amber-500">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Clock className="w-4 h-4 text-amber-500" />
                    <span className="text-xs text-gray-500">Avg Response</span>
                  </div>
                  <div className="text-2xl font-bold">
                    {sp.avgResponseTime}ms
                  </div>
                  <p className="text-xs text-gray-400">Gemini latency</p>
                </CardContent>
              </Card>
            </div>

            {/* Study Plan Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Daily Trend */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Daily Plan Generation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {spTrend.length === 0 ? (
                    <p className="text-center text-gray-400 py-8 text-sm">
                      No trend data
                    </p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={spTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="total"
                          stroke="#6366f1"
                          name="Total"
                          strokeWidth={2}
                        />
                        <Line
                          type="monotone"
                          dataKey="success"
                          stroke="#10b981"
                          name="Success"
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Experience Level Pie */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Experience Level Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {spLevels.length === 0 ? (
                    <p className="text-center text-gray-400 py-8 text-sm">
                      No data
                    </p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie
                          data={spLevels}
                          dataKey="count"
                          nameKey="_id"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          label={({ _id, percent }) =>
                            `${_id}: ${(percent * 100).toFixed(0)}%`
                          }
                        >
                          {spLevels.map((_, i) => (
                            <Cell
                              key={i}
                              fill={STUDY_COLORS[i % STUDY_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => [v, 'Plans']} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Top Companies & Roles */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Top Target Companies
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {spCompanies.length === 0 ? (
                    <p className="text-center text-gray-400 py-4 text-sm">
                      No data
                    </p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={spCompanies} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis
                          dataKey="_id"
                          type="category"
                          width={100}
                          tick={{ fontSize: 11 }}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          fill="#6366f1"
                          name="Plans"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Top Target Roles</CardTitle>
                </CardHeader>
                <CardContent>
                  {spRoles.length === 0 ? (
                    <p className="text-center text-gray-400 py-4 text-sm">
                      No data
                    </p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={spRoles} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis
                          dataKey="_id"
                          type="category"
                          width={120}
                          tick={{ fontSize: 11 }}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          fill="#10b981"
                          name="Plans"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
