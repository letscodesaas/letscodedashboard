/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import React from 'react';
import StatCard from '@/components/ui/stat';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import {
  FaDiscord,
  FaInstagram,
  FaLinkedinIn,
  FaTelegramPlane,
  FaWhatsapp,
  FaYoutube,
} from 'react-icons/fa';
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
  RefreshCw,
  Share2,
} from 'lucide-react';

const SOCIAL_PLATFORMS = [
  {
    key: 'telegram',
    label: 'Telegram',
    url: 'https://t.me/offcampusjobsupdatess',
    icon: FaTelegramPlane,
    color: 'bg-sky-500',
    live: true,
    defaultLabel: 'members',
  },
  {
    key: 'discord',
    label: 'Discord',
    url: 'https://discord.gg/XRBheB9QF9',
    icon: FaDiscord,
    color: 'bg-indigo-500',
    live: true,
    defaultLabel: 'members',
  },
  {
    key: 'youtube',
    label: 'YouTube',
    url: 'https://www.youtube.com/@letscodewithavinash',
    icon: FaYoutube,
    color: 'bg-red-500',
    live: false,
    defaultLabel: 'subscribers',
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/company/lets-code-forever/',
    icon: FaLinkedinIn,
    color: 'bg-blue-700',
    live: false,
    defaultLabel: 'followers',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/lets__code/',
    icon: FaInstagram,
    color: 'bg-pink-500',
    live: false,
    defaultLabel: 'followers',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://whatsapp.com/channel/0029Va9IblC7dmecjzkkn811',
    icon: FaWhatsapp,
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
  const Icon = platform.icon;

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

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/dashboard/social-stats', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: platform.key,
          count: Number(inputCount),
          label: inputLabel,
        }),
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      setEditing(false);
      toast.success(`${platform.label} count updated`);
      onSaved();
    } catch {
      toast.error(`Could not save the ${platform.label} count. Try again.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="shadow-sm">
      <CardContent className="flex items-center gap-4 p-4">
        <a
          href={platform.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${platform.label}`}
          className={`${platform.color} flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-opacity hover:opacity-80`}
        >
          <Icon className="h-5 w-5" />
        </a>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            {platform.label}
          </p>

          {loading ? (
            <div className="mt-1 h-5 w-28 animate-pulse rounded bg-muted" />
          ) : editing ? (
            <form onSubmit={save} className="mt-1 flex items-center gap-1">
              <input
                type="number"
                min={0}
                value={inputCount}
                onChange={(e) => setInputCount(e.target.value)}
                placeholder="Count"
                aria-label={`${platform.label} count`}
                className="w-24 rounded-md border border-input bg-background px-2 py-1 text-sm"
                autoFocus
              />
              <input
                type="text"
                value={inputLabel}
                onChange={(e) => setInputLabel(e.target.value)}
                placeholder="Label"
                aria-label={`${platform.label} label`}
                className="w-24 rounded-md border border-input bg-background px-2 py-1 text-sm"
              />
              <button
                type="submit"
                disabled={saving || inputCount === ''}
                aria-label="Save"
                className="rounded p-1 text-emerald-600 hover:bg-emerald-500/10 disabled:opacity-50 dark:text-emerald-400"
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="Cancel"
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : displayCount != null ? (
            <p className="truncate text-sm text-muted-foreground">
              <span className="text-base font-semibold tabular-nums text-foreground">
                {Number(displayCount).toLocaleString()}
              </span>{' '}
              {displayLabel}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              {platform.live ? 'Not available' : 'Not set yet'}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {platform.live && liveStats ? (
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Live
            </span>
          ) : !platform.live && !editing && !loading ? (
            <button
              onClick={startEdit}
              className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={`Edit ${platform.label} count`}
              title="Edit count"
            >
              <Pencil className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        <Icon className="h-4 w-4" /> {title}
      </h2>
      {children}
    </section>
  );
}

const fmt = (value: unknown) => Number(value ?? 0).toLocaleString();

function DashboardPage() {
  const auth = useAuth();
  const [stats, setStats] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [social, setSocial] = React.useState<any>(null);
  const [socialLoading, setSocialLoading] = React.useState(true);

  const fetchStats = React.useCallback(() => {
    setLoading(true);
    setError(null);
    fetch('/api/dashboard/stats')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setStats(data.data);
        else setError(`${data.message}${data.error ? ` — ${data.error}` : ''}`);
      })
      .catch((err) => setError(`Network error: ${err.message}`))
      .finally(() => setLoading(false));
  }, []);

  const fetchSocial = React.useCallback(() => {
    setSocialLoading(true);
    fetch('/api/dashboard/social-stats')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setSocial(data.data);
      })
      .catch(() => {})
      .finally(() => setSocialLoading(false));
  }, []);

  React.useEffect(() => {
    fetchStats();
    fetchSocial();
  }, [fetchStats, fetchSocial]);

  const u = stats?.users;
  const ie = stats?.interviewExperiences;
  const j = stats?.jobs;
  const nl = stats?.newsletter;
  const c = stats?.content;
  const fb = stats?.feedback;
  const name = auth?.email?.split('@')[0];

  return (
    <div className="space-y-8">
      <PageHeader
        title={name ? `Welcome back, ${name}` : 'Welcome back'}
        description="Users, content, and community numbers across the platform."
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => {
              fetchStats();
              fetchSocial();
            }}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>Could not load the platform numbers. {error}</span>
          <Button variant="outline" size="sm" onClick={fetchStats}>
            Try again
          </Button>
        </div>
      )}

      <Section title="Users" icon={Users}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total users"
            value={fmt(u?.total)}
            loading={loading}
            icon={Users}
            accent="aqua"
          />
          <StatCard
            title="Public profiles"
            value={fmt(u?.publicProfiles)}
            loading={loading}
            icon={UserCheck}
            accent="green"
            href="/dashboard/public-profile"
          />
          <StatCard
            title="Complete profiles"
            value={fmt(u?.completeProfiles)}
            loading={loading}
            icon={Check}
            accent="purple"
          />
          <StatCard
            title="Profile views"
            value={fmt(u?.totalProfileViews)}
            loading={loading}
            icon={TrendingUp}
            accent="amber"
          />
        </div>
        {!loading && u?.byRole?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {u.byRole.map((r: any) => (
              <span
                key={r.role}
                className="rounded-full border bg-card px-3 py-1 text-sm text-muted-foreground"
              >
                <span className="capitalize">{r.role || 'Unknown'}</span>{' '}
                <span className="font-semibold tabular-nums text-foreground">
                  {fmt(r.count)}
                </span>
              </span>
            ))}
          </div>
        )}
      </Section>

      <Section title="Interview experiences" icon={MessageSquare}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Pending approval"
            value={fmt(ie?.pending)}
            loading={loading}
            sub={ie?.pending > 0 ? 'to review' : undefined}
            icon={CalendarDays}
            accent="amber"
            href="/dashboard/interview-experience"
          />
          <StatCard
            title="Total submissions"
            value={fmt(ie?.total)}
            loading={loading}
            icon={MessageSquare}
            accent="aqua"
            href="/dashboard/interview-experience"
          />
          <StatCard
            title="Approved"
            value={fmt(ie?.approved)}
            loading={loading}
            icon={Check}
            accent="green"
          />
          <StatCard
            title="Offer rate"
            value={`${ie?.offerRate ?? 0}%`}
            loading={loading}
            sub="selected"
            icon={TrendingUp}
            accent="purple"
          />
        </div>
      </Section>

      <Section title="Jobs" icon={Briefcase}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total jobs"
            value={fmt(j?.total)}
            loading={loading}
            icon={Briefcase}
            accent="aqua"
            href="/dashboard/jobs/show"
          />
          <StatCard
            title="Active jobs"
            value={fmt(j?.active)}
            loading={loading}
            icon={Check}
            accent="green"
          />
          <StatCard
            title="Inactive jobs"
            value={fmt(j?.inactive)}
            loading={loading}
            icon={X}
            accent="rose"
          />
        </div>
      </Section>

      <Section title="Newsletter and content" icon={Mail}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Subscribers"
            value={fmt(nl?.subscribers)}
            loading={loading}
            icon={Users}
            accent="aqua"
            href="/dashboard/subscribers"
          />
          <StatCard
            title="Newsletters sent"
            value={fmt(nl?.published)}
            loading={loading}
            icon={Mail}
            accent="purple"
            href="/dashboard/managenewsletters"
          />
          <StatCard
            title="Questions"
            value={fmt(c?.questions)}
            loading={loading}
            icon={Book}
            accent="amber"
            href="/dashboard/questions"
          />
          <StatCard
            title="New feedback"
            value={fmt(fb?.new)}
            loading={loading}
            sub={fb?.total ? `of ${fmt(fb.total)}` : undefined}
            icon={MessageSquare}
            accent="rose"
            href="/dashboard/feedback"
          />
          <StatCard
            title="Products"
            value={fmt(c?.products)}
            loading={loading}
            icon={Package}
            accent="green"
            href="/dashboard/product/show"
          />
        </div>
      </Section>

      <Section title="Social media" icon={Share2}>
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
      </Section>
    </div>
  );
}

export default DashboardPage;
