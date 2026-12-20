import { createHmac } from "node:crypto";

// Each lookup can cost a real Apify scrape, so the public report card tool is
// limited per IP and per email. Reuses the login limiter's atomic DB counters
// (consumeLoginAttempt); only the bucket keys differ, namespaced "report-card:" so
// they can never collide with login counters. Values are HMAC'd, so no raw
// email or IP is stored.
export const REPORT_CARD_EMAIL_LIMIT = 4;
export const REPORT_CARD_IP_LIMIT = 8;

export function reportCardBuckets(email: string, ip: string | null, secret: string) {
  if (!secret) throw new Error("Report card rate limiting requires the session signing secret.");
  const digest = (v: string) => createHmac("sha256", secret).update(v).digest("hex");
  return [
    { key: digest(`report-card:email:${email.trim().toLowerCase()}`), limit: REPORT_CARD_EMAIL_LIMIT },
    ...(ip ? [{ key: digest(`report-card:ip:${ip}`), limit: REPORT_CARD_IP_LIMIT }] : []),
  ];
}
