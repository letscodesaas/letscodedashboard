'use client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader } from 'lucide-react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Field, FieldGroup } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { useState, useEffect } from 'react';
import { get_contests } from '../_handlers/handler';

function Page() {
  const [contestList, setContestList] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    try {
      const form = new FormData();
      const response = await fetch('/api/daily-contest/contests/contest', {
        method: 'POST',
        body: JSON.stringify(form),
        headers: {
          '': '',
        },
      });
      const data = await response.json();
      console.log(data);
    } catch (error) {
      throw new Error(String(error));
    }
  };

  useEffect(() => {
    setLoading(true);
    get_contests()
      .then((d) => {
        if (!d) {
          setLoading(true);
        }
        setContestList(d);
        setLoading(false);
      })
      .catch(() => {
        setContestList([]);
        setLoading(false);
      });
  }, []);

  return (
    <div className="w-full">
      <div className="flex flex-col items-end justify-end ">
        <Dialog>
          <form onSubmit={handleSubmit}>
            <DialogTrigger asChild>
              <Button variant="outline" className="bg-black text-white">
                Add Contest
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Publish Contest</DialogTitle>
                <DialogDescription>Add new contest</DialogDescription>
              </DialogHeader>
              <FieldGroup>
                <Field>
                  <Label htmlFor="contestName">Contest Name</Label>
                  <Input
                    id="contestName"
                    name="contestName"
                    defaultValue="Contest-456"
                  />
                </Field>
                <Field>
                  <Label htmlFor="contestDescription">
                    Contest Description
                  </Label>
                  <Textarea
                    id="contestDescription"
                    name="contestDescription"
                    defaultValue="Contest for rating 3400+"
                  />
                </Field>
                <div className="flex flex-row">
                  <Field>
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input type="date" id="startDate" name="startDate" />
                  </Field>
                  <Field>
                    <Label htmlFor="endDate">End Date</Label>
                    <Input type="date" id="endDate" name="endDate" />
                  </Field>
                </div>

                <div className="flex flex-row">
                  <Field>
                    <Label htmlFor="startTime">Start Time</Label>
                    <Input type="time" id="startTime" name="startTime" />
                  </Field>
                  <Field>
                    <Label htmlFor="endTime">End Time</Label>
                    <Input type="time" id="endTime" name="endTime" />
                  </Field>
                </div>
              </FieldGroup>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button type="submit">Publish</Button>
              </DialogFooter>
            </DialogContent>
          </form>
        </Dialog>
      </div>

      {contestList?.length === 0 ? (
        <div className="w-full text-xl font-semibold text-center">
          No contest Data
        </div>
      ) : (
        <Table>
          {/* <TableCaption>A list of your recent invoices.</TableCaption> */}
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Contest Name</TableHead>
              <TableHead>Contest Description</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead className="text-right">End Date</TableHead>
              <TableHead className="text-right">Start Time</TableHead>
              <TableHead className="text-right">End Time</TableHead>
              <TableHead className="text-right">Contest Ended</TableHead>
            </TableRow>
          </TableHeader>
          {loading ? (
            <div className="w-full flex flex-col items-center justify-center">
              <Loader className="text-center text-3xl animate-spin" />
            </div>
          ) : (
            <TableBody>
              {contestList?.map((c) => (
                <TableRow key={c?._id}>
                  <TableCell className="font-medium">
                    {c?.contestName}
                  </TableCell>
                  <TableCell>{c?.contestDescription.trim(0, 10)}</TableCell>
                  <TableCell>{c?.startDate}</TableCell>
                  <TableCell className="text-right">{c?.endDate}</TableCell>
                  <TableCell className="text-right">
                    {c?.startTime}
                  </TableCell>{' '}
                  <TableCell className="text-right">{c?.endTIme}</TableCell>
                  <TableCell className="text-right">
                    {c?.isContestEnd}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          )}
        </Table>
      )}
    </div>
  );
}

export default Page;
