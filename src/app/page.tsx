'use client';
import { useState } from 'react';
import { LoginForm } from '@/components/ui/login-form';
import { ThemeToggle } from '@/components/theme-toggle';
import { BarChart3, Mail, ShieldCheck } from 'lucide-react';

const LOGO_URL =
  'https://d3l4smlx4vuygm.cloudfront.net/IMG_20250123_135429_806.webp';

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'Moderate content',
    text: 'Review interview experiences, feed posts, and questions.',
  },
  {
    icon: Mail,
    title: 'Reach subscribers',
    text: 'Write newsletters and track every send.',
  },
  {
    icon: BarChart3,
    title: 'Watch usage',
    text: 'See how people use the AI tools, study plans, and DSA sheet.',
  },
];

export default function AdminLoginPage() {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col gap-6 bg-background p-6 md:p-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary text-primary-foreground">
              {logoFailed ? (
                <span className="text-sm font-bold">LC</span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={LOGO_URL}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={() => setLogoFailed(true)}
                />
              )}
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-lg font-semibold text-foreground">
                Let&apos;s Code
              </span>
              <span className="text-xs text-muted-foreground">
                Admin dashboard
              </span>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm">
            <LoginForm />
          </div>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-gradient-to-br from-cyan-600 via-teal-600 to-cyan-800 lg:block">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-cyan-300/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-teal-300/20 blur-3xl" />

        <div className="relative z-10 flex h-full flex-col justify-center p-12 text-white">
          <h2 className="max-w-md text-balance text-4xl font-semibold leading-tight">
            Everything behind Let&apos;s Code, in one place
          </h2>
          <ul className="mt-10 grid max-w-md gap-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="flex items-start gap-4 rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"
              >
                <div className="rounded-lg bg-white/15 p-2">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-sm text-cyan-50/80">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
