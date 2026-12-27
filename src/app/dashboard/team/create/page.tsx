'use client';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import { trpc } from '@/app/_trpc/client';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  feedbackPolicy,
  interviewExperiencePolicy,
  jobsPolicy,
  newslettersPolicy,
  productsPolicy,
  sponsorApprovalsPolicy,
  teamsPolicy,
} from '@/utils/policy';

type PolicyLevel = '0' | '1' | '2';

interface PolicyLevels {
  jobs: PolicyLevel;
  products: PolicyLevel;
  newsletters: PolicyLevel;
  interviewExperience: PolicyLevel;
  feedback: PolicyLevel;
  sponsorApprovals: PolicyLevel;
}

const STANDARD_OPTIONS = (label: string): [PolicyLevel, string][] => [
  ['0', `No ${label}`],
  ['1', `Manage ${label}s`],
  ['2', `Manage and Create ${label}s`],
];

// Team access is intentionally not editable here — members can never
// manage/create teams (see accessControl.ts), so it's always level '0'.
// Order still matters for the remaining categories: this becomes the policy
// array index (0=jobs, 1=products, 2=teams, 3=newsletters,
// 4=interviewExperience, 5=feedback, 6=sponsorApprovals), which Sidebar/Authcontext read positionally.
const POLICY_CATEGORIES: {
  key: keyof PolicyLevels;
  label: string;
  build: (level: string) => unknown;
  options: [PolicyLevel, string][];
}[] = [
  {
    key: 'jobs',
    label: 'Job',
    build: jobsPolicy,
    options: STANDARD_OPTIONS('Job'),
  },
  {
    key: 'products',
    label: 'Product',
    build: productsPolicy,
    options: STANDARD_OPTIONS('Product'),
  },
  {
    key: 'newsletters',
    label: 'Newsletter',
    build: newslettersPolicy,
    options: STANDARD_OPTIONS('Newsletter'),
  },
  {
    key: 'interviewExperience',
    label: 'Interview Experience',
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
    label: 'Feedback',
    build: feedbackPolicy,
    options: [
      ['0', 'No Access'],
      ['1', 'View and manage Feedback'],
    ],
  },
  {
    key: 'sponsorApprovals',
    label: 'Sponsor Approvals',
    build: sponsorApprovalsPolicy,
    // Approving or rejecting emails the sponsor and controls what appears
    // on the public site, so grant this deliberately.
    options: [
      ['0', 'No Access'],
      ['1', 'Approve and reject Sponsor listings'],
    ],
  },
];

const DEFAULT_LEVELS: PolicyLevels = {
  jobs: '0',
  products: '0',
  newsletters: '0',
  interviewExperience: '0',
  feedback: '0',
  sponsorApprovals: '0',
};

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [levels, setLevels] = useState<PolicyLevels>(DEFAULT_LEVELS);

  async function createUser() {
    try {
      const info = await trpc.auth.signup.mutate({
        email,
        password,
        role,
        verified: false,
        policy: [
          jobsPolicy(levels.jobs),
          productsPolicy(levels.products),
          teamsPolicy('0'),
          newslettersPolicy(levels.newsletters),
          interviewExperiencePolicy(levels.interviewExperience),
          feedbackPolicy(levels.feedback),
          sponsorApprovalsPolicy(levels.sponsorApprovals),
        ] as never,
      });
      if (info?.statusCode == 201) {
        toast('User created');
      }
      setEmail('');
      setPassword('');
      setRole('');
      setLevels(DEFAULT_LEVELS);
    } catch (error) {
      console.log(error);
      toast('Something went wrong');
    }
  }

  return (
    <div className={cn('flex flex-col gap-6 w-full p-10')}>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Add New Member</CardTitle>
          <CardDescription>
            Enter your email below to login to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label htmlFor="password">Password</Label>
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label htmlFor="role">Role</Label>
                </div>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger className="">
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
                <div key={category.key} className="space-y-3">
                  <Label className="text-sm font-medium">
                    {category.label} Policy
                  </Label>
                  {category.options.map(([level, description]) => (
                    <div key={level} className="flex items-center space-x-2">
                      <input
                        type="radio"
                        name={`create-${category.key}`}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        checked={levels[category.key] === level}
                        onChange={() =>
                          setLevels((prev) => ({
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

              <Button onClick={createUser} className="w-full">
                Create
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
