import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Accent = 'default' | 'blue' | 'green' | 'amber' | 'rose' | 'purple';

const ACCENT_CLASSES: Record<Accent, string> = {
  default: 'bg-primary/10 text-primary',
  blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  green: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  purple: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
};

function StatCard({
  title,
  value,
  loading = false,
  sub,
  icon: Icon,
  accent = 'default',
}: {
  title: string;
  value: string | number;
  loading?: boolean;
  sub?: string;
  icon?: LucideIcon;
  accent?: Accent;
}) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="flex items-start justify-between gap-4 p-6">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {loading ? (
            <div className="mt-2 h-8 w-24 animate-pulse rounded bg-muted" />
          ) : (
            <p className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-semibold tracking-tight text-foreground">
                {value}
              </span>
              {sub && (
                <span className="text-sm text-muted-foreground">{sub}</span>
              )}
            </p>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
              ACCENT_CLASSES[accent]
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default StatCard;
