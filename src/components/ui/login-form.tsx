'use client';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useEffect, useState } from 'react';
import { trpc } from '@/app/_trpc/client';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';

export function LoginForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'form'>) {
  const router = useRouter();
  const [userInfo, setUserInfo] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = window.sessionStorage.getItem('token');
    if (token) {
      router.push('/dashboard');
    }
  }, [router]);

  async function userLogin(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!userInfo.email || !userInfo.password) {
      setError('Enter your email and password.');
      return;
    }
    try {
      setLoading(true);
      const info = await trpc.auth.signin.mutate(userInfo);
      window.sessionStorage.setItem('token', info.message);
      toast.success('Signed in');
      router.push('/dashboard');
    } catch {
      setError(
        'Sign-in failed. Check your email and password. New accounts must be verified by an admin first.'
      );
    } finally {
      setLoading(false);
    }
  }

  const trackCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) =>
    setCapsLock(event.getModifierState('CapsLock'));

  return (
    <form
      onSubmit={userLogin}
      noValidate
      className={cn('flex flex-col gap-7', className)}
      {...props}
    >
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Welcome back
        </h1>
        <p className="text-sm text-muted-foreground">
          Sign in with your Let&apos;s Code team account.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              value={userInfo.email}
              onChange={(e) =>
                setUserInfo({ ...userInfo, email: e.target.value })
              }
              placeholder="you@example.com"
              autoComplete="email"
              autoFocus
              className="h-11 rounded-xl bg-card pl-10"
            />
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={userInfo.password}
              onChange={(e) =>
                setUserInfo({ ...userInfo, password: e.target.value })
              }
              onKeyUp={trackCapsLock}
              onBlur={() => setCapsLock(false)}
              autoComplete="current-password"
              aria-describedby={capsLock ? 'caps-lock-hint' : undefined}
              className="h-11 rounded-xl bg-card px-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {capsLock && (
            <p
              id="caps-lock-hint"
              className="text-xs font-medium text-amber-600 dark:text-amber-400"
            >
              Caps Lock is on.
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="group h-11 w-full rounded-xl text-sm font-semibold shadow-md shadow-primary/25"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </Button>
      </div>

      <p className="rounded-xl bg-muted/60 px-3.5 py-3 text-center text-sm text-muted-foreground">
        Forgot your password? Ask an admin to reset it.
      </p>
    </form>
  );
}
