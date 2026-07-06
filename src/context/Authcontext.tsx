'use client';
import React, { useEffect, useState, createContext } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { decodeToken, UserInfo } from '@/lib/decodeToken';
import { trpc } from '@/app/_trpc/client';

export const AuthContexts = createContext<UserInfo | null>(null);

function AuthContext({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    const token = window.sessionStorage.getItem('token');
    const publicRoutes = ['/', '/register', '/forgot-password'];

    const isPublicRoute = publicRoutes.includes(pathname);

    if (!token) {
      if (!isPublicRoute) {
        router.push('/');
      }
      setIsAuthChecked(true);
      return;
    }

    const decoded = decodeToken(token);
    if (decoded) {
      setUserInfo({ ...decoded, token });
      // Redirect logged-in users away from auth pages
      if (isPublicRoute && pathname !== '/') {
        router.push('/dashboard');
      }

      // The token's role/policy are frozen at login time. Re-fetch the
      // current values so admin-side access changes apply immediately
      // instead of requiring the member to log out and back in.
      if (decoded.id) {
        trpc.auth.me
          .query({ id: decoded.id })
          .then((res) => {
            if (cancelled) return;
            setUserInfo((prev) =>
              prev
                ? {
                    ...prev,
                    role: res.message.role,
                    policy: res.message.policy,
                  }
                : prev
            );
          })
          .catch((err) => console.warn('Failed to refresh access', err));
      }
    } else {
      console.warn('Invalid token');
      sessionStorage.removeItem('token');
      router.push('/');
    }

    setIsAuthChecked(true);

    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  if (!isAuthChecked) return null; // Optional: loading spinner here

  return (
    <AuthContexts.Provider value={userInfo}>{children}</AuthContexts.Provider>
  );
}

export default AuthContext;
