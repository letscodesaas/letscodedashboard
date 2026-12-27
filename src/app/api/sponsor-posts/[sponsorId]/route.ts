/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { DB } from '@/utils/db';
import { Sponsor } from '@/models/Sponsor.Model';
import { isAllowed } from '@/lib/isAllowed';
import { sendEmail } from '@/utils/sendEmail';
import {
  isPostChannel,
  livePosts,
  POST_CHANNEL_KEYS,
  POST_CHANNELS,
  postChannelLabel,
  postUrlError,
  toSponsorPostsItem,
} from '@/lib/sponsorPosts';
import {
  sponsorAllPostsLiveEmail,
  sponsorPostLiveEmail,
} from '@/template/sponsor';

DB();

type EmailStatus = 'sent' | 'no_address' | 'failed' | 'not_needed';

// Only sponsors that have paid and are not blocked can have posts recorded.
const eligible = (_id: mongoose.Types.ObjectId) => ({
  _id,
  totalPaid: { $gt: 0 },
  blocked: { $ne: true },
});

const currentPosts = { $cond: [{ $isArray: '$posts' }, '$posts', []] };

// "posted" when every one of the five channels has an entry.
const setPromoStatus = {
  $set: {
    promoStatus: {
      $cond: [
        {
          $setIsSubset: [
            POST_CHANNEL_KEYS,
            { $map: { input: '$posts', in: '$$this.channel' } },
          ],
        },
        'posted',
        'pending',
      ],
    },
  },
};

async function authorize(token: unknown) {
  try {
    await isAllowed(typeof token === 'string' ? token : '', 'admin', 6);
    return null;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 403 }
    );
  }
}

const notFound = () =>
  NextResponse.json(
    {
      success: false,
      message: 'Sponsor not found, or it has not paid or is blocked',
    },
    { status: 404 }
  );

const invalid = (message: string) =>
  NextResponse.json({ success: false, message }, { status: 400 });

// PUT /api/sponsor-posts/:sponsorId
// Body: { channel, url, token }
//
// Saves the link for one channel. Writes ONLY `posts` and `promoStatus`, in
// one atomic update through the native driver, so there is never a second
// entry for a channel and Mongoose cannot add `updatedAt` or anything else.
export async function PUT(
  req: NextRequest,
  { params }: { params: { sponsorId: string } }
) {
  const { sponsorId } = params;
  if (!mongoose.isValidObjectId(sponsorId))
    return invalid('Invalid sponsor ID');

  const body = await req.json().catch(() => ({}));
  const channel = body.channel;
  if (!isPostChannel(channel)) return invalid('Unknown channel');

  const url = typeof body.url === 'string' ? body.url.trim() : '';
  const urlError = postUrlError(url);
  if (urlError) return invalid(urlError);

  const denied = await authorize(body.token);
  if (denied) return denied;

  try {
    await mongoose.connection.asPromise();
    const _id = new mongoose.Types.ObjectId(sponsorId);
    const now = new Date();

    const others = {
      $filter: {
        input: currentPosts,
        cond: { $ne: ['$$this.channel', channel] },
      },
    };
    // The existing entry's date, so editing a link keeps when it went live.
    const existingPostedAt = {
      $arrayElemAt: [
        {
          $map: {
            input: {
              $filter: {
                input: currentPosts,
                cond: { $eq: ['$$this.channel', channel] },
              },
            },
            in: '$$this.postedAt',
          },
        },
        0,
      ],
    };

    const before: any = await Sponsor.collection.findOneAndUpdate(
      eligible(_id),
      [
        {
          $set: {
            posts: {
              $concatArrays: [
                others,
                [
                  {
                    channel: { $literal: channel },
                    url: { $literal: url },
                    postedAt: { $ifNull: [existingPostedAt, now] },
                  },
                ],
              ],
            },
          },
        },
        setPromoStatus,
      ],
      {
        returnDocument: 'before',
        projection: { name: 1, email: 1, posts: 1 },
      }
    );
    if (!before) return notFound();

    const after: any = await Sponsor.findById(_id)
      .select('name email brief firstPaidAt promoStatus posts')
      .lean();

    // The update is atomic, so exactly one request sees the channel as new.
    // Only that request emails the sponsor. The email is not retried.
    const isNew = !livePosts(before.posts).some((p) => p.channel === channel);
    let emailStatus: EmailStatus = 'not_needed';
    if (isNew) {
      emailStatus = 'no_address';
      try {
        const email =
          typeof before.email === 'string' ? before.email.trim() : '';
        if (email) {
          // Counted from the state this save produced, not from a later read.
          const live = [
            ...livePosts(before.posts).filter((p) => p.channel !== channel),
            { channel, url, postedAt: null },
          ];
          const mail =
            live.length === POST_CHANNELS.length
              ? sponsorAllPostsLiveEmail({
                  companyName: before.name || 'your company',
                  posts: POST_CHANNELS.map(({ key, label }) => ({
                    channelName: label,
                    url: live.find((p) => p.channel === key)?.url ?? '',
                  })),
                })
              : sponsorPostLiveEmail({
                  channelName: postChannelLabel(channel),
                  url,
                  liveCount: live.length,
                  total: POST_CHANNELS.length,
                });
          await sendEmail({ destinationMail: email, ...mail });
          emailStatus = 'sent';
        }
      } catch (error) {
        console.error('Sponsor post email failed:', error);
        emailStatus = 'failed';
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        sponsor: after ? toSponsorPostsItem(after) : null,
        isNew,
        emailStatus,
      },
    });
  } catch (error: any) {
    console.error('Sponsor post save error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to save the post',
        error: error.message,
      },
      { status: 500 }
    );
  }
}

// DELETE /api/sponsor-posts/:sponsorId
// Body: { channel, token }
//
// Removes one channel's entry. Writes ONLY `posts` and `promoStatus`. No
// email is sent.
export async function DELETE(
  req: NextRequest,
  { params }: { params: { sponsorId: string } }
) {
  const { sponsorId } = params;
  if (!mongoose.isValidObjectId(sponsorId))
    return invalid('Invalid sponsor ID');

  const body = await req.json().catch(() => ({}));
  const channel = body.channel;
  if (!isPostChannel(channel)) return invalid('Unknown channel');

  const denied = await authorize(body.token);
  if (denied) return denied;

  try {
    await mongoose.connection.asPromise();
    const _id = new mongoose.Types.ObjectId(sponsorId);

    const result = await Sponsor.collection.updateOne(eligible(_id), [
      {
        $set: {
          posts: {
            $filter: {
              input: currentPosts,
              cond: { $ne: ['$$this.channel', channel] },
            },
          },
        },
      },
      setPromoStatus,
    ]);
    if (result.matchedCount === 0) return notFound();

    const after: any = await Sponsor.findById(_id)
      .select('name email brief firstPaidAt promoStatus posts')
      .lean();

    return NextResponse.json({
      success: true,
      data: { sponsor: after ? toSponsorPostsItem(after) : null },
    });
  } catch (error: any) {
    console.error('Sponsor post remove error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to remove the post',
        error: error.message,
      },
      { status: 500 }
    );
  }
}
