/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { DB } from '@/utils/db';
import { Feedback } from '@/models/Feedback.Model';
import { isAllowed } from '@/lib/isAllowed';

export const revalidate = 0;

DB();

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const GET = async (req: Request) => {
  try {
    const token = (req.headers.get('authorization') || '').replace(
      /^Bearer\s+/i,
      ''
    );
    try {
      await isAllowed(token, 'admin', 5);
    } catch (error: any) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 403 }
      );
    }

    const url = new URL(req.url);
    const page = Math.max(parseInt(url.searchParams.get('page') || '1', 10), 1);
    const limit = Math.min(
      Math.max(parseInt(url.searchParams.get('limit') || '20', 10), 1),
      100
    );
    const status = url.searchParams.get('status');
    const category = url.searchParams.get('category');
    const rating = parseInt(url.searchParams.get('rating') || '', 10);
    const search = url.searchParams.get('search')?.trim();

    const filter: any = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (!Number.isNaN(rating)) filter.rating = rating;
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { message: regex }];
    }

    const [items, total, totalAll, newCount, ratingAgg, categoryAgg] =
      await Promise.all([
        Feedback.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Feedback.countDocuments(filter),
        Feedback.countDocuments(),
        Feedback.countDocuments({ status: 'new' }),
        Feedback.aggregate([
          { $match: { rating: { $type: 'number' } } },
          { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } },
        ]),
        Feedback.aggregate([
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
      ]);

    return NextResponse.json({
      success: true,
      data: {
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(Math.ceil(total / limit), 1),
        },
        summary: {
          total: totalAll,
          new: newCount,
          averageRating: ratingAgg[0]?.avg ?? null,
          ratedCount: ratingAgg[0]?.n ?? 0,
          categories: categoryAgg
            .filter((c: any) => c._id)
            .map((c: any) => ({ name: c._id, count: c.count })),
        },
      },
    });
  } catch (error: any) {
    console.error('Feedback list error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to fetch feedback',
        error: error.message,
      },
      { status: 500 }
    );
  }
};
