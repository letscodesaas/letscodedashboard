'use client';
import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Inbox,
  Mail,
  MessageSquareHeart,
  RefreshCw,
  Search,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import StatCard from '@/components/ui/stat';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

type Status = 'new' | 'reviewed' | 'resolved';

interface FeedbackItem {
  _id: string;
  userId?: string;
  name?: string;
  email?: string;
  category?: string;
  rating?: number;
  message?: string;
  pageUrl?: string;
  status?: string;
  createdAt?: string;
}

interface Summary {
  total: number;
  new: number;
  averageRating: number | null;
  ratedCount: number;
  categories: { name: string; count: number }[];
}

const STATUS_META: Record<Status, { label: string; className: string }> = {
  new: {
    label: 'New',
    className: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  reviewed: {
    label: 'Reviewed',
    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
};
const STATUSES = Object.keys(STATUS_META) as Status[];
const ALL = 'all';
const PAGE_SIZE = 20;

function StatusBadge({ status }: { status?: string }) {
  const meta = STATUS_META[status as Status];
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize',
        meta?.className ?? 'bg-muted text-muted-foreground'
      )}
    >
      {meta?.label ?? status ?? 'Unknown'}
    </span>
  );
}

function Rating({ value }: { value?: number }) {
  if (typeof value !== 'number') {
    return <span className="text-sm text-muted-foreground">No rating</span>;
  }
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            'h-3.5 w-3.5',
            n <= value
              ? 'fill-amber-400 text-amber-400'
              : 'text-muted-foreground/30'
          )}
        />
      ))}
    </span>
  );
}

const formatDate = (iso?: string, withTime = false) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
};

export default function FeedbackPage() {
  const token = useAuth()?.token;

  const [items, setItems] = React.useState<FeedbackItem[]>([]);
  const [summary, setSummary] = React.useState<Summary | null>(null);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchInput, setSearchInput] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [status, setStatus] = React.useState(ALL);
  const [category, setCategory] = React.useState(ALL);
  const [rating, setRating] = React.useState(ALL);
  const [page, setPage] = React.useState(1);

  const [selected, setSelected] = React.useState<FeedbackItem | null>(null);
  const [updating, setUpdating] = React.useState(false);

  // Wait until typing pauses before searching.
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = React.useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_SIZE),
    });
    if (search) params.set('search', search);
    if (status !== ALL) params.set('status', status);
    if (category !== ALL) params.set('category', category);
    if (rating !== ALL) params.set('rating', rating);

    try {
      const res = await fetch(`/api/feedback?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Request failed');
      setItems(data.data.items);
      setSummary(data.data.summary);
      setTotal(data.data.pagination.total);
      setTotalPages(data.data.pagination.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }, [token, page, search, status, category, rating]);

  React.useEffect(() => {
    load();
  }, [load]);

  const hasFilters =
    Boolean(search) || status !== ALL || category !== ALL || rating !== ALL;

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setStatus(ALL);
    setCategory(ALL);
    setRating(ALL);
    setPage(1);
  };

  const changeFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  const updateStatus = async (item: FeedbackItem, next: Status) => {
    if (item.status === next) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/feedback/${item._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next, token }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Request failed');
      setSelected((current) =>
        current?._id === item._id ? { ...current, status: next } : current
      );
      toast.success(`Marked as ${STATUS_META[next].label.toLowerCase()}`);
      load();
    } catch (err) {
      toast.error(
        `Could not update the status. ${err instanceof Error ? err.message : ''}`
      );
    } finally {
      setUpdating(false);
    }
  };

  const topCategory = summary?.categories[0];
  const firstRow = (page - 1) * PAGE_SIZE + 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Feedback"
        description="What users send from the feedback form in the main app."
        actions={
          <Button variant="outline" size="sm" disabled={loading} onClick={load}>
            <RefreshCw
              className={cn('mr-2 h-4 w-4', loading && 'animate-spin')}
            />
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total feedback"
          value={(summary?.total ?? 0).toLocaleString()}
          loading={!summary && loading}
          icon={MessageSquareHeart}
          accent="aqua"
        />
        <StatCard
          title="New"
          value={(summary?.new ?? 0).toLocaleString()}
          sub={summary?.new ? 'to review' : undefined}
          loading={!summary && loading}
          icon={Inbox}
          accent="amber"
        />
        <StatCard
          title="Average rating"
          value={
            summary?.averageRating != null
              ? `${summary.averageRating.toFixed(1)} / 5`
              : '—'
          }
          sub={
            summary?.ratedCount
              ? `from ${summary.ratedCount.toLocaleString()}`
              : undefined
          }
          loading={!summary && loading}
          icon={Star}
          accent="purple"
        />
        <StatCard
          title="Top category"
          value={topCategory?.name ?? '—'}
          sub={topCategory ? topCategory.count.toLocaleString() : undefined}
          loading={!summary && loading}
          icon={Tag}
          accent="green"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, or message"
            aria-label="Search feedback"
            className="pl-9"
          />
        </div>
        <Select value={status} onValueChange={changeFilter(setStatus)}>
          <SelectTrigger className="w-36" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_META[s].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={changeFilter(setCategory)}>
          <SelectTrigger className="w-40" aria-label="Filter by category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {summary?.categories.map((c) => (
              <SelectItem key={c.name} value={c.name}>
                {c.name} ({c.count})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={rating} onValueChange={changeFilter(setRating)}>
          <SelectTrigger className="w-32" aria-label="Filter by rating">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All ratings</SelectItem>
            {[5, 4, 3, 2, 1].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n} {n === 1 ? 'star' : 'stars'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="mr-1 h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span>Could not load feedback. {error}</span>
          <Button variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        </div>
      )}

      <Card className="overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-32">Date</TableHead>
              <TableHead>From</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead className="w-[40%]">Message</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && items.length === 0 ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <TableCell key={j}>
                      <div className="h-4 w-full max-w-32 animate-pulse rounded bg-muted" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6} className="py-16 text-center">
                  <Inbox className="mx-auto h-8 w-8 text-muted-foreground/50" />
                  <p className="mt-3 font-medium text-foreground">
                    {hasFilters
                      ? 'No feedback matches these filters'
                      : 'No feedback yet'}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {hasFilters
                      ? 'Try a different search or clear the filters.'
                      : 'Entries appear here as soon as users submit the feedback form.'}
                  </p>
                  {hasFilters && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow
                  key={item._id}
                  tabIndex={0}
                  onClick={() => setSelected(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelected(item);
                    }
                  }}
                  className="cursor-pointer focus-visible:bg-muted/50 focus-visible:outline-none"
                >
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(item.createdAt)}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-foreground">
                      {item.name || 'Anonymous'}
                    </p>
                    {item.email && (
                      <p className="text-xs text-muted-foreground">
                        {item.email}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>{item.category || '—'}</TableCell>
                  <TableCell>
                    <Rating value={item.rating} />
                  </TableCell>
                  <TableCell>
                    <p className="line-clamp-2 text-sm">
                      {item.message || '—'}
                    </p>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={item.status} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            Showing {firstRow}–{Math.min(firstRow + items.length - 1, total)} of{' '}
            {total.toLocaleString()}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <span className="tabular-nums">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <Sheet
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <SheetContent className="flex w-full flex-col gap-6 overflow-y-auto sm:max-w-lg">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.name || 'Anonymous'}</SheetTitle>
                <SheetDescription>
                  {formatDate(selected.createdAt, true)}
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={selected.status} />
                <Rating value={selected.rating} />
                {selected.category && (
                  <span className="rounded-full border px-2 py-0.5 text-xs">
                    {selected.category}
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Message
                </h3>
                <p className="mt-2 whitespace-pre-wrap break-words rounded-lg border bg-muted/40 p-4 text-sm leading-relaxed">
                  {selected.message || 'No message.'}
                </p>
              </div>

              <dl className="grid gap-3 text-sm">
                {selected.email && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Email</dt>
                    <dd className="break-all">{selected.email}</dd>
                  </div>
                )}
                {selected.pageUrl && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Sent from</dt>
                    <dd>
                      <a
                        href={selected.pageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 break-all text-primary hover:underline"
                      >
                        {selected.pageUrl}
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    </dd>
                  </div>
                )}
                {selected.userId && (
                  <div>
                    <dt className="text-xs text-muted-foreground">User ID</dt>
                    <dd className="break-all font-mono text-xs">
                      {selected.userId}
                    </dd>
                  </div>
                )}
              </dl>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Status
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={selected.status === s ? 'default' : 'outline'}
                      disabled={updating}
                      aria-pressed={selected.status === s}
                      onClick={() => updateStatus(selected, s)}
                    >
                      {STATUS_META[s].label}
                    </Button>
                  ))}
                </div>
              </div>

              {selected.email && (
                <Button asChild variant="outline" className="mt-auto">
                  <a
                    href={`mailto:${selected.email}?subject=${encodeURIComponent("Your feedback on Let's Code")}`}
                  >
                    <Mail className="mr-2 h-4 w-4" />
                    Reply by email
                  </a>
                </Button>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
