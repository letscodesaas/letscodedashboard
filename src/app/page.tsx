'use client';
import { useState } from 'react';
import { LoginForm } from '@/components/ui/login-form';
import { ThemeToggle } from '@/components/theme-toggle';
import { BarChart3, Mail, ShieldCheck } from 'lucide-react';

const LOGO_URL =
  'https://d3l4smlx4vuygm.cloudfront.net/IMG_20250123_135429_806.webp';

const HIGHLIGHTS = [
  { icon: ShieldCheck, label: 'Moderate content' },
  { icon: Mail, label: 'Send newsletters' },
  { icon: BarChart3, label: 'Track usage' },
];

// Bar heights for the decorative chart in the preview card. Purely visual:
// no labels or numbers, so it cannot be mistaken for real data.
const PREVIEW_BARS = [38, 52, 44, 68, 58, 82, 72, 96];

function Logo() {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
        {failed ? (
          <span className="text-sm font-bold">LC</span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={LOGO_URL}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <div className="flex flex-col leading-tight">
        <span className="text-base font-semibold text-foreground">
          Let&apos;s Code
        </span>
        <span className="text-xs text-muted-foreground">Admin dashboard</span>
      </div>
    </div>
  );
}

// Decorative mock of the dashboard, shown on the aqua panel.
function DashboardPreview() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-md motion-safe:animate-float"
    >
      <div className="rounded-2xl border border-white/25 bg-white/15 p-5 shadow-2xl shadow-cyan-950/30 backdrop-blur-md">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-white/50" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/35" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="ml-3 h-2.5 w-28 rounded-full bg-white/25" />
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl bg-white/15 p-3">
              <span className="block h-2 w-10 rounded-full bg-white/40" />
              <span className="mt-3 block h-4 w-14 rounded-full bg-white/80" />
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-xl bg-white/15 p-4">
          <span className="block h-2 w-20 rounded-full bg-white/40" />
          <div className="mt-4 flex h-28 items-end gap-2">
            {PREVIEW_BARS.map((height, i) => (
              <span
                key={i}
                style={{ height: `${height}%` }}
                className="flex-1 rounded-t-md bg-gradient-to-t from-white/40 to-white/90"
              />
            ))}
          </div>
        </div>
      </div>

      <div className="absolute -bottom-6 -left-8 hidden rounded-xl border border-white/25 bg-white/20 px-4 py-3 shadow-xl shadow-cyan-950/20 backdrop-blur-md xl:flex xl:items-center xl:gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/25">
          <ShieldCheck className="h-4 w-4 text-white" />
        </span>
        <span className="space-y-1.5">
          <span className="block h-2 w-20 rounded-full bg-white/80" />
          <span className="block h-2 w-12 rounded-full bg-white/40" />
        </span>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="relative grid min-h-screen bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Form side */}
      <div className="relative flex flex-col overflow-hidden p-6 md:p-10">
        <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl dark:bg-cyan-500/10" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl dark:bg-teal-500/10 lg:hidden" />

        <header className="relative flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </header>

        <main className="relative flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">
            <LoginForm />
          </div>
        </main>

        <footer className="relative text-center text-xs text-muted-foreground lg:text-left">
          For the Let&apos;s Code team only.
        </footer>
      </div>

      {/* Aqua panel */}
      <div className="relative hidden p-4 lg:block">
        <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-cyan-500 via-teal-600 to-cyan-800 p-12 text-white">
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-cyan-200/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 -left-20 h-[28rem] w-[28rem] rounded-full bg-teal-300/25 blur-3xl" />
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 320"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-48 w-full text-white/10"
          >
            <path
              fill="currentColor"
              d="M0,192L60,176C120,160,240,128,360,133.3C480,139,600,181,720,197.3C840,213,960,203,1080,176C1200,149,1320,107,1380,85.3L1440,64L1440,320L0,320Z"
            />
            <path
              fill="currentColor"
              d="M0,256L80,240C160,224,320,192,480,197.3C640,203,800,245,960,250.7C1120,256,1280,224,1360,208L1440,192L1440,320L0,320Z"
            />
          </svg>

          <div className="relative">
            <h2 className="max-w-md text-balance text-4xl font-semibold leading-tight tracking-tight">
              Everything behind Let&apos;s Code, in one place
            </h2>
            <p className="mt-4 max-w-md text-base text-cyan-50/85">
              Review what users post, reach your subscribers, and see how the
              platform is being used.
            </p>
          </div>

          <div className="relative py-10">
            <DashboardPreview />
          </div>

          <ul className="relative flex flex-wrap gap-2">
            {HIGHLIGHTS.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-sm backdrop-blur-sm"
              >
                <Icon className="h-4 w-4" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
