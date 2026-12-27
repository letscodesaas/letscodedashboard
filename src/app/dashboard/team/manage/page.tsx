'use client';

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { trpc } from '@/app/_trpc/client';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  feedbackPolicy,
  interviewExperiencePolicy,
  jobsPolicy,
  productsPolicy,
  sponsorApprovalsPolicy,
  teamsPolicy,
  newslettersPolicy,
} from '@/utils/policy';

// Define the User interface
interface Policy {
  title: string;
  access: boolean;
  resources: string[];
  link: string[];
}

interface User {
  _id: string;
  email: string;
  verified: boolean;
  role: string;
  policy?: Policy[];
}

type PolicyLevel = '0' | '1' | '2';

interface PolicyLevels {
  jobs: PolicyLevel;
  products: PolicyLevel;
  newsletters: PolicyLevel;
  interviewExperience: PolicyLevel;
  feedback: PolicyLevel;
  sponsorApprovals: PolicyLevel;
}

function getPolicyLevel(
  policy: Policy[] | undefined,
  title: string
): PolicyLevel {
  const match = policy?.find((p) => p.title === title);
  if (!match || !match.access) return '0';
  if (match.resources.includes('Create')) return '2';
  if (match.resources.includes('Manage')) return '1';
  return '0';
}

const STANDARD_OPTIONS = (label: string): [PolicyLevel, string][] => [
  ['0', `No ${label}`],
  ['1', `Manage ${label}`],
  ['2', `Manage and Create ${label}`],
];

// Team access is intentionally not editable here — members can never
// manage/create teams (see accessControl.ts), so it's always level '0'.
const POLICY_CATEGORIES: {
  key: keyof PolicyLevels;
  label: string;
  build: (level: string) => Policy;
  options: [PolicyLevel, string][];
}[] = [
  {
    key: 'jobs',
    label: 'Job Policy',
    build: jobsPolicy,
    options: STANDARD_OPTIONS('Jobs'),
  },
  {
    key: 'products',
    label: 'Product Policy',
    build: productsPolicy,
    options: STANDARD_OPTIONS('Products'),
  },
  {
    key: 'newsletters',
    label: 'Newsletter Policy',
    build: newslettersPolicy,
    options: STANDARD_OPTIONS('Newsletters'),
  },
  {
    key: 'interviewExperience',
    label: 'Interview Experience Policy',
    build: interviewExperiencePolicy,
    // No 'Create' tier — interview experiences are submitted by users, only
    // moderated (approve/reject/feature/delete) from the dashboard.
    options: [
      ['0', 'No Access'],
      ['1', 'Manage Interview Experiences'],
    ],
  },
  {
    key: 'feedback',
    label: 'Feedback Policy',
    build: feedbackPolicy,
    options: [
      ['0', 'No Access'],
      ['1', 'View and manage Feedback'],
    ],
  },
  {
    key: 'sponsorApprovals',
    label: 'Sponsor Approvals Policy',
    build: sponsorApprovalsPolicy,
    // Approving or rejecting emails the sponsor and controls what appears
    // on the public site, so grant this deliberately.
    options: [
      ['0', 'No Access'],
      ['1', 'Approve and reject Sponsor listings'],
    ],
  },
];

export default function TableDemo() {
  const [users, setUsers] = useState<User[]>([]);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [editRole, setEditRole] = useState('member');
  const [editLevels, setEditLevels] = useState<PolicyLevels>({
    jobs: '0',
    products: '0',
    newsletters: '0',
    interviewExperience: '0',
    feedback: '0',
    sponsorApprovals: '0',
  });

  const handleUpdate = async (userId: string) => {
    try {
      await trpc.auth.verify.mutate({ id: userId });
      toast('User verification updated');
      // Refresh user list after update
      fetchUsers();
    } catch (error) {
      console.log(error);
      toast('Failed to update user verification');
    }
  };

  const handleDelete = async (userId: string) => {
    try {
      await trpc.auth.delete.mutate({ id: userId });
      toast('User deleted');
      // Refresh user list after delete
      fetchUsers();
    } catch (error) {
      console.log(error);
      const message =
        error instanceof Error ? error.message : 'Failed to delete user';
      toast(message);
    }
  };

  const isAdmin = (user: User) => user.role === 'admin';

  const openEdit = (user: User) => {
    setEditUser(user);
    setEditRole(user.role);
    setEditLevels({
      jobs: getPolicyLevel(user.policy, 'jobs'),
      products: getPolicyLevel(user.policy, 'products'),
      newsletters: getPolicyLevel(user.policy, 'newsletters'),
      interviewExperience: getPolicyLevel(user.policy, 'interviewExperience'),
      feedback: getPolicyLevel(user.policy, 'feedback'),
      sponsorApprovals: getPolicyLevel(user.policy, 'sponsorApprovals'),
    });
  };

  const handleSaveAccess = async () => {
    if (!editUser) return;
    try {
      await trpc.auth.updateAccess.mutate({
        id: editUser._id,
        role: editRole,
        policy: [
          jobsPolicy(editLevels.jobs),
          productsPolicy(editLevels.products),
          teamsPolicy('0'),
          newslettersPolicy(editLevels.newsletters),
          interviewExperiencePolicy(editLevels.interviewExperience),
          feedbackPolicy(editLevels.feedback),
          sponsorApprovalsPolicy(editLevels.sponsorApprovals),
        ],
      });
      toast('Access updated');
      setEditUser(null);
      fetchUsers();
    } catch (error) {
      console.log(error);
      const message =
        error instanceof Error ? error.message : 'Failed to update access';
      toast(message);
    }
  };

  async function fetchUsers() {
    try {
      const data = await trpc.auth.users.query();
      setUsers(data.message);
    } catch (error) {
      console.log(error);
      toast('Failed to fetch users');
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="p-10 w-full">
      <Table>
        <TableCaption>User Management System</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Verification Status</TableHead>
            <TableHead>Role</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user._id}>
              <TableCell>{user.email}</TableCell>
              <TableCell>
                <span
                  className={user.verified ? 'text-green-600' : 'text-red-600'}
                >
                  {user.verified ? 'Verified' : 'Not Verified'}
                </span>
              </TableCell>
              <TableCell>{user.role}</TableCell>
              <TableCell className="text-right space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdate(user._id)}
                >
                  {user.verified ? 'Unverify' : 'Verify'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(user)}
                >
                  Edit Access
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={isAdmin(user)}
                      title={
                        isAdmin(user)
                          ? 'Admin users cannot be deleted'
                          : undefined
                      }
                    >
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this user?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete {user.email}. This action
                        cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDelete(user._id)}>
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3}>Total Users</TableCell>
            <TableCell className="text-right">{users.length}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>

      <Dialog
        open={editUser !== null}
        onOpenChange={(open) => !open && setEditUser(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Access</DialogTitle>
            <DialogDescription>
              Update the role and permissions for {editUser?.email}.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-6">
            <div className="grid gap-2">
              <Label>Role</Label>
              <Select value={editRole} onValueChange={setEditRole}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Role</SelectLabel>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="member">Member</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            {POLICY_CATEGORIES.map((category) => (
              <div key={category.key} className="space-y-2">
                <Label className="text-sm font-medium">{category.label}</Label>
                {category.options.map(([level, description]) => (
                  <div key={level} className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name={`edit-${category.key}`}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                      checked={editLevels[category.key] === level}
                      onChange={() =>
                        setEditLevels((prev) => ({
                          ...prev,
                          [category.key]: level,
                        }))
                      }
                    />
                    <Label className="text-sm font-normal cursor-pointer">
                      {description}
                    </Label>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAccess}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
