// Emails sent to a sponsor when an admin approves or rejects a listing, or
// rejects the company and refunds it, or records a post about the brand.
const DASHBOARD_URL = 'https://www.lets-code.co.in/sponsor/dashboard/';

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const layout = (
  heading: string,
  bodyHtml: string,
  buttonLabel = 'Open your sponsor dashboard',
  afterButtonHtml = ''
) => `
<div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;line-height:1.5;color:#333333;background-color:#ffffff;">
  <div style="background-color:#0891b2;padding:20px;text-align:center;">
    <p style="color:#ffffff;font-size:20px;font-weight:bold;margin:0;">Let's Code</p>
  </div>
  <div style="padding:24px 20px;">
    <p style="font-size:18px;font-weight:600;color:#1f2937;margin:0 0 16px;">${heading}</p>
    ${bodyHtml}
    <p style="margin:24px 0 0;">
      <a href="${DASHBOARD_URL}" style="display:inline-block;background-color:#0891b2;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:600;">${buttonLabel}</a>
    </p>
    ${afterButtonHtml}
    <p style="margin:16px 0 0;font-size:13px;color:#6b7280;">${DASHBOARD_URL}</p>
  </div>
</div>`;

export function sponsorApprovedEmail(opts: {
  spotName: string;
  month: string;
  bidding: boolean;
}) {
  const spot = escapeHtml(opts.spotName);
  const month = escapeHtml(opts.month);
  const subject = `Your listing on the ${opts.spotName} page for ${opts.month} is approved`;
  const when = opts.bidding
    ? `It appears on the page once ${month} is running, if your bid wins the spot.`
    : `It appears on the page once ${month} is running.`;
  return {
    subject,
    htmlBody: layout(
      `Your listing on the ${spot} page for ${month} is approved.`,
      `<p style="margin:0;">${when}</p>`
    ),
  };
}

export function sponsorRejectedEmail(opts: {
  spotName: string;
  reason: string;
}) {
  const spot = escapeHtml(opts.spotName);
  const reason = escapeHtml(opts.reason).replace(/\r?\n/g, '<br />');
  return {
    subject: `Your listing for the ${opts.spotName} page was not approved`,
    htmlBody: layout(
      `Your listing for the ${spot} page was not approved.`,
      `<p style="margin:0 0 6px;font-weight:600;">Reason</p>
       <p style="margin:0 0 16px;padding:12px;background-color:#f3f4f6;border-radius:6px;">${reason}</p>
       <p style="margin:0 0 12px;">You can correct your details on your dashboard and book again.</p>
       <p style="margin:0;">The amount you paid still counts on the leaderboard.</p>`
    ),
  };
}

export function sponsorRefundedEmail(opts: { reason: string }) {
  const reason = escapeHtml(opts.reason).replace(/\r?\n/g, '<br />');
  return {
    subject: "Your Let's Code sponsorship was not accepted, and your refund",
    htmlBody: layout(
      'Your sponsorship was not accepted.',
      `<p style="margin:0 0 16px;">We could not accept your sponsorship on Let's Code because it does not meet our sponsor rules.</p>
       <p style="margin:0 0 6px;font-weight:600;">Reason</p>
       <p style="margin:0 0 16px;padding:12px;background-color:#f3f4f6;border-radius:6px;">${reason}</p>
       <p style="margin:0;">Your payment will be returned in full to the payment method you used.</p>`,
      'View your refund',
      `<p style="margin:12px 0 0;">Sign in with the same account you used to sponsor. Opening this page starts your refund and shows its status.</p>
       <p style="margin:12px 0 0;">Refunds usually arrive within 3 to 15 business days.</p>`
    ),
  };
}

const postLink = (url: string) => {
  const safe = escapeHtml(url);
  return `<a href="${safe}" style="color:#0891b2;word-break:break-all;">${safe}</a>`;
};

export function sponsorPostLiveEmail(opts: {
  channelName: string;
  url: string;
  liveCount: number;
  total: number;
}) {
  const channel = escapeHtml(opts.channelName);
  return {
    subject: `Your post on ${opts.channelName} is live`,
    htmlBody: layout(
      `Your post on ${channel} is live.`,
      `<p style="margin:0 0 16px;">${postLink(opts.url)}</p>
       <p style="margin:0;">${opts.liveCount} of your ${opts.total} posts are now live.</p>`
    ),
  };
}

export function sponsorAllPostsLiveEmail(opts: {
  companyName: string;
  posts: { channelName: string; url: string }[];
}) {
  const rows = opts.posts
    .map(
      (p) =>
        `<p style="margin:0 0 12px;"><span style="font-weight:600;">${escapeHtml(p.channelName)}</span><br />${postLink(p.url)}</p>`
    )
    .join('');
  return {
    subject: `All five posts about ${opts.companyName} are live`,
    htmlBody: layout(
      `All five posts about ${escapeHtml(opts.companyName)} are live.`,
      rows
    ),
  };
}
