'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { ThemeToggle } from '@/components/theme-toggle';
import { findActiveItem } from '@/lib/navigation';

// Labels for sub-pages that are not in the sidebar.
const SUB_PAGE_LABELS: Record<string, string> = {
  update: 'Edit',
  edit: 'Edit',
  editor: 'Editor',
  editorial: 'Editorial',
  question: 'New question',
  questions: 'Edit question',
};

function buildCrumbs(pathname: string) {
  const crumbs: { name: string; path?: string }[] = [];
  if (pathname === '/dashboard') return [{ name: 'Home' }];

  crumbs.push({ name: 'Home', path: '/dashboard' });
  const section = findActiveItem(pathname);
  if (!section) {
    crumbs.push({ name: 'Page' });
    return crumbs;
  }
  if (pathname === section.url) {
    crumbs.push({ name: section.title });
    return crumbs;
  }

  crumbs.push({ name: section.title, path: section.url });
  const rest = pathname.slice(section.url.length).split('/').filter(Boolean);
  const known = rest.find((segment) => SUB_PAGE_LABELS[segment]);
  crumbs.push({ name: known ? SUB_PAGE_LABELS[known] : 'Details' });
  return crumbs;
}

export function DashboardHeader() {
  const pathname = usePathname();
  const crumbs = buildCrumbs(pathname);

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((crumb, index) => (
            <React.Fragment key={`${crumb.name}-${index}`}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem className="truncate">
                {crumb.path ? (
                  <BreadcrumbLink asChild>
                    <Link href={crumb.path}>{crumb.name}</Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage>{crumb.name}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <ThemeToggle />
    </header>
  );
}
