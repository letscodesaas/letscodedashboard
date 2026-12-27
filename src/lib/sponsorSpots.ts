// Sponsor page spots sold on the public site. Keys must match the `spot`
// field on `sponsorplacements`.
export const SPONSOR_SPOTS: Record<string, string> = {
  jobs: 'Jobs',
  pyqs: 'Company PYQs',
  roadmaps: 'Roadmaps and guides',
  'ai-tools': 'AI tools',
  blogs: 'Blogs',
  'interview-questions': 'Interview questions',
  'dsa-sheets': 'DSA sheets',
  startups: 'Startups list',
  'interview-experiences': 'Interview experiences',
  'mock-test': 'Mock test',
  prepare: 'Company prep guides',
  resume: 'Resume',
  'top-hiring': 'Top hiring companies',
  'btech-kit': 'BTech engineering kit',
  'final-year-projects': 'Final year projects',
};

// Sold by bidding; every other spot is fixed price.
const BIDDING_SPOTS = new Set(['jobs', 'pyqs', 'roadmaps']);

export const REVIEW_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const spotName = (spot: string) => SPONSOR_SPOTS[spot] ?? spot;

export const isBiddingSpot = (spot: string) => BIDDING_SPOTS.has(spot);

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// "2027-01" -> "January 2027". Returns the input unchanged if it is not YYYY-MM.
export function formatSponsorMonth(month: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month ?? '');
  const name = match ? MONTH_NAMES[Number(match[2]) - 1] : undefined;
  return match && name ? `${name} ${match[1]}` : month;
}

// US cents -> "$1,234.50" (whole dollars drop the cents).
export function formatUsdCents(cents: number): string {
  const dollars = (Number(cents) || 0) / 100;
  return dollars.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2,
  });
}

export type BidState = 'bidding' | 'won' | 'lost';

// Only meaningful for bidding spots.
export function bidState(state?: string, won?: boolean): BidState {
  if (state === 'lost') return 'lost';
  return won ? 'won' : 'bidding';
}

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

// Milliseconds between two instants that fall on Monday to Friday in Indian
// time. Public holidays are not excluded.
export function businessMsBetween(start: Date, end: Date): number {
  let total = 0;
  let cursor = start.getTime();
  const stop = end.getTime();
  while (cursor < stop) {
    const ist = cursor + IST_OFFSET_MS;
    const nextMidnight =
      (Math.floor(ist / DAY_MS) + 1) * DAY_MS - IST_OFFSET_MS;
    const segmentEnd = Math.min(nextMidnight, stop);
    const weekday = new Date(ist).getUTCDay();
    if (weekday !== 0 && weekday !== 6) total += segmentEnd - cursor;
    cursor = segmentEnd;
  }
  return total;
}

// The public site promises a decision within 2 business days.
export const REVIEW_DEADLINE_MS = 2 * DAY_MS;

// `sponsors.blockNote` is capped at this length by the public site.
export const MAX_BLOCK_NOTE_LENGTH = 600;
