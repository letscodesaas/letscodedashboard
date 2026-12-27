/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { DB } from '@/utils/db';
import { Sponsor, SponsorPlacement } from '@/models/Sponsor.Model';
import { isAllowed } from '@/lib/isAllowed';
import { sendEmail } from '@/utils/sendEmail';
import {
  formatSponsorMonth,
  isBiddingSpot,
  REVIEW_STATUSES,
  spotName,
} from '@/lib/sponsorSpots';
import { sponsorApprovedEmail, sponsorRejectedEmail } from '@/template/sponsor';

DB();

const MAX_REASON_LENGTH = 1000;
const STALE_MESSAGE = 'This listing changed, please review it again';

type EmailStatus = 'sent' | 'no_address' | 'failed';

// PATCH /api/sponsor-approvals/:id
// Body: { status, reason?, updatedAt, expectedStatus, token }
//
// Sets ONLY status, reviewedAt and reviewNote on one placement. The update
// goes through the native driver so Mongoose cannot add `updatedAt` or
// anything else to it.
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: 'Invalid record ID' },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => ({}));

  const status = body.status;
  if (status !== 'approved' && status !== 'rejected') {
    return NextResponse.json(
      { success: false, message: 'Status must be approved or rejected' },
      { status: 400 }
    );
  }

  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (status === 'rejected' && !reason) {
    return NextResponse.json(
      { success: false, message: 'A reason is required to reject a listing' },
      { status: 400 }
    );
  }
  if (reason.length > MAX_REASON_LENGTH) {
    return NextResponse.json(
      {
        success: false,
        message: `The reason must be ${MAX_REASON_LENGTH} characters or fewer`,
      },
      { status: 400 }
    );
  }

  // What the admin was looking at when they decided.
  const seenUpdatedAt = new Date(body.updatedAt);
  if (!body.updatedAt || Number.isNaN(seenUpdatedAt.getTime())) {
    return NextResponse.json(
      { success: false, message: 'updatedAt is required' },
      { status: 400 }
    );
  }
  if (!REVIEW_STATUSES.includes(body.expectedStatus)) {
    return NextResponse.json(
      { success: false, message: 'expectedStatus is required' },
      { status: 400 }
    );
  }
  if (body.expectedStatus === status) {
    return NextResponse.json(
      { success: false, message: `This listing is already ${status}` },
      { status: 409 }
    );
  }

  try {
    await isAllowed(body.token, 'admin', 6);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 403 }
    );
  }

  try {
    await mongoose.connection.asPromise();
    const _id = new mongoose.Types.ObjectId(id);

    // A company that was rejected and refunded cannot have a listing
    // approved: the public site has hidden it and is returning its money.
    if (status === 'approved') {
      const placement: any = await SponsorPlacement.findById(_id)
        .select('sponsorId')
        .lean();
      const blocked = placement
        ? await Sponsor.exists({ _id: placement.sponsorId, blocked: true })
        : null;
      if (blocked) {
        return NextResponse.json(
          {
            success: false,
            message: 'This company was rejected and refunded',
          },
          { status: 409 }
        );
      }
    }

    // Conditional on the exact version and status the admin saw. If the
    // company edited the listing (which resets it to pending and moves
    // updatedAt), or another admin already decided, nothing is written.
    const updated: any = await SponsorPlacement.collection.findOneAndUpdate(
      { _id, updatedAt: seenUpdatedAt, status: body.expectedStatus },
      {
        $set: {
          status,
          reviewedAt: new Date(),
          reviewNote: status === 'rejected' ? reason : '',
        },
      },
      { returnDocument: 'after' }
    );

    if (!updated) {
      const exists = await SponsorPlacement.exists({ _id });
      return NextResponse.json(
        {
          success: false,
          stale: Boolean(exists),
          message: exists ? STALE_MESSAGE : 'Listing not found',
        },
        { status: exists ? 409 : 404 }
      );
    }

    // The update above matches at most once per decision, so this email
    // is sent at most once per decision. It is not retried.
    let emailStatus: EmailStatus = 'no_address';
    try {
      const sponsor: any = await Sponsor.findById(updated.sponsorId)
        .select('email')
        .lean();
      const email =
        typeof sponsor?.email === 'string' ? sponsor.email.trim() : '';
      if (email) {
        const name = spotName(updated.spot);
        const mail =
          status === 'approved'
            ? sponsorApprovedEmail({
                spotName: name,
                month: formatSponsorMonth(updated.month),
                bidding: isBiddingSpot(updated.spot),
              })
            : sponsorRejectedEmail({ spotName: name, reason });
        await sendEmail({ destinationMail: email, ...mail });
        emailStatus = 'sent';
      }
    } catch (error) {
      console.error('Sponsor decision email failed:', error);
      emailStatus = 'failed';
    }

    return NextResponse.json({
      success: true,
      data: { _id: id, status, emailStatus },
    });
  } catch (error: any) {
    console.error('Sponsor approval update error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to save the decision',
        error: error.message,
      },
      { status: 500 }
    );
  }
}
