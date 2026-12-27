/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { DB } from '@/utils/db';
import { Feedback, FEEDBACK_STATUSES } from '@/models/Feedback.Model';
import { isAllowed } from '@/lib/isAllowed';

DB();

// Only `status` can be changed from the dashboard.
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: 'Invalid feedback ID' },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => ({}));
  if (!FEEDBACK_STATUSES.includes(body.status)) {
    return NextResponse.json(
      {
        success: false,
        message: `Status must be one of: ${FEEDBACK_STATUSES.join(', ')}`,
      },
      { status: 400 }
    );
  }

  try {
    await isAllowed(body.token, 'admin', 5);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 403 }
    );
  }

  try {
    const updated = await Feedback.findByIdAndUpdate(
      id,
      { $set: { status: body.status } },
      { new: true }
    ).lean();
    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Feedback not found' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to update feedback',
        error: error.message,
      },
      { status: 500 }
    );
  }
}
