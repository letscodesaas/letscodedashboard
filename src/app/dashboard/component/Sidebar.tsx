/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react/no-unescaped-entities */
'use client';
import {
  Calendar,
  ChevronDown,
  Home,
  LogOut,
  Settings,
  Users,
  Briefcase,
  Package,
  Mail,
  MessageSquare,
  User,
  Book,
  Logs,
  List,
  BarChart3,
  ShieldCheck,
} from 'lucide-react';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Separator } from '@radix-ui/react-separator';
import { useAuth } from '@/hooks/useAuth';

// Import your auth context - adjust the import path as needed
// import { AuthContext } from '@/context/Authcontext'

// Navigation items configuration
const navigationItems = [
  {
    title: 'General',
    url: '/dashboard',
    icon: Home,
  },
  {
    title: 'Task Manager',
    url: '/dashboard/taskmanager',
    icon: Calendar,
  },
  {
    title: 'Interview Experiences',
    url: '/dashboard/interview-experience',
    icon: MessageSquare,
  },
  {
    title: 'Public Profile',
    url: '/dashboard/public-profile',
    icon: User,
  },
  {
    title: 'Manage Subscribers',
    url: '/dashboard/subscribers',
    icon: User,
  },
  {
    title: 'Manage Newsletters',
    url: '/dashboard/managenewsletters',
    icon: List,
  },
  {
    title: 'Newsletters logs',
    url: '/dashboard/notificationlogs',
    icon: List,
  },
  {
    title: 'Submission Logs',
    url: '/dashboard/submission',
    icon: Logs,
  },
  {
    title: 'Questions',
    url: '/dashboard/questions',
    icon: Book,
  },
  {
    title: 'Contest Registation',
    url: '/dashboard/contest',
    icon: MessageSquare,
  },
  {
    title: 'AI Tools Analytics',
    url: '/dashboard/ai-tools-stats',
    icon: BarChart3,
  },
  {
    title: 'Resume Builder Stats',
    url: '/dashboard/resume-builder-stats',
    icon: BarChart3,
  },
  {
    title: 'Job Tracker Stats',
    url: '/dashboard/job-tracker-stats',
    icon: BarChart3,
  },
  {
    title: 'Study Plan Stats',
    url: '/dashboard/study-plan-stats',
    icon: BarChart3,
  },
  {
    title: 'DSA Sheet Stats',
    url: '/dashboard/dsa-sheet-stats',
    icon: BarChart3,
  },
  {
    title: 'Feed Moderation',
    url: '/dashboard/feed-moderation',
    icon: ShieldCheck,
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const LetsCodeLogo =
    'https://d3l4smlx4vuygm.cloudfront.net/IMG_20250123_135429_806.webp';
  const [logoFailed, setLogoFailed] = useState(false);

  const auth = useAuth();
  const { email, policy, id, role } = auth;

  const handleLogout = () => {
    window.sessionStorage.removeItem('token');
    window.location.replace('/');
  };

  // Conditional navigation items based on permissions
  const getConditionalItems = () => {
    const items = [];

    // Show everything to admin
    if (role === 'admin') {
      items.push(
        { title: 'Manage Teams', url: '/dashboard/team/manage', icon: Users },
        { title: 'Create Teams', url: '/dashboard/team/create', icon: Users },
        {
          title: 'Create Jobs',
          url: '/dashboard/jobs/create',
          icon: Briefcase,
        },
        {
          title: 'Show All Jobs',
          url: '/dashboard/jobs/show',
          icon: Briefcase,
        },
        {
          title: 'Create Products',
          url: '/dashboard/product/create',
          icon: Package,
        },
        {
          title: 'Show Products',
          url: '/dashboard/product/show',
          icon: Package,
        }
      );
      return items;
    }

    // Non-admin: Policy-based access
    // Team management is intentionally excluded here — members can never
    // manage/create teams regardless of their policy (see accessControl.ts).

    if (policy?.[0]?.access) {
      if (policy[0].resources.includes('Create')) {
        items.push({
          title: 'Create Jobs',
          url: '/dashboard/jobs/create',
          icon: Briefcase,
        });
      }
      if (policy[0].resources.includes('Manage')) {
        items.push({
          title: 'Show All Jobs',
          url: '/dashboard/jobs/show',
          icon: Briefcase,
        });
      }
    }

    if (policy?.[4]?.access) {
      items.push({
        title: 'Interview Experiences',
        url: '/dashboard/interview-experience',
        icon: MessageSquare,
      });
    }

    if (policy?.[1]?.access) {
      if (policy[1].resources.includes('Create')) {
        items.push({
          title: 'Create Products',
          url: '/dashboard/product/create',
          icon: Package,
        });
      }
      if (policy[1].resources.includes('Manage')) {
        items.push({
          title: 'Show Products',
          url: '/dashboard/product/show',
          icon: Package,
        });
      }
    }

    if (policy?.[3]?.access) {
      items.push({
        title: 'Manage Newsletters',
        url: '/dashboard/managenewsletters',
        icon: Mail,
      });
    }
    return items;
  };

  const conditionalItems = getConditionalItems();
  const visibleNavigationItems = role === 'admin' ? navigationItems : [];
  const userInitials = email?.split('@')[0]?.slice(0, 2)?.toUpperCase() || 'LC';

  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="/dashboard" className="flex items-center gap-2">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                  {logoFailed ? (
                    <span className="text-xs font-bold">LC</span>
                  ) : (
                    <img
                      src={LetsCodeLogo}
                      alt="Logo"
                      className="h-6 w-6"
                      onError={() => setLogoFailed(true)}
                    />
                  )}
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">LET'S CODE</span>
                  <span className="truncate text-xs text-muted-foreground">
                    Dashboard
                  </span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <Separator className="my-2" />
      <SidebarContent>
        {visibleNavigationItems.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Navigation</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {visibleNavigationItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={pathname === item.url}>
                      <a href={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {conditionalItems.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Features</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {conditionalItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={pathname === item.url}>
                      <a href={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage src="/placeholder.svg" alt={email} />
                    <AvatarFallback className="rounded-lg bg-gradient-to-br from-primary to-primary/70 text-primary-foreground">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">
                      {userInitials}
                    </span>
                    <span className="truncate text-xs">{email}</span>
                  </div>
                  <ChevronDown className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                side="bottom"
                align="end"
                sideOffset={4}
              >
                <DropdownMenuItem asChild>
                  <a href="/dashboard/profile">
                    <User />
                    Profile
                  </a>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a href="/dashboard/settings">
                    <Settings />
                    Settings
                  </a>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
