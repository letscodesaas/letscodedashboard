/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import React from 'react';
import StatCard from '@/components/ui/stat';
import { Card, CardContent } from '@/components/ui/card';
import {
  Pencil,
  Check,
  X,
  Users,
  UserCheck,
  CalendarDays,
  TrendingUp,
  MessageSquare,
  Briefcase,
  Mail,
  Book,
  Package,
} from 'lucide-react';

const SOCIAL_PLATFORMS = [
  {
    key: 'telegram',
    label: 'Telegram',
    url: 'https://t.me/offcampusjobsupdatess',
    emoji: '✈️',
    color: 'bg-sky-500',
    live: true,
    defaultLabel: 'members',
  },
  {
    key: 'discord',
    label: 'Discord',
    url: 'https://discord.gg/XRBheB9QF9',
    emoji: '🎮',
    color: 'bg-indigo-500',
    live: true,
    defaultLabel: 'members',
  },
  {
    key: 'youtube',
    label: 'YouTube',
    url: 'https://www.youtube.com/@letscodewithavinash',
    emoji: '▶️',
    color: 'bg-red-500',
    live: false,
    defaultLabel: 'subscribers',
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/company/lets-code-forever/',
    emoji: '💼',
    color: 'bg-blue-700',
    live: false,
    defaultLabel: 'followers',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/lets__code/',
    emoji: '📸',
    color: 'bg-pink-500',
    live: false,
    defaultLabel: 'followers',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://whatsapp.com/channel/0029Va9IblC7dmecjzkkn811',
    emoji: '💬',
    color: 'bg-green-500',
    live: false,
    defaultLabel: 'members',
  },
];

function SocialCard({
  platform,
  entry,
  loading,
  onSaved,
}: {
  platform: (typeof SOCIAL_PLATFORMS)[0];
  entry: any;
  loading: boolean;
  onSaved: () => void;
}) {
  const [editing, setEditing] = React.useState(false);
  const [inputCount, setInputCount] = React.useState('');
  const [inputLabel, setInputLabel] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const liveStats = entry?.stats;
  const manualStats = entry?.manual;

  const displayCount = platform.live
    ? (liveStats?.members ?? null)
    : (manualStats?.count ?? null);
  const displayLabel = platform.live
    ? platform.key === 'discord'
      ? `members · ${liveStats?.online ?? 0} online`
      : 'members'
    : (manualStats?.label ?? platform.defaultLabel);

  const startEdit = () => {
    setInputCount(String(manualStats?.count ?? ''));
    setInputLabel(manualStats?.label ?? platform.defaultLabel);
    setEditing(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      await fetch('/api/dashboard/social-stats', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: platform.key,
          count: Number(inputCount),
          label: inputLabel,
        }),
      });
      setEditing(false);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="flex items-center gap-4 p-4">
        <a href={platform.url} target="_blank" rel="noopener noreferrer">
          <div
            className={`${platform.color} flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg transition-opacity hover:opacity-80`}
          >
            {platform.emoji}
          </div>
        </a>

        <div className="min-w-0 flex-1">
          <a
            href={platform.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-foreground hover:underline"
          >
            {platform.label}
          </a>

          {loading ? (
            <div className="mt-1 h-4 w-28 animate-pulse rounded bg-muted" />
          ) : editing ? (
            <div className="mt-1 flex items-center gap-1">
              <input
                type="number"
                value={inputCount}
                onChange={(e) => setInputCount(e.target.value)}
                placeholder="Count"
                className="w-24 rounded border border-input bg-background px-2 py-0.5 text-sm"
                autoFocus
              />
              <input
                type="text"
                value={inputLabel}
                onChange={(e) => setInputLabel(e.target.value)}
                placeholder="label"
                className="w-24 rounded border border-input bg-background px-2 py-0.5 text-sm"
              />
              <button
                onClick={save}
                disabled={saving}
                className="text-green-600 hover:text-green-700 disabled:opacity-50 dark:text-green-400"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                onClick={() => setEditing(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : displayCount != null ? (
            <p className="truncate text-sm text-muted-foreground">
              {Number(displayCount).toLocaleString()} {displayLabel}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">No stats yet</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {platform.live && liveStats ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700 dark:bg-green-500/10 dark:text-green-400">
              Live
            </span>
          ) : !platform.live && !editing ? (
            <button
              onClick={startEdit}
              className="text-muted-foreground transition-colors hover:text-foreground"
              title="Edit stats"
            >
              <Pencil className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardPage() {
  const [stats, setStats] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [social, setSocial] = React.useState<any>(null);
  const [socialLoading, setSocialLoading] = React.useState(true);

  const fetchStats = () => {
    fetch('/api/dashboard/stats')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setStats(data.data);
        else setError(`${data.message}${data.error ? ` — ${data.error}` : ''}`);
      })
      .catch((err) => setError(`Network error: ${err.message}`))
      .finally(() => setLoading(false));
  };

  const fetchSocial = () => {
    setSocialLoading(true);
    fetch('/api/dashboard/social-stats')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setSocial(data.data);
      })
      .catch(() => {})
      .finally(() => setSocialLoading(false));
  };

  React.useEffect(() => {
    fetchStats();
    fetchSocial();
  }, []);

  const u = stats?.users;
  const ie = stats?.interviewExperiences;
  const j = stats?.jobs;
  const nl = stats?.newsletter;
  const c = stats?.content;

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-xl border bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Analytics Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A snapshot of users, content, and community activity across the
          platform.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Social Media */}
      <section>
        <h3 className="mb-4 text-xl font-semibold">Social Media</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SOCIAL_PLATFORMS.map((platform) => (
            <SocialCard
              key={platform.key}
              platform={platform}
              entry={social?.[platform.key]}
              loading={socialLoading}
              onSaved={fetchSocial}
            />
          ))}
        </div>
      </section>

      {/* Users */}
      <section>
        <h3 className="mb-4 flex items-center gap-2 text-xl font-semibold">
          <Users className="h-5 w-5" /> Users
        </h3>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Users"
            value={u?.total ?? 0}
            loading={loading}
            icon={Users}
            accent="blue"
          />
          <StatCard
            title="Public Profiles"
            value={u?.publicProfiles ?? 0}
            loading={loading}
            icon={UserCheck}
            accent="green"
          />
          <StatCard
            title="Complete Profiles"
            value={u?.completeProfiles ?? 0}
            loading={loading}
            icon={Check}
            accent="purple"
          />
          <StatCard
            title="Total Profile Views"
            value={u?.totalProfileViews?.toLocaleString() ?? 0}
            loading={loading}
            icon={TrendingUp}
            accent="amber"
          />
        </div>
        {!loading && u?.byRole?.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {u.byRole.map((r: any) => (
              <Card key={r.role}>
                <CardContent className="flex flex-col p-4">
                  <span className="text-xs capitalize text-muted-foreground">
                    {r.role || 'Unknown'}
                  </span>
                  <span className="text-xl font-bold text-foreground">
                    {r.count}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Interview Experiences */}
      <section>
        <h3 className="mb-4 flex items-center gap-2 text-xl font-semibold">
          <MessageSquare className="h-5 w-5" /> Interview Experiences
        </h3>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Submissions"
            value={ie?.total ?? 0}
            loading={loading}
            icon={MessageSquare}
            accent="blue"
          />
          <StatCard
            title="Pending Approval"
            value={ie?.pending ?? 0}
            loading={loading}
            icon={CalendarDays}
            accent="amber"
          />
          <StatCard
            title="Approved"
            value={ie?.approved ?? 0}
            loading={loading}
            icon={Check}
            accent="green"
          />
          <StatCard
            title="Offer Rate"
            value={`${ie?.offerRate ?? 0}%`}
            loading={loading}
            sub="selected"
            icon={TrendingUp}
            accent="purple"
          />
        </div>
      </section>

      {/* Jobs */}
      <section>
        <h3 className="mb-4 flex items-center gap-2 text-xl font-semibold">
          <Briefcase className="h-5 w-5" /> Jobs
        </h3>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Jobs"
            value={j?.total ?? 0}
            loading={loading}
            icon={Briefcase}
            accent="blue"
          />
          <StatCard
            title="Active Jobs"
            value={j?.active ?? 0}
            loading={loading}
            icon={Check}
            accent="green"
          />
          <StatCard
            title="Inactive Jobs"
            value={j?.inactive ?? 0}
            loading={loading}
            icon={X}
            accent="rose"
          />
        </div>
      </section>

      {/* Newsletter & Content */}
      <section>
        <h3 className="mb-4 flex items-center gap-2 text-xl font-semibold">
          <Mail className="h-5 w-5" /> Newsletter & Content
        </h3>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Subscribers"
            value={nl?.subscribers ?? 0}
            loading={loading}
            icon={Users}
            accent="blue"
          />
          <StatCard
            title="Newsletters Sent"
            value={nl?.published ?? 0}
            loading={loading}
            icon={Mail}
            accent="purple"
          />
          <StatCard
            title="Questions"
            value={c?.questions ?? 0}
            loading={loading}
            icon={Book}
            accent="amber"
          />
          <StatCard
            title="Products"
            value={c?.products ?? 0}
            loading={loading}
            icon={Package}
            accent="green"
          />
        </div>
      </section>
    </div>
  );
}

export default DashboardPage;
