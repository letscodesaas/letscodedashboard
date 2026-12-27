/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { DB } from '@/utils/db';
import { Sponsor } from '@/models/Sponsor.Model';
import { isAllowed } from '@/lib/isAllowed';
import { toSponsorPostsItem } from '@/lib/sponsorPosts';

export const revalidate = 0;

DB();

const MAX_ROWS = 500;

// GET /api/sponsor-posts
// Sponsors that have paid and are not blocked, earliest first payment first
// (which is also earliest due date first).
export const GET = async (req: Request) => {
  const token = (req.headers.get('authorization') || '').replace(
    /^Bearer\s+/i,
    ''
  );
  try {
    await isAllowed(token, 'admin', 6);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 403 }
    );
  }

  try {
    const sponsors = await Sponsor.find({
      totalPaid: { $gt: 0 },
      blocked: { $ne: true },
    })
      .select('name email brief firstPaidAt promoStatus posts')
      .sort({ firstPaidAt: 1 })
      .limit(MAX_ROWS)
      .lean();

    return NextResponse.json({
      success: true,
      data: {
        items: sponsors.map(toSponsorPostsItem),
        truncated: sponsors.length === MAX_ROWS,
      },
    });
  } catch (error: any) {
    console.error('Sponsor posts list error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to fetch sponsors',
        error: error.message,
      },
      { status: 500 }
    );
  }
};
