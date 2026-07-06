/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import React from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import {
  Trash2,
  Users,
  Globe,
  CheckCircle2,
  Eye,
  Award,
  Percent,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import StatCard from '@/components/ui/stat';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const ROLE_OPTIONS = [
  { value: 'all', label: 'All Roles' },
  { value: 'student', label: 'Student' },
  { value: 'professional', label: 'Professional' },
  { value: 'mentor', label: 'Mentor' },
  { value: 'admin', label: 'Admin' },
];

const VISIBILITY_OPTIONS = [
  { value: 'all', label: 'All Profiles' },
  { value: 'true', label: 'Public' },
  { value: 'false', label: 'Private' },
];

function displayName(user: any) {
  return user.firstname && user.lastname
    ? `${user.firstname} ${user.lastname}`
    : user.username || 'No Name';
}

function initial(user: any) {
  return (user.firstname?.[0] || user.username?.[0] || '?').toUpperCase();
}

function UserAvatar({ user, size = 'lg' }: { user: any; size?: 'sm' | 'lg' }) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const dimension = size === 'lg' ? 'h-14 w-14' : 'h-10 w-10';

  if (user.profilePic && !imgFailed) {
    return (
      <img
        src={user.profilePic}
        alt="Profile"
        className={`${dimension} shrink-0 rounded-full border-2 border-border object-cover`}
        onError={() => setImgFailed(true)}
      />
    );
  }
  return (
    <div
      className={`${dimension} flex shrink-0 items-center justify-center rounded-full border-2 border-border bg-gradient-to-br from-indigo-400 to-purple-500 text-xl font-bold text-white`}
    >
      {initial(user)}
    </div>
  );
}

const Page = () => {
  const { token } = useAuth();
  const [response, setResponse] = React.useState<any>(null);
  const [selectedUser, setSelectedUser] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);
  const [role, setRole] = React.useState<string>('all');
  const [publicProfile, setPublicProfile] = React.useState<string>('all');
  const [deleteTarget, setDeleteTarget] = React.useState<any>(null);
  const [deleteLoading, setDeleteLoading] = React.useState(false);

  const fetchProfiles = React.useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      ...(role !== 'all' ? { role } : {}),
      ...(publicProfile !== 'all' ? { publicProfile } : {}),
    });
    fetch(`/api/public-profile?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => setResponse(data))
      .catch((error) => {
        setResponse(null);
        console.error('Error fetching public profiles:', error);
      })
      .finally(() => setLoading(false));
  }, [page, limit, role, publicProfile]);

  React.useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  const redirectToProfile = (userId: string) => {
    window.open(`https://www.lets-code.co.in/u/${userId}`, '_blank');
  };

  const deleteProfile = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/public-profile/${deleteTarget._id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Profile deleted');
        setDeleteTarget(null);
        fetchProfiles();
      } else {
        toast.error(data.message || 'Failed to delete profile');
      }
    } catch {
      toast.error('Failed to delete profile');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Lazy load modal to avoid SSR issues
  const ProfileDetailsModal = React.useMemo(
    () => dynamic(() => import('./ProfileDetailsModal'), { ssr: false }),
    []
  );

  const stats = response?.data?.stats;
  const users = response?.data?.users;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-2 py-6 sm:px-4 md:px-6">
      <div className="relative overflow-hidden rounded-xl border bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Public Profiles
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse, filter, and moderate user profiles across the platform.
        </p>
      </div>

      {/* Filter Controls */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 md:flex-row md:items-end">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="role" className="text-sm font-medium">
              Role
            </label>
            <Select
              value={role}
              onValueChange={(v) => {
                setRole(v);
                setPage(1);
              }}
            >
              <SelectTrigger id="role" className="w-full md:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="publicProfile" className="text-sm font-medium">
              Visibility
            </label>
            <Select
              value={publicProfile}
              onValueChange={(v) => {
                setPublicProfile(v);
                setPage(1);
              }}
            >
              <SelectTrigger id="publicProfile" className="w-full md:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VISIBILITY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="limit" className="text-sm font-medium">
              Per Page
            </label>
            <Select
              value={String(limit)}
              onValueChange={(v) => {
                setLimit(Number(v));
                setPage(1);
              }}
            >
              <SelectTrigger id="limit" className="w-full md:w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 20, 30, 50].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Stats Section */}
      <section>
        <h2 className="mb-4 text-xl font-semibold">Statistics</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <StatCard
            title="Total Users"
            value={stats?.totalUsers ?? 0}
            loading={!response}
            icon={Users}
            accent="blue"
          />
          <StatCard
            title="Public Profiles"
            value={stats?.publicProfiles ?? 0}
            loading={!response}
            icon={Globe}
            accent="green"
          />
          <StatCard
            title="Complete Profiles"
            value={stats?.completeProfiles ?? 0}
            loading={!response}
            icon={CheckCircle2}
            accent="purple"
          />
          <StatCard
            title="Avg Views"
            value={stats?.avgViews ?? 0}
            loading={!response}
            icon={Eye}
            accent="amber"
          />
          <StatCard
            title="Avg Points"
            value={stats?.avgPoints ?? 0}
            loading={!response}
            icon={Award}
            accent="rose"
          />
          <StatCard
            title="% Public"
            value={`${stats?.percentPublic?.toFixed(2) ?? 0}%`}
            loading={!response}
            icon={Percent}
            accent="blue"
          />
          <StatCard
            title="% Complete"
            value={`${stats?.percentComplete ?? 0}%`}
            loading={!response}
            icon={Percent}
            accent="green"
          />
          <StatCard
            title="Public & Complete"
            value={stats?.publicAndComplete ?? 0}
            loading={!response}
            icon={CheckCircle2}
            accent="amber"
          />
        </div>
      </section>

      {/* Role Distribution */}
      {stats?.byRole?.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-semibold">By Role</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {stats.byRole.map((roleData: any, index: number) => (
              <Card key={index}>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">
                    {roleData.role || 'Not Set'}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-foreground">
                    {roleData.count}{' '}
                    <span className="text-sm font-normal text-muted-foreground">
                      users
                    </span>
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Delete Confirmation Modal */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center gap-3">
              {deleteTarget && <UserAvatar user={deleteTarget} size="sm" />}
              <AlertDialogTitle>Delete Profile</AlertDialogTitle>
            </div>
            <AlertDialogDescription>
              Are you sure you want to permanently delete the profile of{' '}
              <span className="font-semibold text-foreground">
                {deleteTarget ? displayName(deleteTarget) : ''}
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                deleteProfile();
              }}
              disabled={deleteLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteLoading ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* User Details Modal */}
      {selectedUser && (
        <ProfileDetailsModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}

      {/* Users List & Pagination */}
      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">
            Users (Page {users?.page ?? page} of {users?.totalPages || 1})
          </h2>
          <p className="text-sm text-muted-foreground">
            Showing {users?.results?.length || 0} of {users?.total || 0} total
            users
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-14 w-14 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : users?.results?.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {users.results.map((user: any) => (
              <Card
                key={user._id}
                className="flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <CardContent className="flex flex-1 flex-col p-4">
                  <div className="flex items-start gap-4">
                    <UserAvatar user={user} />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold text-foreground">
                        {displayName(user)}
                      </h3>
                      {user.username && (
                        <p className="truncate text-sm text-muted-foreground">
                          @{user.username}
                        </p>
                      )}
                      {user.email && (
                        <p className="truncate text-xs text-muted-foreground/80">
                          {user.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Role:</span>{' '}
                      <span className="font-medium text-foreground">
                        {user.role || 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Points:</span>{' '}
                      <span className="font-medium text-foreground">
                        {user.points}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Views:</span>{' '}
                      <span className="font-medium text-foreground">
                        {user.views}
                      </span>
                    </div>
                    <div>
                      <Badge
                        variant={user.publicProfile ? 'default' : 'secondary'}
                      >
                        {user.publicProfile ? 'Public' : 'Private'}
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-3 border-t pt-3">
                    <p className="text-xs text-muted-foreground">
                      Joined:{' '}
                      {user.createdAt
                        ? new Date(user.createdAt).toLocaleDateString()
                        : 'N/A'}
                    </p>
                    <div className="mt-2 flex flex-col gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedUser(user)}
                      >
                        View Details
                      </Button>
                      {user.publicProfile && user.username && (
                        <Button
                          size="sm"
                          onClick={() => redirectToProfile(user.username)}
                        >
                          <ExternalLink className="h-4 w-4" />
                          View Public Profile
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-destructive/30 text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleteTarget(user)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete Profile
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex h-32 items-center justify-center">
            <p className="text-lg text-muted-foreground">No users found.</p>
          </div>
        )}

        {/* Pagination Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          <span className="px-2 text-sm text-muted-foreground">
            Page {page} of {users?.totalPages || 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => p + 1)}
            disabled={loading || (response && !users?.hasNextPage)}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </section>
    </div>
  );
};

export default Page;
