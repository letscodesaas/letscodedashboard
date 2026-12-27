// "Posts about the brand": every sponsor is promised one post on each of these
// five channels. Keys must match `posts[].channel` on the `sponsors` records,
// which the public site reads to show the sponsor its checklist.
export const POST_CHANNELS = [
  { key: 'whatsapp', label: 'WhatsApp channel' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'linkedin', label: 'LinkedIn page' },
  { key: 'youtube', label: 'YouTube channel' },
  { key: 'substack', label: 'Substack' },
] as const;

export type PostChannel = (typeof POST_CHANNELS)[number]['key'];

export const POST_CHANNEL_KEYS: string[] = POST_CHANNELS.map((c) => c.key);

export const isPostChannel = (value: unknown): value is PostChannel =>
  typeof value === 'string' && POST_CHANNEL_KEYS.includes(value);

export const postChannelLabel = (key: string) =>
  POST_CHANNELS.find((c) => c.key === key)?.label ?? key;

export const MAX_POST_URL_LENGTH = 500;

// Returns an error message, or null when the link can be saved.
export function postUrlError(url: string): string | null {
  if (!url) return 'Paste the link to the live post';
  if (!url.startsWith('https://')) return 'The link must start with https://';
  if (url.length > MAX_POST_URL_LENGTH) {
    return `The link must be ${MAX_POST_URL_LENGTH} characters or fewer`;
  }
  if (/\s/.test(url)) return 'The link must not contain spaces';
  try {
    new URL(url);
  } catch {
    return 'This is not a valid link';
  }
  return null;
}

export interface SponsorPost {
  channel: string;
  url: string;
  postedAt: string | null;
}

// One entry per known channel, in the fixed channel order.
export function livePosts(posts: unknown): SponsorPost[] {
  const list = Array.isArray(posts) ? posts : [];
  const result: SponsorPost[] = [];
  for (const { key } of POST_CHANNELS) {
    const found = list.find((p) => p && p.channel === key);
    if (found) {
      result.push({
        channel: key,
        url: typeof found.url === 'string' ? found.url : '',
        postedAt: found.postedAt
          ? new Date(found.postedAt).toISOString()
          : null,
      });
    }
  }
  return result;
}

// What the page needs from one `sponsors` record.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toSponsorPostsItem(s: any) {
  return {
    _id: String(s._id),
    name: (s.name ?? '') as string,
    email: (s.email ?? '') as string,
    brief: (s.brief ?? '') as string,
    firstPaidAt: s.firstPaidAt ? new Date(s.firstPaidAt).toISOString() : null,
    promoStatus: (s.promoStatus ?? 'pending') as string,
    posts: livePosts(s.posts),
  };
}

export type SponsorPostsItem = ReturnType<typeof toSponsorPostsItem>;

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

// The posts are promised within this many business days of the first payment.
export const POSTS_DUE_BUSINESS_DAYS = 7;

// The same time of day, `days` business days later. Business days are Monday
// to Friday in Indian time; public holidays are not excluded.
export function addBusinessDays(start: Date, days: number): Date {
  let cursor = start.getTime();
  let left = days;
  while (left > 0) {
    cursor += DAY_MS;
    const weekday = new Date(cursor + IST_OFFSET_MS).getUTCDay();
    if (weekday !== 0 && weekday !== 6) left -= 1;
  }
  return new Date(cursor);
}
