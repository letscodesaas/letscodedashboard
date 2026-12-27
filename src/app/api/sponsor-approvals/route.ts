/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { DB } from '@/utils/db';
import { Sponsor, SponsorLogo, SponsorPlacement } from '@/models/Sponsor.Model';
import { isAllowed } from '@/lib/isAllowed';
import { REVIEW_STATUSES, type ReviewStatus } from '@/lib/sponsorSpots';

export const revalidate = 0;

DB();

const MAX_ROWS = 300;

// GET /api/sponsor-approvals?status=pending|approved|rejected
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

  const status = new URL(req.url).searchParams.get('status') || 'pending';
  if (!REVIEW_STATUSES.includes(status as ReviewStatus)) {
    return NextResponse.json(
      { success: false, message: 'Unknown status' },
      { status: 400 }
    );
  }

  try {
    // Pending: oldest first, so the longest wait is on top.
    const sort: Record<string, 1 | -1> =
      status === 'pending' ? { createdAt: 1 } : { reviewedAt: -1 };

    const [placements, countAgg] = await Promise.all([
      SponsorPlacement.find({ status }).sort(sort).limit(MAX_ROWS).lean(),
      SponsorPlacement.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const sponsorIds = Array.from(
      new Set(placements.map((p: any) => String(p.sponsorId)))
    );
    const [sponsors, logos] = await Promise.all([
      Sponsor.find({ _id: { $in: sponsorIds } })
        .select('email name totalPaid brief blocked blockNote')
        .lean(),
      // Only which sponsors have a logo; the image itself is served by
      // /api/sponsor-approvals/logo/[sponsorId].
      SponsorLogo.find({ sponsorId: { $in: sponsorIds } })
        .select('sponsorId')
        .lean(),
    ]);
    const sponsorById = new Map(sponsors.map((s: any) => [String(s._id), s]));
    const withLogo = new Set(logos.map((l: any) => String(l.sponsorId)));

    const counts: Record<string, number> = {
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    countAgg.forEach((c: any) => {
      if (c._id in counts) counts[c._id] = c.count;
    });

    const items = placements.map((p: any) => {
      const sponsor: any = sponsorById.get(String(p.sponsorId));
      return {
        _id: String(p._id),
        sponsorId: String(p.sponsorId),
        spot: p.spot,
        month: p.month,
        amount: p.amount,
        bidAt: p.bidAt,
        status: p.status,
        reviewedAt: p.reviewedAt ?? null,
        reviewNote: p.reviewNote ?? '',
        state: p.state,
        won: Boolean(p.won),
        movedFrom: p.movedFrom ?? '',
        name: p.name ?? '',
        tagline: p.tagline ?? '',
        website: p.website ?? '',
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        hasLogo: withLogo.has(String(p.sponsorId)),
        sponsor: sponsor
          ? {
              email: sponsor.email ?? '',
              name: sponsor.name ?? '',
              totalPaid: sponsor.totalPaid ?? 0,
              brief: sponsor.brief ?? '',
              blocked: sponsor.blocked === true,
              blockNote: sponsor.blockNote ?? '',
            }
          : null,
      };
    });

    return NextResponse.json({
      success: true,
      data: { items, counts, truncated: placements.length === MAX_ROWS },
    });
  } catch (error: any) {
    console.error('Sponsor approvals list error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to fetch sponsor listings',
        error: error.message,
      },
      { status: 500 }
    );
  }
};
