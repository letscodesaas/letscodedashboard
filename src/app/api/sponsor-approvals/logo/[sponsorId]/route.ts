/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { DB } from '@/utils/db';
import { SponsorLogo } from '@/models/Sponsor.Model';
import { isAllowed } from '@/lib/isAllowed';

export const revalidate = 0;

DB();

// GET /api/sponsor-approvals/logo/:sponsorId
// Admins and members with the sponsor-approvals policy. The page fetches this with the Authorization header and shows
// the result as a blob, so the token never appears in an image URL.
export async function GET(
  req: NextRequest,
  { params }: { params: { sponsorId: string } }
) {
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

  const { sponsorId } = params;
  if (!mongoose.isValidObjectId(sponsorId)) {
    return NextResponse.json(
      { success: false, message: 'Invalid sponsor ID' },
      { status: 400 }
    );
  }

  try {
    const logo: any = await SponsorLogo.findOne({ sponsorId }).lean();
    const mime = typeof logo?.mime === 'string' ? logo.mime : '';
    if (!logo?.data || !/^image\/[a-z0-9.+-]+$/i.test(mime)) {
      return NextResponse.json(
        { success: false, message: 'Logo not found' },
        { status: 404 }
      );
    }

    // `data` is a BSON Binary when read with lean().
    const bytes: Buffer = Buffer.isBuffer(logo.data)
      ? logo.data
      : Buffer.from(logo.data.buffer ?? logo.data);

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Content-Length': String(bytes.length),
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error: any) {
    console.error('Sponsor logo error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load logo' },
      { status: 500 }
    );
  }
}
