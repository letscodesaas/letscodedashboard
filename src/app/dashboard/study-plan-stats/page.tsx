'use client';

import { useEffect, useState, useCallback } from 'react';
import { trpc } from '@/app/_trpc/client';
import { PeriodSelector } from '@/app/dashboard/component/PeriodSelector';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  ResponsiveContainer,
} from 'recharts';
import {
  Loader2,
  BookOpen,
  Users,
  CalendarDays,
  Clock,
  Flame,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';

const COLORS = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f97316',
];

const BUCKET_LABELS: Record<string, string> = {
  '7': '7–14d',
  '15': '15–21d',
  '22': '22–30d',
  '31': '31–60d',
  '61': '61–90d',
  '90+': '90+d',
};
const STREAK_LABELS: Record<string, string> = {
  '1': '1–3d',
  '4': '4–7d',
  '8': '8–14d',
  '15': '15–30d',
  '30+': '30+d',
};

const LEVEL_OPTIONS = ['Fresher', '1-3 Years', '3-5 Years', '5+ Years'];

type SortField =
  | 'createdAt'
  | 'totalDays'
  | 'hoursPerDay'
  | 'currentStreak'
  | 'longestStreak';
type SortDir = 'asc' | 'desc';

const SORT_FIELDS: { value: SortField; label: string }[] = [
  { value: 'createdAt', label: 'Created Date' },
  { value: 'totalDays', label: 'Plan Length' },
  { value: 'hoursPerDay', label: 'Hrs / Day' },
  { value: 'currentStreak', label: 'Current Streak' },
  { value: 'longestStreak', label: 'Best Streak' },
];

interface StudyPlan {
  _id: string;
  email?: string;
  company: string;
  targetRole: string;
  totalDays: number;
  hoursPerDay: number;
  experienceLevel: string;
  currentStreak: number;
  longestStreak: number;
  createdAt: string;
}

interface OverallStats {
  total: number;
  uniqueUsers: number;
  avgDays: number;
  avgHours: number;
  avgStreak: number;
  maxStreak: number;
  activeStreaks: number;
}

interface StatsData {
  overall: OverallStats;
  topCompanies: { _id: string; count: number }[];
  topRoles: { _id: string; count: number }[];
  expLevels: { _id: string; count: number }[];
  dailyTrend: { _id: string; count: number }[];
  planDuration: { _id: number | string; count: number }[];
  streakDist: { _id: number | string; count: number }[];
}

const LIMIT = 20;

export default function StudyPlanStats() {
  const [days, setDays] = useState(30);
  const [statsData, setStatsData] = useState<StatsData | null>(null);
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);

  // Filter state
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [level, setLevel] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  useEffect(() => {
    setLoading(true);
    trpc.stats.getStudyPlanAggStats
      .query({ days })
      .then(setStatsData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [days]);

  const fetchPlans = useCallback(() => {
    setTableLoading(true);
    trpc.stats.getStudyPlans
      .query({
        page,
        limit: LIMIT,
        search: search || undefined,
        level: level || undefined,
        sortBy,
        sortDir,
      })
      .then((data) => {
        setPlans(data.plans as StudyPlan[]);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch(console.error)
      .finally(() => setTableLoading(false));
  }, [page, search, level, sortBy, sortDir]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const applySearch = () => {
    setSearch(searchInput);
    setPage(1);
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearch('');
    setPage(1);
  };

  const handleLevelChange = (val: string) => {
    setLevel(val);
    setPage(1);
  };

  const handleSortBy = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortBy !== field)
      return <ArrowUpDown className="w-3 h-3 ml-1 opacity-30" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 ml-1 text-indigo-500" />
    ) : (
      <ArrowDown className="w-3 h-3 ml-1 text-indigo-500" />
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin w-8 h-8 text-indigo-500" />
      </div>
    );
  }

  const overall = statsData?.overall;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-indigo-500" />
          <h1 className="text-2xl font-bold">Study Plan Stats</h1>
        </div>
        <PeriodSelector value={days} onChange={setDays} />
      </div>

      {/* KPI Cards */}
      {overall && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {(
            [
              {
                label: 'Total Plans',
                value: overall.total,
                sub: null,
                icon: BookOpen,
                color: 'indigo',
              },
              {
                label: 'Unique Users',
                value: overall.uniqueUsers,
                sub: `${overall.uniqueUsers > 0 ? (overall.total / overall.uniqueUsers).toFixed(1) : 0} plans/user`,
                icon: Users,
                color: 'blue',
              },
              {
                label: 'Avg Plan Length',
                value: `${overall.avgDays}d`,
                sub: null,
                icon: CalendarDays,
                color: 'amber',
              },
              {
                label: 'Avg Hrs/Day',
                value: `${overall.avgHours}h`,
                sub: null,
                icon: Clock,
                color: 'green',
              },
              {
                label: 'Active Streaks',
                value: overall.activeStreaks,
                sub: `avg ${overall.avgStreak}d`,
                icon: Flame,
                color: 'orange',
              },
              {
                label: 'Best Streak',
                value: `${overall.maxStreak}d`,
                sub: null,
                icon: Trophy,
                color: 'purple',
              },
            ] as const
          ).map(({ label, value, sub, icon: Icon, color }) => (
            <Card key={label} className={`border-l-4 border-l-${color}-500`}>
              <CardContent className="pt-4">
                <div className="flex items-center gap-1 mb-1">
                  <Icon className={`w-4 h-4 text-${color}-500`} />
                  <span className="text-xs text-gray-500">{label}</span>
                </div>
                <div className="text-2xl font-bold">{value}</div>
                {sub && <p className="text-xs text-gray-400">{sub}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Daily Trend */}
      {statsData && statsData.dailyTrend.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Plans Created Per Day</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart
                data={statsData.dailyTrend.map((d) => ({
                  date: d._id,
                  plans: d.count,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="plans"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Plans"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Top Companies & Roles */}
      {statsData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Top Target Companies</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={statsData.topCompanies.map((c) => ({
                    name: c._id,
                    count: c.count,
                  }))}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={90}
                    tick={{ fontSize: 12 }}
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
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Top Target Roles</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={statsData.topRoles.map((r) => ({
                    name: r._id,
                    count: r.count,
                  }))}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={90}
                    tick={{ fontSize: 12 }}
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
            </CardContent>
          </Card>
        </div>
      )}

      {/* Exp Level + Duration + Streak */}
      {statsData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Experience Level</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statsData.expLevels.map((e) => ({
                      name: e._id || 'Unknown',
                      value: e.count,
                    }))}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {statsData.expLevels.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Plan Duration</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={statsData.planDuration.map((b) => ({
                    name: BUCKET_LABELS[String(b._id)] ?? String(b._id),
                    count: b.count,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    fill="#f59e0b"
                    name="Plans"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Best Streak Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={statsData.streakDist.map((b) => ({
                    name: STREAK_LABELS[String(b._id)] ?? String(b._id),
                    count: b.count,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    fill="#f97316"
                    name="Users"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Plans Table */}
      <div className="border-t pt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" />
            All Created Plans
            <span className="text-sm text-gray-400 font-normal ml-1">
              ({total} total)
            </span>
          </h2>
          <span className="text-sm text-gray-400">
            Page {page} of {totalPages}
          </span>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg border">
          {/* Search */}
          <div className="flex items-center gap-1 bg-white border rounded-md px-2 py-1.5 flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search by email or company…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applySearch()}
              className="text-sm outline-none bg-transparent flex-1 min-w-0"
            />
            {searchInput && (
              <button
                onClick={clearSearch}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            onClick={applySearch}
            className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
          >
            Search
          </button>

          {/* Level filter */}
          <select
            value={level}
            onChange={(e) => handleLevelChange(e.target.value)}
            className="text-sm border rounded-md px-2 py-1.5 bg-white outline-none cursor-pointer"
          >
            <option value="">All Levels</option>
            {LEVEL_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SortField);
              setPage(1);
            }}
            className="text-sm border rounded-md px-2 py-1.5 bg-white outline-none cursor-pointer"
          >
            {SORT_FIELDS.map((f) => (
              <option key={f.value} value={f.value}>
                Sort: {f.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
              setPage(1);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 text-sm border rounded-md bg-white hover:bg-gray-50"
            title={sortDir === 'asc' ? 'Ascending' : 'Descending'}
          >
            {sortDir === 'asc' ? (
              <ArrowUp className="w-4 h-4" />
            ) : (
              <ArrowDown className="w-4 h-4" />
            )}
            {sortDir === 'asc' ? 'Asc' : 'Desc'}
          </button>

          {/* Active filters badge */}
          {(search || level) && (
            <button
              onClick={() => {
                clearSearch();
                setLevel('');
              }}
              className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 ml-auto"
            >
              <X className="w-3.5 h-3.5" /> Clear filters
            </button>
          )}
        </div>

        {tableLoading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="animate-spin w-6 h-6 text-indigo-400" />
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600">
                    #
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 whitespace-nowrap">
                    Email
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 whitespace-nowrap">
                    Company
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 whitespace-nowrap">
                    Role
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 whitespace-nowrap">
                    Level
                  </th>
                  {(
                    [
                      'totalDays',
                      'hoursPerDay',
                      'currentStreak',
                      'longestStreak',
                    ] as SortField[]
                  ).map((f) => {
                    const labels: Record<string, string> = {
                      totalDays: 'Days',
                      hoursPerDay: 'Hrs/Day',
                      currentStreak: 'Streak',
                      longestStreak: 'Best',
                    };
                    return (
                      <th
                        key={f}
                        className="text-left py-3 px-4 font-semibold text-gray-600 whitespace-nowrap"
                      >
                        <button
                          onClick={() => handleSortBy(f)}
                          className="flex items-center hover:text-indigo-600 transition-colors"
                        >
                          {labels[f]}
                          <SortIcon field={f} />
                        </button>
                      </th>
                    );
                  })}
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 whitespace-nowrap">
                    <button
                      onClick={() => handleSortBy('createdAt')}
                      className="flex items-center hover:text-indigo-600 transition-colors"
                    >
                      Created <SortIcon field="createdAt" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {plans.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-12 text-center text-gray-400"
                    >
                      No plans found
                      {search || level ? ' matching the current filters' : ''}.
                    </td>
                  </tr>
                ) : (
                  plans.map((plan, idx) => (
                    <tr
                      key={plan._id}
                      className="border-b hover:bg-gray-50 transition-colors"
                    >
                      <td className="py-3 px-4 text-gray-400">
                        {(page - 1) * LIMIT + idx + 1}
                      </td>
                      <td className="py-3 px-4 text-gray-700 max-w-[180px] truncate">
                        {plan.email ?? (
                          <span className="text-gray-400 italic">
                            no profile
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-medium">{plan.company}</td>
                      <td className="py-3 px-4 text-gray-600">
                        {plan.targetRole || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
                            plan.experienceLevel === 'Fresher'
                              ? 'bg-green-100 text-green-700'
                              : plan.experienceLevel?.includes('1')
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-purple-100 text-purple-700'
                          }`}
                        >
                          {plan.experienceLevel || 'Fresher'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {plan.totalDays}d
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {plan.hoursPerDay}h
                      </td>
                      <td className="py-3 px-4">
                        {plan.currentStreak > 0 ? (
                          <span className="text-orange-500 font-medium">
                            🔥 {plan.currentStreak}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {plan.longestStreak > 0 ? (
                          <span className="text-purple-600 font-medium">
                            🏆 {plan.longestStreak}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                        {plan.createdAt
                          ? new Date(plan.createdAt).toLocaleDateString(
                              'en-IN',
                              {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              }
                            )
                          : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || tableLoading}
              className="flex items-center gap-1 px-3 py-1.5 rounded border text-sm hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <span className="text-sm text-gray-500">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || tableLoading}
              className="flex items-center gap-1 px-3 py-1.5 rounded border text-sm hover:bg-gray-50 disabled:opacity-40"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
