'use client';

import type React from 'react';
import { usePathname } from 'next/navigation';
import { ShieldAlert, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { matchAdminOnlyRoute } from '@/lib/accessControl';

export function AccessGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const auth = useAuth();

  const matchedRoute = matchAdminOnlyRoute(pathname);
  const hasPolicyAccess =
    matchedRoute?.policyIndex !== undefined &&
    Boolean(auth?.policy?.[matchedRoute.policyIndex]?.access);
  const isRestricted =
    auth?.role !== 'admin' && matchedRoute !== undefined && !hasPolicyAccess;

  if (isRestricted) {
    // '/dashboard' is the default landing page after login, so a member
    // arriving here hasn't tried to reach a page they were denied — greet
    // them instead of showing a rejection message.
    if (pathname === '/dashboard') {
      return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            Welcome{auth?.email ? `, ${auth.email}` : ''}!
          </h2>
          <p className="text-muted-foreground">
            Use the sidebar to get to the tools available to you.
          </p>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border p-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-semibold text-foreground">
          Access Restricted
        </h2>
        <p className="text-muted-foreground">
          You don&apos;t have permission to view this page.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
