// Public base URL used in share links, the card watermark and link previews.
// Set NEXT_PUBLIC_SITE_URL when a custom domain replaces *.vercel.app.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://swaybees.vercel.app").replace(/\/$/, "");
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");
