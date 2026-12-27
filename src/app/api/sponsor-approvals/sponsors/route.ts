/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { DB } from '@/utils/db';
import { Sponsor, SponsorLogo } from '@/models/Sponsor.Model';
import { isAllowed } from '@/lib/isAllowed';

export const revalidate = 0;

DB();

const MAX_ROWS = 300;

// GET /api/sponsor-approvals/sponsors
// Sponsors that have paid but have no page spot at all (leaderboard only).
// They never show up in the approvals list, which is built from placements.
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
    const sponsors = await Sponsor.aggregate([
      { $match: { totalPaid: { $gt: 0 } } },
      {
        $lookup: {
          from: 'sponsorplacements',
          localField: '_id',
          foreignField: 'sponsorId',
          pipeline: [{ $limit: 1 }, { $project: { _id: 1 } }],
          as: 'placements',
        },
      },
      { $match: { placements: { $size: 0 } } },
      { $sort: { blocked: 1, totalPaid: -1 } },
      { $limit: MAX_ROWS },
      {
        $project: {
          email: 1,
          name: 1,
          totalPaid: 1,
          brief: 1,
          blocked: 1,
          blockNote: 1,
        },
      },
    ]);

    const ids = sponsors.map((s: any) => String(s._id));
    const logos = await SponsorLogo.find({ sponsorId: { $in: ids } })
      .select('sponsorId')
      .lean();
    const withLogo = new Set(logos.map((l: any) => String(l.sponsorId)));

    const items = sponsors.map((s: any) => ({
      _id: String(s._id),
      email: s.email ?? '',
      name: s.name ?? '',
      totalPaid: s.totalPaid ?? 0,
      brief: s.brief ?? '',
      blocked: s.blocked === true,
      blockNote: s.blockNote ?? '',
      hasLogo: withLogo.has(String(s._id)),
    }));

    return NextResponse.json({
      success: true,
      data: { items, truncated: sponsors.length === MAX_ROWS },
    });
  } catch (error: any) {
    console.error('Leaderboard-only sponsors list error:', error);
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
