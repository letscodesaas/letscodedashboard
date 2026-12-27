'use client';
import React from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  ExternalLink,
  Inbox,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import {
  addBusinessDays,
  MAX_POST_URL_LENGTH,
  POST_CHANNELS,
  POSTS_DUE_BUSINESS_DAYS,
  postUrlError,
  type PostChannel,
  type SponsorPostsItem,
} from '@/lib/sponsorPosts';

type Tab = 'todo' | 'done';

const TOTAL = POST_CHANNELS.length;

const formatDate = (value?: Date | string | null) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

const dueDate = (sponsor: SponsorPostsItem) =>
  sponsor.firstPaidAt
    ? addBusinessDays(new Date(sponsor.firstPaidAt), POSTS_DUE_BUSINESS_DAYS)
    : null;

const isDone = (sponsor: SponsorPostsItem) => sponsor.posts.length >= TOTAL;

function OverdueChip() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">
      <AlertTriangle className="h-3 w-3" />
      Overdue
    </span>
  );
}

export default function SponsorPostsPage() {
  const token = useAuth()?.token;

  const [tab, setTab] = React.useState<Tab>('todo');
  const [sponsors, setSponsors] = React.useState<SponsorPostsItem[]>([]);
  const [truncated, setTruncated] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [now, setNow] = React.useState(() => new Date());

  const [openId, setOpenId] = React.useState<string | null>(null);
  // Link boxes that are open for typing, keyed by channel.
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [busyChannel, setBusyChannel] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sponsor-posts', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Request failed');
      setSponsors(data.data.items);
      setTruncated(data.data.truncated);
      setNow(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }, [token]);

  React.useEffect(() => {
    load();
  }, [load]);

  // Earliest due date first; sponsors with no first payment date go last.
  const sorted = React.useMemo(
    () =>
      [...sponsors].sort(
        (a, b) =>
          (dueDate(a)?.getTime() ?? Infinity) -
          (dueDate(b)?.getTime() ?? Infinity)
      ),
    [sponsors]
  );
  const todo = sorted.filter((s) => !isDone(s));
  const done = sorted.filter(isDone);
  const rows = tab === 'todo' ? todo : done;

  const isOverdue = (sponsor: SponsorPostsItem) => {
    const due = dueDate(sponsor);
    return !isDone(sponsor) && due !== null && due.getTime() < now.getTime();
  };
  const overdueCount = todo.filter(isOverdue).length;

  const open = sponsors.find((s) => s._id === openId) ?? null;

  const openSponsor = (id: string) => {
    setDrafts({});
    setOpenId(id);
  };

  const applySponsor = (updated: SponsorPostsItem | null) => {
    if (!updated) {
      load();
      return;
    }
    setSponsors((list) =>
      list.map((s) => (s._id === updated._id ? updated : s))
    );
  };

  const closeDraft = (channel: string) =>
    setDrafts((d) => {
      const next = { ...d };
      delete next[channel];
      return next;
    });

  const savePost = async (
    sponsor: SponsorPostsItem,
    channel: PostChannel,
    label: string,
    url: string
  ) => {
    const problem = postUrlError(url);
    if (problem) {
      toast.error(problem);
      return;
    }
    setBusyChannel(channel);
    try {
      const res = await fetch(`/api/sponsor-posts/${sponsor._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, url, token }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || 'Could not save the post');
        return;
      }
      applySponsor(data.data.sponsor);
      closeDraft(channel);

      const emailStatus = data.data.emailStatus;
      if (emailStatus === 'not_needed') {
        toast.success(`${label} link updated. No email is sent for an edit.`);
      } else if (emailStatus === 'sent') {
        toast.success(`${label} saved. The sponsor has been emailed.`);
      } else if (emailStatus === 'no_address') {
        toast.warning(
          `${label} saved, but the sponsor has no email address, so no email was sent.`,
          { duration: 12000 }
        );
      } else {
        toast.warning(
          `${label} saved, but the email to the sponsor failed to send.`,
          { duration: 12000 }
        );
      }
    } catch {
      toast.error('Could not confirm the save. Refresh and check.');
      load();
    } finally {
      setBusyChannel(null);
    }
  };

  const removePost = async (
    sponsor: SponsorPostsItem,
    channel: PostChannel,
    label: string
  ) => {
    if (
      !window.confirm(
        `Remove the ${label} post for ${sponsor.name || 'this sponsor'}? The sponsor will see it as not posted.`
      )
    ) {
      return;
    }
    setBusyChannel(channel);
    try {
      const res = await fetch(`/api/sponsor-posts/${sponsor._id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, token }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || 'Could not remove the post');
        return;
      }
      applySponsor(data.data.sponsor);
      toast.success(`${label} post removed.`);
    } catch {
      toast.error('Could not confirm the removal. Refresh and check.');
      load();
    } finally {
      setBusyChannel(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Posts about the brand"
        description={`Every sponsor is promised one post on each of five channels within ${POSTS_DUE_BUSINESS_DAYS} business days of its first payment. Record each post here once it is live.`}
        actions={
          <Button variant="outline" size="sm" disabled={loading} onClick={load}>
            <RefreshCw
              className={cn('mr-2 h-4 w-4', loading && 'animate-spin')}
            />
            Refresh
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
          <TabsList>
            <TabsTrigger value="todo" className="gap-2">
              To do
              <span
                className={cn(
                  'rounded-full px-1.5 text-xs font-semibold tabular-nums',
                  todo.length > 0
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                {todo.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="done" className="gap-2">
              Done
              <span className="rounded-full bg-muted px-1.5 text-xs font-semibold tabular-nums text-muted-foreground">
                {done.length}
              </span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {overdueCount > 0 && (
          <span className="text-sm font-medium text-destructive">
            {overdueCount} overdue
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>Could not load sponsors. {error}</span>
          <Button variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      <Card className="overflow-hidden shadow-sm">
        {loading && sponsors.length === 0 ? (
          <CardContent className="space-y-3 p-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-5 animate-pulse rounded bg-muted" />
            ))}
          </CardContent>
        ) : rows.length === 0 ? (
          !error && (
            <CardContent className="py-16 text-center">
              <Inbox className="mx-auto h-8 w-8 text-muted-foreground/50" />
              <p className="mt-3 font-medium text-foreground">
                {tab === 'todo'
                  ? 'No sponsors are waiting for posts'
                  : 'No sponsor has all five posts yet'}
              </p>
            </CardContent>
          )
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sponsor</TableHead>
                <TableHead>First payment</TableHead>
                <TableHead>Posts saved</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((sponsor) => {
                const overdue = isOverdue(sponsor);
                return (
                  <TableRow
                    key={sponsor._id}
                    className="cursor-pointer"
                    onClick={() => openSponsor(sponsor._id)}
                  >
                    <TableCell>
                      <button
                        type="button"
                        className="text-left font-medium text-foreground hover:underline"
                      >
                        {sponsor.name || 'No company name'}
                      </button>
                    </TableCell>
                    <TableCell>{formatDate(sponsor.firstPaidAt)}</TableCell>
                    <TableCell className="tabular-nums">
                      {sponsor.posts.length} of {TOTAL}
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            overdue && 'font-medium text-destructive'
                          )}
                        >
                          {formatDate(dueDate(sponsor))}
                        </span>
                        {overdue && <OverdueChip />}
                      </span>
                    </TableCell>
                    <TableCell>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {truncated && (
        <p className="text-sm text-muted-foreground">
          Showing the first 500 sponsors.
        </p>
      )}

      <Sheet
        open={open !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen && busyChannel === null) setOpenId(null);
        }}
      >
        <SheetContent className="flex w-full flex-col gap-6 overflow-y-auto sm:max-w-lg">
          {open && (
            <>
              <SheetHeader>
                <SheetTitle className="flex flex-wrap items-center gap-2">
                  {open.name || 'No company name'}
                  {isOverdue(open) && <OverdueChip />}
                </SheetTitle>
                <SheetDescription>
                  {open.posts.length} of {TOTAL} posts saved. First payment{' '}
                  {formatDate(open.firstPaidAt)}, due{' '}
                  {formatDate(dueDate(open))}.
                  {!open.email &&
                    ' No email on file, so this sponsor is not emailed.'}
                </SheetDescription>
              </SheetHeader>

              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  What the company wants said
                </h3>
                <p className="mt-2 whitespace-pre-wrap break-words rounded-lg border bg-muted/40 px-3 py-2 text-sm">
                  {open.brief || 'The company has not written a brief.'}
                </p>
              </div>

              <div className="space-y-3">
                {POST_CHANNELS.map(({ key, label }) => {
                  const saved = open.posts.find((p) => p.channel === key);
                  const draft = drafts[key];
                  const editing = draft !== undefined;
                  const busy = busyChannel === key;
                  const value = draft ?? '';

                  return (
                    <div key={key} className="rounded-lg border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {label}
                        </span>
                        {saved && (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300">
                            <Check className="h-3.5 w-3.5" />
                            Posted {formatDate(saved.postedAt)}
                          </span>
                        )}
                      </div>

                      {saved && !editing ? (
                        <div className="mt-2 space-y-2">
                          <a
                            href={saved.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 break-all text-sm text-primary hover:underline"
                          >
                            {saved.url}
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyChannel !== null}
                              onClick={() =>
                                setDrafts((d) => ({ ...d, [key]: saved.url }))
                              }
                            >
                              <Pencil className="mr-2 h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyChannel !== null}
                              className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => removePost(open, key, label)}
                            >
                              {busy ? (
                                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="mr-2 h-3.5 w-3.5" />
                              )}
                              Remove
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <form
                          className="mt-2 flex flex-wrap gap-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            savePost(open, key, label, value.trim());
                          }}
                        >
                          <Input
                            type="url"
                            inputMode="url"
                            aria-label={`${label} post link`}
                            placeholder="https://"
                            value={value}
                            maxLength={MAX_POST_URL_LENGTH}
                            disabled={busy}
                            onChange={(e) =>
                              setDrafts((d) => ({
                                ...d,
                                [key]: e.target.value,
                              }))
                            }
                            className="min-w-0 flex-1 basis-56"
                          />
                          <Button
                            type="submit"
                            size="sm"
                            disabled={!value.trim() || busyChannel !== null}
                          >
                            {busy && (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Save
                          </Button>
                          {saved && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => closeDraft(key)}
                            >
                              Cancel
                            </Button>
                          )}
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-muted-foreground">
                The sponsor is emailed the first time each channel is saved. The
                save that completes all five sends one email listing every link.
                Editing or removing a link sends no email.
              </p>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
