import {
  BadgeCheck,
  BarChart3,
  Bot,
  Briefcase,
  BriefcaseBusiness,
  CalendarCheck,
  FileText,
  History,
  Home,
  ListChecks,
  Mail,
  Megaphone,
  MailCheck,
  MessageSquareHeart,
  MessageSquareText,
  Package,
  PackagePlus,
  Route,
  ScrollText,
  ShieldCheck,
  Trophy,
  UserCircle,
  UserPlus,
  Users,
  BookOpen,
  type LucideIcon,
} from 'lucide-react';
import type { Policy } from '@/lib/decodeToken';

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  // Admins see every item. Members see an item only when this returns true.
  // Policy indexes: 0 = jobs, 1 = products, 3 = newsletters,
  // 4 = interview experiences, 5 = feedback, 6 = sponsor approvals
  // (see accessControl.ts).
  memberAccess?: (policy: Policy[]) => boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const can = (index: number, resource?: 'Create' | 'Manage') => {
  return (policy: Policy[]) => {
    const entry = policy[index];
    if (!entry?.access) return false;
    return resource ? Boolean(entry.resources?.includes(resource)) : true;
  };
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { title: 'Home', url: '/dashboard', icon: Home },
      {
        title: 'Task Manager',
        url: '/dashboard/taskmanager',
        icon: CalendarCheck,
      },
    ],
  },
  {
    label: 'Content',
    items: [
      { title: 'Questions', url: '/dashboard/questions', icon: BookOpen },
      {
        title: 'Interview Experiences',
        url: '/dashboard/interview-experience',
        icon: MessageSquareText,
        memberAccess: can(4),
      },
      {
        title: 'Feed Moderation',
        url: '/dashboard/feed-moderation',
        icon: ShieldCheck,
      },
      {
        title: 'Feedback',
        url: '/dashboard/feedback',
        icon: MessageSquareHeart,
        memberAccess: can(5),
      },
      {
        title: 'Sponsor Approvals',
        url: '/dashboard/sponsor-approvals',
        icon: BadgeCheck,
        memberAccess: can(6),
      },
      {
        title: 'Sponsor Posts',
        url: '/dashboard/sponsor-posts',
        icon: Megaphone,
        memberAccess: can(6),
      },
      {
        title: 'Contest Registrations',
        url: '/dashboard/contest',
        icon: Trophy,
      },
      {
        title: 'Submission Logs',
        url: '/dashboard/submission',
        icon: ScrollText,
      },
    ],
  },
  {
    label: 'Jobs & Products',
    items: [
      {
        title: 'All Jobs',
        url: '/dashboard/jobs/show',
        icon: Briefcase,
        memberAccess: can(0, 'Manage'),
      },
      {
        title: 'Post a Job',
        url: '/dashboard/jobs/create',
        icon: BriefcaseBusiness,
        memberAccess: can(0, 'Create'),
      },
      {
        title: 'All Products',
        url: '/dashboard/product/show',
        icon: Package,
        memberAccess: can(1, 'Manage'),
      },
      {
        title: 'Add Product',
        url: '/dashboard/product/create',
        icon: PackagePlus,
        memberAccess: can(1, 'Create'),
      },
    ],
  },
  {
    label: 'Newsletters',
    items: [
      { title: 'Subscribers', url: '/dashboard/subscribers', icon: Mail },
      {
        title: 'Newsletters',
        url: '/dashboard/managenewsletters',
        icon: MailCheck,
        memberAccess: can(3),
      },
      {
        title: 'Send Logs',
        url: '/dashboard/notificationlogs',
        icon: History,
      },
    ],
  },
  {
    label: 'Analytics',
    items: [
      { title: 'AI Tools', url: '/dashboard/ai-tools-stats', icon: Bot },
      {
        title: 'Resume Builder',
        url: '/dashboard/resume-builder-stats',
        icon: FileText,
      },
      {
        title: 'Job Tracker',
        url: '/dashboard/job-tracker-stats',
        icon: BarChart3,
      },
      {
        title: 'Study Plan',
        url: '/dashboard/study-plan-stats',
        icon: Route,
      },
      {
        title: 'DSA Sheet',
        url: '/dashboard/dsa-sheet-stats',
        icon: ListChecks,
      },
    ],
  },
  {
    label: 'People',
    items: [
      {
        title: 'Public Profiles',
        url: '/dashboard/public-profile',
        icon: UserCircle,
      },
      // Team pages are admin-only; members never get them via policy.
      { title: 'Team Members', url: '/dashboard/team/manage', icon: Users },
      {
        title: 'Add Team Member',
        url: '/dashboard/team/create',
        icon: UserPlus,
      },
    ],
  },
];

export function getNavGroups(role?: string, policy?: Policy[]): NavGroup[] {
  if (role === 'admin') return NAV_GROUPS;
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.memberAccess?.(policy ?? [])),
  })).filter((group) => group.items.length > 0);
}

const ALL_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

// The nav item whose URL is the longest prefix of the current path, so
// /dashboard/jobs/update/123 has no match but /dashboard/questions/question
// highlights "Questions".
export function findActiveItem(pathname: string): NavItem | undefined {
  return ALL_ITEMS.filter(
    (item) =>
      pathname === item.url ||
      (item.url !== '/dashboard' && pathname.startsWith(`${item.url}/`))
  ).sort((a, b) => b.url.length - a.url.length)[0];
}

export function findItemByUrl(url: string): NavItem | undefined {
  return ALL_ITEMS.find((item) => item.url === url);
}
