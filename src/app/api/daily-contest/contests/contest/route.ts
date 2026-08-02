import { NextRequest, NextResponse } from 'next/server';
import { DB } from '@/utils/db';
import { DailyContest } from '@/models/Daily.Contest.Model';

DB();
export const POST = async (request: NextRequest) => {
  try {
    const data = await request.json();
    const {
      contestName,
      contestDescription,
      startDate,
      endDate,
      StartTime,
      endTime,
      isContestEnd,
    } = await data;
    if (
      !contestName ||
      !contestDescription ||
      !startDate ||
      !endDate ||
      !StartTime ||
      !endTime
    ) {
      return NextResponse.json(
        { message: 'ALL fields are required' },
        { status: 400 }
      );
    }

    const contestInfo = await new DailyContest({
      contestName,
      contestDescription,
      startDate,
      endDate,
      StartTime,
      endTime,
      isContestEnd,
    });
    await contestInfo.save();
    return NextResponse.json({ message: 'success' }, { status: 201 });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: 'Internal Server error' },
      { status: 500 }
    );
  }
};
