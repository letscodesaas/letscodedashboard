// Pages only role === 'admin' may view; members are blocked even via direct URL.
// A route with a policyIndex is instead allowed for members whose policy at
// that index grants access (mirrors the Sidebar's per-feature policy gating).
export const ADMIN_ONLY_ROUTES: { route: string; policyIndex?: number }[] = [
  { route: '/dashboard' },
  { route: '/dashboard/taskmanager' },
  { route: '/dashboard/interview-experience', policyIndex: 4 },
  { route: '/dashboard/public-profile' },
  { route: '/dashboard/subscribers' },
  { route: '/dashboard/managenewsletters', policyIndex: 3 },
  { route: '/dashboard/notificationlogs' },
  { route: '/dashboard/submission' },
  { route: '/dashboard/questions' },
  { route: '/dashboard/contest' },
  { route: '/dashboard/ai-tools-stats' },
  { route: '/dashboard/resume-builder-stats' },
  { route: '/dashboard/job-tracker-stats' },
  { route: '/dashboard/study-plan-stats' },
  { route: '/dashboard/dsa-sheet-stats' },
  { route: '/dashboard/feed-moderation' },
  { route: '/dashboard/feedback', policyIndex: 5 },
  { route: '/dashboard/sponsor-approvals', policyIndex: 6 },
  { route: '/dashboard/sponsor-posts', policyIndex: 6 },
  // Team management can create/edit accounts and grant roles, so it's
  // always admin-only — members never get in via policy, unlike newsletters.
  { route: '/dashboard/team/manage' },
  { route: '/dashboard/team/create' },
];

export function matchAdminOnlyRoute(pathname: string) {
  return ADMIN_ONLY_ROUTES.find(
    ({ route }) =>
      pathname === route ||
      (route !== '/dashboard' && pathname.startsWith(`${route}/`))
  );
}
