'use client';
import React from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  Clock,
  ExternalLink,
  Inbox,
  ListChecks,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import {
  bidState,
  businessMsBetween,
  formatSponsorMonth,
  formatUsdCents,
  isBiddingSpot,
  MAX_BLOCK_NOTE_LENGTH,
  REVIEW_DEADLINE_MS,
  spotName,
  type ReviewStatus,
} from '@/lib/sponsorSpots';

interface Placement {
  _id: string;
  sponsorId: string;
  spot: string;
  month: string;
  amount: number;
  status: ReviewStatus;
  reviewedAt: string | null;
  reviewNote: string;
  state: string;
  won: boolean;
  movedFrom: string;
  name: string;
  tagline: string;
  website: string;
  createdAt: string;
  updatedAt: string;
  hasLogo: boolean;
  sponsor: {
    email: string;
    name: string;
    totalPaid: number;
    brief: string;
    blocked: boolean;
    blockNote: string;
  } | null;
}

// A sponsor that has paid but holds no page spot (leaderboard only).
interface PaidSponsor {
  _id: string;
  email: string;
  name: string;
  totalPaid: number;
  brief: string;
  blocked: boolean;
  blockNote: string;
  hasLogo: boolean;
}

// Who "Reject and refund" is about to be used on.
interface RefundTarget {
  sponsorId: string;
  name: string;
  totalPaid: number | null;
}

type Tab = ReviewStatus | 'no-spot';

type Counts = Record<ReviewStatus, number>;

const TABS: { value: Tab; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'no-spot', label: 'No page spot' },
];

const REJECT_IF = [
  'A paid-placement scheme',
  'Anything that charges students for a job',
  'Betting or gambling',
  'A misleading job ad',
  'A link that does not match the company',
];

const MAX_REASON_LENGTH = 1000;

const BID_STATE_META = {
  bidding: {
    label: 'Still bidding',
    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  won: {
    label: 'Won',
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  lost: {
    label: 'Lost',
    className: 'bg-muted text-muted-foreground',
  },
} as const;

const formatDateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '—';

function formatDuration(ms: number): string {
  const minutes = Math.max(Math.floor(ms / 60000), 0);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
}

// Only http(s) links are made clickable; anything else is shown as text.
function safeUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(
      /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`
    );
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function Chip({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        className ?? 'bg-secondary text-secondary-foreground'
      )}
    >
      {children}
    </span>
  );
}

// Loads the logo with the admin token and shows it from a blob URL.
function SponsorLogo({
  sponsorId,
  hasLogo,
  name,
  token,
}: {
  sponsorId: string;
  hasLogo: boolean;
  name: string;
  token?: string;
}) {
  const [src, setSrc] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!hasLogo || !token) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    fetch(`/api/sponsor-approvals/logo/${sponsorId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!blob || cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [sponsorId, hasLogo, token]);

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted text-sm font-semibold text-muted-foreground">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={`${name || 'Sponsor'} logo`}
          className="h-full w-full object-contain"
        />
      ) : (
        <span title={hasLogo ? undefined : 'No logo uploaded'}>
          {(name || '?').slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="break-words text-sm text-foreground">{children}</dd>
    </div>
  );
}

function BlockedChip() {
  return (
    <Chip className="bg-destructive/10 text-destructive">
      <Ban className="h-3 w-3" />
      Rejected and refunded
    </Chip>
  );
}

function BlockedNote({ note }: { note: string }) {
  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
      <span className="text-xs text-muted-foreground">
        This company was rejected and its payments are refunded by the public
        site. Reason shown to the company
      </span>
      <p className="whitespace-pre-wrap break-words">{note || '—'}</p>
    </div>
  );
}

function RefundButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      size="sm"
      variant="destructive"
      disabled={disabled}
      onClick={onClick}
    >
      <Ban className="mr-2 h-4 w-4" />
      Reject and refund
    </Button>
  );
}

export default function SponsorApprovalsPage() {
  const auth = useAuth();
  const token = auth?.token;
  // "Reject and refund" returns real money, so it is for admins only.
  const isAdmin = auth?.role === 'admin';

  const [tab, setTab] = React.useState<Tab>('pending');
  const [items, setItems] = React.useState<Placement[]>([]);
  const [sponsors, setSponsors] = React.useState<PaidSponsor[]>([]);
  const [counts, setCounts] = React.useState<Counts | null>(null);
  const [truncated, setTruncated] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [now, setNow] = React.useState(() => new Date());

  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [rejecting, setRejecting] = React.useState<Placement | null>(null);
  const [reason, setReason] = React.useState('');

  const [refunding, setRefunding] = React.useState<RefundTarget | null>(null);
  const [refundReason, setRefundReason] = React.useState('');
  const [refundConfirming, setRefundConfirming] = React.useState(false);
  const [refundBusy, setRefundBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        tab === 'no-spot'
          ? '/api/sponsor-approvals/sponsors'
          : `/api/sponsor-approvals?status=${tab}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Request failed');
      if (tab === 'no-spot') {
        setSponsors(data.data.items);
      } else {
        setItems(data.data.items);
        setCounts(data.data.counts);
      }
      setTruncated(data.data.truncated);
      setNow(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }, [token, tab]);

  React.useEffect(() => {
    setItems([]);
    setSponsors([]);
    load();
  }, [load]);

  const decide = async (
    item: Placement,
    status: 'approved' | 'rejected',
    rejectReason = ''
  ) => {
    setBusyId(item._id);
    try {
      const res = await fetch(`/api/sponsor-approvals/${item._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          reason: rejectReason,
          // The exact version being reviewed; the server refuses if it moved.
          updatedAt: item.updatedAt,
          expectedStatus: item.status,
          token,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(
          data.stale
            ? 'This listing changed, please review it again'
            : data.message || 'Could not save the decision'
        );
        return;
      }

      const verb = status === 'approved' ? 'Approved' : 'Rejected';
      const emailStatus = data.data.emailStatus;
      if (emailStatus === 'sent') {
        toast.success(`${verb}. The sponsor has been emailed.`);
      } else if (emailStatus === 'no_address') {
        toast.warning(
          `${verb}, but the sponsor has no email address, so no email was sent.`
        );
      } else {
        toast.warning(
          `${verb}, but the email to the sponsor failed to send. Contact them directly.`
        );
      }
      setRejecting(null);
      setReason('');
    } catch {
      toast.error('Could not save the decision. Check your connection.');
    } finally {
      setBusyId(null);
      // Always reload: on success the row leaves this tab, and on a stale
      // review the admin needs the new version.
      load();
    }
  };

  const openRefund = (target: RefundTarget) => {
    setRefundReason('');
    setRefundConfirming(false);
    setRefunding(target);
  };

  const closeRefund = () => {
    if (!refundBusy) setRefunding(null);
  };

  const rejectAndRefund = async (target: RefundTarget, note: string) => {
    setRefundBusy(true);
    try {
      const res = await fetch(
        `/api/sponsor-approvals/refund/${target.sponsorId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: note, token }),
        }
      );
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || 'Could not save the decision');
        return;
      }
      const emailStatus = data.data.emailStatus;
      if (emailStatus === 'sent') {
        toast.success(
          'Rejected. The company has been emailed how to get its refund.'
        );
      } else if (emailStatus === 'no_address') {
        toast.warning(
          'Rejected, but the company has no email address, so no email was sent.',
          { duration: 12000 }
        );
      } else {
        toast.warning(
          'Rejected, but the email to the company failed to send. Contact them directly.',
          { duration: 12000 }
        );
      }
      setRefunding(null);
    } catch {
      toast.error(
        'Could not confirm the decision. Refresh and check before trying again.'
      );
    } finally {
      setRefundBusy(false);
      load();
    }
  };

  const trimmedReason = reason.trim();
  const trimmedRefundReason = refundReason.trim();
  const rowCount = tab === 'no-spot' ? sponsors.length : items.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sponsor approvals"
        description="Review paid sponsor listings before they appear on the public site. Decisions are due within 2 business days."
        actions={
          <Button variant="outline" size="sm" disabled={loading} onClick={load}>
            <RefreshCw
              className={cn('mr-2 h-4 w-4', loading && 'animate-spin')}
            />
            Refresh
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <TabsList>
          {TABS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value} className="gap-2">
              {label}
              {value === 'pending' && counts && (
                <span
                  className={cn(
                    'rounded-full px-1.5 text-xs font-semibold tabular-nums',
                    counts.pending > 0
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  )}
                >
                  {counts.pending}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>Could not load sponsor listings. {error}</span>
          <Button variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="space-y-4">
          {loading && rowCount === 0 ? (
            Array.from({ length: 2 }).map((_, i) => (
              <Card key={i} className="shadow-sm">
                <CardContent className="space-y-3 p-5">
                  <div className="h-5 w-48 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-full max-w-md animate-pulse rounded bg-muted" />
                  <div className="h-4 w-64 animate-pulse rounded bg-muted" />
                </CardContent>
              </Card>
            ))
          ) : rowCount === 0 && !error ? (
            <Card className="shadow-sm">
              <CardContent className="py-16 text-center">
                <Inbox className="mx-auto h-8 w-8 text-muted-foreground/50" />
                <p className="mt-3 font-medium text-foreground">
                  {tab === 'pending'
                    ? 'Nothing waiting for review'
                    : tab === 'no-spot'
                      ? 'No paid sponsors without a page spot'
                      : `No ${tab} listings`}
                </p>
                {tab === 'pending' && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    New sponsor listings appear here as soon as they are paid
                    for.
                  </p>
                )}
              </CardContent>
            </Card>
          ) : tab === 'no-spot' ? (
            sponsors.map((sponsor) => (
              <Card key={sponsor._id} className="shadow-sm">
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-start gap-4">
                    <SponsorLogo
                      sponsorId={sponsor._id}
                      hasLogo={sponsor.hasLogo}
                      name={sponsor.name}
                      token={token}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-foreground">
                          {sponsor.name || 'No company name'}
                        </h2>
                        {sponsor.blocked && <BlockedChip />}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                        {sponsor.brief || 'No description'}
                      </p>
                    </div>
                  </div>

                  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
                    <Detail label="Sponsor email">
                      {sponsor.email ? (
                        <a
                          href={`mailto:${sponsor.email}`}
                          className="break-all hover:underline"
                        >
                          {sponsor.email}
                        </a>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400">
                          No email on file
                        </span>
                      )}
                    </Detail>
                    <Detail label="Total paid">
                      {formatUsdCents(sponsor.totalPaid)}
                    </Detail>
                    <Detail label="Page spots">None, leaderboard only</Detail>
                  </dl>

                  {sponsor.blocked ? (
                    <BlockedNote note={sponsor.blockNote} />
                  ) : (
                    isAdmin && (
                      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                        <RefundButton
                          onClick={() =>
                            openRefund({
                              sponsorId: sponsor._id,
                              name: sponsor.name,
                              totalPaid: sponsor.totalPaid,
                            })
                          }
                        />
                        <span className="text-xs text-muted-foreground">
                          Only for companies that are not allowed at all.
                        </span>
                      </div>
                    )
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            items.map((item) => {
              const blocked = item.sponsor?.blocked === true;
              const url = safeUrl(item.website);
              const bidding = isBiddingSpot(item.spot);
              const bid = BID_STATE_META[bidState(item.state, item.won)];
              const requested = new Date(item.createdAt);
              const isPending = item.status === 'pending';
              const overdue =
                isPending &&
                businessMsBetween(requested, now) > REVIEW_DEADLINE_MS;
              const busy = busyId === item._id;

              return (
                <Card
                  key={item._id}
                  className={cn(
                    'shadow-sm',
                    overdue && 'border-destructive/50'
                  )}
                >
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-start gap-4">
                      <SponsorLogo
                        sponsorId={item.sponsorId}
                        hasLogo={item.hasLogo}
                        name={item.name}
                        token={token}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-foreground">
                            {item.name || 'No company name'}
                          </h2>
                          {overdue && !blocked && (
                            <Chip className="bg-destructive/10 text-destructive">
                              <AlertTriangle className="h-3 w-3" />
                              Overdue
                            </Chip>
                          )}
                          {blocked && <BlockedChip />}
                        </div>
                        <p className="mt-1 break-words text-sm text-muted-foreground">
                          {item.tagline || 'No description'}
                        </p>
                        <p className="mt-1.5 text-sm">
                          {url ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 break-all font-medium text-primary hover:underline"
                            >
                              {item.website}
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            </a>
                          ) : (
                            <span className="break-all text-muted-foreground">
                              {item.website || 'No website'}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Chip>{spotName(item.spot)}</Chip>
                      <Chip>{formatSponsorMonth(item.month)}</Chip>
                      <Chip>{formatUsdCents(item.amount)}</Chip>
                      {bidding ? (
                        <Chip className={bid.className}>{bid.label}</Chip>
                      ) : (
                        <Chip className="bg-muted text-muted-foreground">
                          Fixed price
                        </Chip>
                      )}
                    </div>

                    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
                      <Detail label="Sponsor email">
                        {item.sponsor?.email ? (
                          <a
                            href={`mailto:${item.sponsor.email}`}
                            className="break-all hover:underline"
                          >
                            {item.sponsor.email}
                          </a>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400">
                            No email on file
                          </span>
                        )}
                      </Detail>
                      <Detail label="Requested">
                        {formatDateTime(item.createdAt)}
                      </Detail>
                      {isPending ? (
                        <Detail label="Waiting">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1',
                              overdue && 'font-medium text-destructive'
                            )}
                          >
                            <Clock className="h-3.5 w-3.5" />
                            {formatDuration(
                              now.getTime() - requested.getTime()
                            )}
                          </span>
                        </Detail>
                      ) : (
                        <Detail
                          label={
                            item.status === 'approved' ? 'Approved' : 'Rejected'
                          }
                        >
                          {formatDateTime(item.reviewedAt)}
                        </Detail>
                      )}
                    </dl>

                    {item.status === 'rejected' && item.reviewNote && (
                      <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">
                        <span className="text-xs text-muted-foreground">
                          Reason given
                        </span>
                        <p className="whitespace-pre-wrap break-words">
                          {item.reviewNote}
                        </p>
                      </div>
                    )}

                    {blocked && (
                      <BlockedNote note={item.sponsor?.blockNote ?? ''} />
                    )}

                    <div
                      className={cn(
                        'flex flex-wrap items-center gap-2 border-t pt-4',
                        blocked && 'hidden'
                      )}
                    >
                      {item.status !== 'approved' && (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => decide(item, 'approved')}
                        >
                          {busy ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="mr-2 h-4 w-4" />
                          )}
                          Approve
                        </Button>
                      )}
                      {item.status !== 'rejected' && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => {
                            setReason('');
                            setRejecting(item);
                          }}
                        >
                          <X className="mr-2 h-4 w-4" />
                          {item.status === 'approved'
                            ? 'Reject and take down'
                            : 'Reject'}
                        </Button>
                      )}
                      {isAdmin && (
                        <RefundButton
                          disabled={busy}
                          onClick={() =>
                            openRefund({
                              sponsorId: item.sponsorId,
                              name: item.sponsor?.name || item.name,
                              totalPaid: item.sponsor?.totalPaid ?? null,
                            })
                          }
                        />
                      )}
                      <span className="text-xs text-muted-foreground">
                        The sponsor is emailed an approval or a rejection.
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}

          {truncated && (
            <p className="text-sm text-muted-foreground">
              Showing the first 300 in this tab.
            </p>
          )}
        </div>

        <Card className="order-first shadow-sm lg:sticky lg:top-20 lg:order-none">
          <CardContent className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ListChecks className="h-4 w-4" />
              Reject a listing if it is
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {REJECT_IF.map((rule) => (
                <li key={rule} className="flex gap-2">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  {rule}
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">
              You are approving the listing content, not who wins. A pending bid
              can be approved before bidding closes.
            </p>
            <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Reject</span> keeps
              the payment: the company sees your reason, fixes the listing and
              sends it again.{' '}
              <span className="font-medium text-foreground">
                Reject and refund
              </span>{' '}
              is for companies that are not allowed at all (crypto, betting,
              scams): it removes the company and returns all its money.
            </p>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={rejecting !== null}
        onOpenChange={(open) => {
          if (!open && busyId === null) setRejecting(null);
        }}
      >
        <DialogContent>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (rejecting && trimmedReason) {
                decide(rejecting, 'rejected', trimmedReason);
              }
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>
                Reject {rejecting?.name || 'this listing'}?
              </DialogTitle>
              <DialogDescription>
                {rejecting &&
                  `${spotName(rejecting.spot)}, ${formatSponsorMonth(rejecting.month)}. `}
                The reason is emailed to the sponsor, and the spot is freed for
                other companies.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="reject-reason">Reason</Label>
              <Textarea
                id="reject-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={MAX_REASON_LENGTH}
                rows={4}
                required
                autoFocus
                placeholder="For example: the website link does not match the company name."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={busyId !== null}
                onClick={() => setRejecting(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={!trimmedReason || busyId !== null}
              >
                {busyId !== null && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Reject listing
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={refunding !== null}
        onOpenChange={(open) => {
          if (!open) closeRefund();
        }}
      >
        <DialogContent>
          {refundConfirming && refunding ? (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>
                  Refund {refunding.name || 'this company'} and remove it?
                </DialogTitle>
                <DialogDescription>
                  This returns real money and cannot be undone from this
                  dashboard.
                </DialogDescription>
              </DialogHeader>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-foreground">
                <li>
                  Every payment from this company is refunded
                  {refunding.totalPaid !== null &&
                    ` (${formatUsdCents(refunding.totalPaid)} paid in total)`}
                  .
                </li>
                <li>
                  The company is hidden from the public site and all its page
                  spots are freed.
                </li>
                <li>The company reads this reason on its dashboard:</li>
              </ul>
              <p className="whitespace-pre-wrap break-words rounded-lg border bg-muted/40 px-3 py-2 text-sm">
                {trimmedRefundReason}
              </p>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={refundBusy}
                  onClick={() => setRefundConfirming(false)}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={refundBusy}
                  onClick={() =>
                    rejectAndRefund(refunding, trimmedRefundReason)
                  }
                >
                  {refundBusy && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Yes, reject and refund
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (trimmedRefundReason) setRefundConfirming(true);
              }}
              className="space-y-4"
            >
              <DialogHeader>
                <DialogTitle>
                  Reject and refund {refunding?.name || 'this company'}?
                </DialogTitle>
                <DialogDescription>
                  Use this only for companies that are not allowed at all, such
                  as crypto, betting or scams. For a listing the company can
                  fix, use Reject instead.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-2">
                <Label htmlFor="refund-reason">Reason</Label>
                <Textarea
                  id="refund-reason"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  maxLength={MAX_BLOCK_NOTE_LENGTH}
                  rows={4}
                  required
                  autoFocus
                  placeholder="For example: we do not accept betting or gambling companies."
                />
                <p className="text-xs text-muted-foreground">
                  The company reads this. {refundReason.length}/
                  {MAX_BLOCK_NOTE_LENGTH}
                </p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeRefund}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={!trimmedRefundReason}
                >
                  Continue
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
