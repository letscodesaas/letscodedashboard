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
  Code2,
  Users,
  Flame,
  Trophy,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';

const SHEET_LABELS: Record<string, string> = {
  'service-based': 'Service-based',
  'product-based': 'Product-based',
};

const STREAK_BUCKET_LABELS: Record<string, string> = {
  '0': 'No streak',
  '1': '1–3d',
  '4': '4–7d',
  '8': '8–14d',
  '15': '15–30d',
  '30+': '30+d',
};

const BUDDY_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
};

const BUDDY_STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  accepted: '#10b981',
  declined: '#ef4444',
};

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

type SortField =
  | 'totalCompleted'
  | 'serviceCompleted'
  | 'productCompleted'
  | 'currentStreak'
  | 'longestStreak'
  | 'buddyCount'
  | 'lastActive';
type SortDir = 'asc' | 'desc';

const SORT_FIELDS: { value: SortField; label: string }[] = [
  { value: 'totalCompleted', label: 'Total Solved' },
  { value: 'serviceCompleted', label: 'Service Solved' },
  { value: 'productCompleted', label: 'Product Solved' },
  { value: 'currentStreak', label: 'Current Streak' },
  { value: 'longestStreak', label: 'Best Streak' },
  { value: 'buddyCount', label: 'Buddies' },
  { value: 'lastActive', label: 'Last Active' },
];

interface DsaUserRow {
  userId: string;
  email: string | null;
  username: string | null;
  name: string | null;
  serviceCompleted: number;
  productCompleted: number;
  totalCompleted: number;
  currentStreak: number;
  longestStreak: number;
  buddyCount: number;
  lastActive: string | null;
}

interface OverallStats {
  totalUsers: number;
  totalCompleted: number;
  activeStreaks: number;
  avgStreak: number;
  maxStreak: number;
  totalInvites: number;
  acceptedBuddies: number;
  pendingInvites: number;
}

interface StatsData {
  overall: OverallStats;
  sheetTotals: { _id: string; completions: number; userCount: number }[];
  streakBuckets: { _id: string; count: number }[];
  buddyStatus: { _id: string; count: number }[];
  dailyTrend: { _id: string; count: number }[];
}

const LIMIT = 20;

export default function DsaSheetStats() {
  const [days, setDays] = useState(30);
  const [statsData, setStatsData] = useState<StatsData | null>(null);
  const [users, setUsers] = useState<DsaUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('totalCompleted');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  useEffect(() => {
    setLoading(true);
    trpc.stats.getDsaSheetAggStats
      .query({ days })
      .then((data) => setStatsData(data as StatsData))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [days]);

  const fetchUsers = useCallback(() => {
    setTableLoading(true);
    trpc.stats.getDsaSheetUsers
      .query({
        page,
        limit: LIMIT,
        search: search || undefined,
        sortBy,
        sortDir,
      })
      .then((data) => {
        setUsers(data.users as DsaUserRow[]);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch(console.error)
      .finally(() => setTableLoading(false));
  }, [page, search, sortBy, sortDir]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const applySearch = () => {
    setSearch(searchInput);
    setPage(1);
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearch('');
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
          <Code2 className="w-6 h-6 text-indigo-500" />
          <h1 className="text-2xl font-bold">DSA Sheet Stats</h1>
        </div>
        <PeriodSelector value={days} onChange={setDays} />
      </div>

      {/* KPI Cards */}
      {overall && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {(
            [
              {
                label: 'Total Users',
                value: overall.totalUsers,
                sub: null,
                icon: Users,
                color: 'indigo',
              },
              {
                label: 'Problems Solved',
                value: overall.totalCompleted,
                sub:
                  overall.totalUsers > 0
                    ? `${(overall.totalCompleted / overall.totalUsers).toFixed(1)}/user`
                    : null,
                icon: Code2,
                color: 'blue',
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
              {
                label: 'Buddy Connections',
                value: overall.acceptedBuddies,
                sub: `${overall.totalInvites} invites sent`,
                icon: UserPlus,
                color: 'green',
              },
              {
                label: 'Pending Invites',
                value: overall.pendingInvites,
                sub: null,
                icon: UserPlus,
                color: 'amber',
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

      {/* Daily Activity Trend */}
      {statsData && statsData.dailyTrend.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Active Users Per Day</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart
                data={statsData.dailyTrend.map((d) => ({
                  date: d._id,
                  users: d.count,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="users"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Active users"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Sheet Split + Streak Distribution + Buddy Status */}
      {statsData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Completions by Sheet</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={statsData.sheetTotals.map((s) => ({
                    name: SHEET_LABELS[s._id] ?? s._id,
                    completions: s.completions,
                    users: s.userCount,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="completions"
                    fill="#6366f1"
                    name="Problems solved"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Current Streak Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={statsData.streakBuckets.map((b) => ({
                    name: STREAK_BUCKET_LABELS[b._id] ?? b._id,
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
          <Card>
            <CardHeader>
              <CardTitle>Buddy Invite Status</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statsData.buddyStatus.map((s) => ({
                      name: BUDDY_STATUS_LABELS[s._id] ?? s._id,
                      value: s.count,
                      key: s._id,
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
                    {statsData.buddyStatus.map((s, i) => (
                      <Cell
                        key={s._id}
                        fill={
                          BUDDY_STATUS_COLORS[s._id] ??
                          COLORS[i % COLORS.length]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Users Table */}
      <div className="border-t pt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" />
            All Practicing Users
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
          <div className="flex items-center gap-1 bg-white border rounded-md px-2 py-1.5 flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search by email or username…"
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

          {search && (
            <button
              onClick={clearSearch}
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
                    User
                  </th>
                  {(
                    [
                      'serviceCompleted',
                      'productCompleted',
                      'totalCompleted',
                      'currentStreak',
                      'longestStreak',
                      'buddyCount',
                    ] as SortField[]
                  ).map((f) => {
                    const labels: Record<string, string> = {
                      serviceCompleted: 'Service',
                      productCompleted: 'Product',
                      totalCompleted: 'Total',
                      currentStreak: 'Streak',
                      longestStreak: 'Best',
                      buddyCount: 'Buddies',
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
                      onClick={() => handleSortBy('lastActive')}
                      className="flex items-center hover:text-indigo-600 transition-colors"
                    >
                      Last Active <SortIcon field="lastActive" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-gray-400">
                      No users found
                      {search ? ' matching the current filters' : ''}.
                    </td>
                  </tr>
                ) : (
                  users.map((user, idx) => (
                    <tr
                      key={user.userId}
                      className="border-b hover:bg-gray-50 transition-colors"
                    >
                      <td className="py-3 px-4 text-gray-400">
                        {(page - 1) * LIMIT + idx + 1}
                      </td>
                      <td className="py-3 px-4 text-gray-700 max-w-[200px] truncate">
                        {user.email ?? user.username ?? user.name ?? (
                          <span className="text-gray-400 italic">
                            no profile
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {user.serviceCompleted}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {user.productCompleted}
                      </td>
                      <td className="py-3 px-4 font-medium">
                        {user.totalCompleted}
                      </td>
                      <td className="py-3 px-4">
                        {user.currentStreak > 0 ? (
                          <span className="text-orange-500 font-medium">
                            🔥 {user.currentStreak}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {user.longestStreak > 0 ? (
                          <span className="text-purple-600 font-medium">
                            🏆 {user.longestStreak}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {user.buddyCount}
                      </td>
                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                        {user.lastActive ?? '—'}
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
