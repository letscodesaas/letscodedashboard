/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { DB } from '@/utils/db';
import { Sponsor } from '@/models/Sponsor.Model';
import { isAllowed } from '@/lib/isAllowed';
import { sendEmail } from '@/utils/sendEmail';
import { MAX_BLOCK_NOTE_LENGTH } from '@/lib/sponsorSpots';
import { sponsorRefundedEmail } from '@/template/sponsor';

DB();

type EmailStatus = 'sent' | 'no_address' | 'failed';

// POST /api/sponsor-approvals/refund/:sponsorId
// Body: { reason, token }
//
// "Reject and refund": sets ONLY `blocked` and `blockNote` on one sponsor.
// The public site does everything else (hides the company, frees its spots,
// refunds through Dodo); this route never calls it. The company is then
// emailed once. Admins only, because it returns real money.
export async function POST(
  req: NextRequest,
  { params }: { params: { sponsorId: string } }
) {
  const { sponsorId } = params;
  if (!mongoose.isValidObjectId(sponsorId)) {
    return NextResponse.json(
      { success: false, message: 'Invalid sponsor ID' },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => ({}));

  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!reason) {
    return NextResponse.json(
      { success: false, message: 'A reason is required to reject and refund' },
      { status: 400 }
    );
  }
  if (reason.length > MAX_BLOCK_NOTE_LENGTH) {
    return NextResponse.json(
      {
        success: false,
        message: `The reason must be ${MAX_BLOCK_NOTE_LENGTH} characters or fewer`,
      },
      { status: 400 }
    );
  }

  try {
    await isAllowed(body.token, 'admin');
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 403 }
    );
  }

  try {
    await mongoose.connection.asPromise();
    const _id = new mongoose.Types.ObjectId(sponsorId);

    // Native driver, so nothing but these two fields is written. It matches
    // only a sponsor that is not blocked yet, so it succeeds at most once per
    // block, and so does the email below.
    const sponsor: any = await Sponsor.collection.findOneAndUpdate(
      { _id, blocked: { $ne: true } },
      { $set: { blocked: true, blockNote: reason } },
      { returnDocument: 'after', projection: { email: 1 } }
    );

    if (!sponsor) {
      const exists = await Sponsor.exists({ _id });
      return NextResponse.json(
        {
          success: false,
          message: exists
            ? 'This company is already rejected and refunded'
            : 'Sponsor not found',
        },
        { status: exists ? 409 : 404 }
      );
    }

    // Sent only after the update succeeded. It is not retried.
    let emailStatus: EmailStatus = 'no_address';
    try {
      const email =
        typeof sponsor.email === 'string' ? sponsor.email.trim() : '';
      if (email) {
        await sendEmail({
          destinationMail: email,
          ...sponsorRefundedEmail({ reason }),
        });
        emailStatus = 'sent';
      }
    } catch (error) {
      console.error('Sponsor refund email failed:', error);
      emailStatus = 'failed';
    }

    return NextResponse.json({
      success: true,
      data: { sponsorId, emailStatus },
    });
  } catch (error: any) {
    console.error('Sponsor reject and refund error:', error);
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
