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
import {
  Loader2,
  BookOpen,
  Users,
  CheckCircle2,
  Clock,
  Building2,
  Briefcase,
  GraduationCap,
  TrendingUp,
  CalendarDays,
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

interface StatData {
  overall: {
    total: number;
    successCount: number;
    failureCount: number;
    avgResponseTime: number;
    uniqueUsers: number;
    avgTotalDays: number;
    avgHoursPerDay: number;
    successRate: number;
  };
  topCompanies: { _id: string; count: number }[];
  topRoles: { _id: string; count: number }[];
  experienceLevels: { _id: string; count: number }[];
  planConfig: { _id: number | string; count: number }[];
  dailyTrend: { _id: string; total: number; success: number }[];
}

export default function StudyPlanStats() {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<StatData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    trpc.stats.getStudyPlanStats
      .query({ days })
      .then((data) => {
        if (data.overall.total > 0) {
          setStats(data);
        } else {
          return trpc.stats.getStudyPlanRaw.query({ days }).then(setStats);
        }
      })
      .catch(() =>
        trpc.stats.getStudyPlanRaw
          .query({ days })
          .then(setStats)
          .catch((err) => setError(String(err?.message ?? err)))
      )
      .finally(() => setLoading(false));
  }, [days]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="animate-spin w-8 h-8 text-indigo-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-red-500">
        Error loading stats: {error}
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="p-6 text-center text-gray-500">No data available</div>
    );
  }

  const { overall } = stats;

  const trendData = stats.dailyTrend.map((d) => ({
    date: d._id,
    total: d.total,
    success: d.success,
    failed: d.total - d.success,
  }));

  const companyData = stats.topCompanies.map((c) => ({
    name: c._id || 'Unknown',
    count: c.count,
  }));

  const roleData = stats.topRoles.map((r) => ({
    name: r._id || 'Unknown',
    count: r.count,
  }));

  const expData = stats.experienceLevels.map((e) => ({
    name: e._id || 'Unknown',
    value: e.count,
  }));

  const bucketData = stats.planConfig.map((b) => ({
    name: String(b._id),
    count: b.count,
  }));

  return (
    <div className="w-full mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Study Plan Generator
          </h1>
          <p className="text-gray-500 mt-1 text-sm">
            AI-generated personalized prep schedules
          </p>
        </div>
        <PeriodSelector value={days} onChange={setDays} />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card className="border-l-4 border-l-indigo-500">
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs font-medium text-gray-500 flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" /> Total Plans
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-3xl font-bold text-indigo-600">
              {overall.total}
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {overall.successCount} succeeded
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs font-medium text-gray-500 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Success Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-3xl font-bold text-emerald-600">
              {overall.successRate}%
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {overall.failureCount} failed
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-violet-500">
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs font-medium text-gray-500 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Unique Users
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-3xl font-bold text-violet-600">
              {overall.uniqueUsers}
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {overall.uniqueUsers > 0
                ? (overall.total / overall.uniqueUsers).toFixed(1)
                : 0}{' '}
              plans/user
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs font-medium text-gray-500 flex items-center gap-1">
              <CalendarDays className="w-3.5 h-3.5" /> Avg Plan Length
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-3xl font-bold text-amber-600">
              {overall.avgTotalDays}d
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {overall.avgHoursPerDay}h/day avg
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-sky-500">
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs font-medium text-gray-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Avg Gen Time
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-3xl font-bold text-sky-600">
              {overall.avgResponseTime}ms
            </div>
            <p className="text-xs text-gray-400 mt-0.5">Gemini response</p>
          </CardContent>
        </Card>
      </div>

      {/* Daily Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-500" />
            Daily Generation Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          {trendData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-gray-400">
              No data in this period
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#6366f1"
                  name="Total"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="success"
                  stroke="#10b981"
                  name="Successful"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="failed"
                  stroke="#ef4444"
                  name="Failed"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Top Companies + Top Roles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-500" />
              Top Target Companies
            </CardTitle>
          </CardHeader>
          <CardContent>
            {companyData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-gray-400">
                No data
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={companyData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" name="Plans" radius={[0, 4, 4, 0]}>
                    {companyData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-500" />
              Top Target Roles
            </CardTitle>
          </CardHeader>
          <CardContent>
            {roleData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-gray-400">
                No data
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={roleData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Plans"
                    fill="#8b5cf6"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Experience Level + Plan Duration Buckets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-indigo-500" />
              Experience Level Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            {expData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-gray-400">
                No data
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={expData}
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} (${(percent * 100).toFixed(0)}%)`
                    }
                    labelLine={true}
                  >
                    {expData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v} plans`, 'Count']} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-indigo-500" />
              Plan Duration Buckets
            </CardTitle>
          </CardHeader>
          <CardContent>
            {bucketData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-gray-400">
                No data
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={bucketData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Plans"
                    fill="#f59e0b"
                    radius={[4, 4, 0, 0]}
                  >
                    {bucketData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Company + Role detail tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Company Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2 px-3 font-semibold text-gray-600">#</th>
                    <th className="py-2 px-3 font-semibold text-gray-600">
                      Company
                    </th>
                    <th className="py-2 px-3 font-semibold text-gray-600 text-right">
                      Plans
                    </th>
                    <th className="py-2 px-3 font-semibold text-gray-600 text-right">
                      Share
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {companyData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-6 text-center text-gray-400"
                      >
                        No data
                      </td>
                    </tr>
                  ) : (
                    companyData.map((c, i) => (
                      <tr key={i} className="border-b hover:bg-gray-50">
                        <td className="py-2 px-3 text-gray-400">{i + 1}</td>
                        <td className="py-2 px-3 font-medium">{c.name}</td>
                        <td className="py-2 px-3 text-right font-bold">
                          {c.count}
                        </td>
                        <td className="py-2 px-3 text-right text-gray-500">
                          {overall.total > 0
                            ? ((c.count / overall.total) * 100).toFixed(1)
                            : 0}
                          %
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Role Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2 px-3 font-semibold text-gray-600">#</th>
                    <th className="py-2 px-3 font-semibold text-gray-600">
                      Role
                    </th>
                    <th className="py-2 px-3 font-semibold text-gray-600 text-right">
                      Plans
                    </th>
                    <th className="py-2 px-3 font-semibold text-gray-600 text-right">
                      Share
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {roleData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-6 text-center text-gray-400"
                      >
                        No data
                      </td>
                    </tr>
                  ) : (
                    roleData.map((r, i) => (
                      <tr key={i} className="border-b hover:bg-gray-50">
                        <td className="py-2 px-3 text-gray-400">{i + 1}</td>
                        <td className="py-2 px-3 font-medium">{r.name}</td>
                        <td className="py-2 px-3 text-right font-bold">
                          {r.count}
                        </td>
                        <td className="py-2 px-3 text-right text-gray-500">
                          {overall.total > 0
                            ? ((r.count / overall.total) * 100).toFixed(1)
                            : 0}
                          %
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
