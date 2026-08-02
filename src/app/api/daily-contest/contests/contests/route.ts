import {  NextResponse } from 'next/server';
import { DB } from '@/utils/db';
import { DailyContest } from '@/models/Daily.Contest.Model';

DB();
export const GET = async () => {
  try {
    const data = await DailyContest.find({
      createdAt: -1,
    });
    if (!data) {
      return NextResponse.json(
        { message: 'success', data: [] },
        { status: 200 }
      );
    }
    return NextResponse.json(
      { message: 'success', data: data },
      { status: 201 }
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: 'Internal Server error' },
      { status: 500 }
    );
  }
};
