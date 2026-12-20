"use server";

import { headers } from "next/headers";
import { db } from "@/lib/db";
import { consumeLoginAttempt, trustedLoginIp } from "@/lib/login-rate-limit";
import { reportCardBuckets } from "@/lib/report-card/rate-limit";
import { getOrFetchProfile } from "@/lib/report-card/profile";
import { analyzeProfile, parseHandle, ProfileError, type Analysis } from "@/lib/report-card/analyze";

export type ReportCardState = { error?: string; analysis?: Analysis; email?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const WAITLIST_NOTE = "You're on the waitlist, and we'll email your waitlist link.";

/**
 * Email + Instagram handle in → report card data + honest read out.
 * The email is the price of admission: it joins the waitlist, and it also keeps
 * strangers from running up the scrape bill. No email is sent from here — the
 * waitlist link is emailed manually for now, from the admin CSV export.
 */
export async function generateReportCard(_prev: ReportCardState, formData: FormData): Promise<ReportCardState> {
  // Honeypot: real users never see or fill this field.
  if (String(formData.get("website") ?? "")) return { error: "Something went wrong. Please try again." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const handle = parseHandle(String(formData.get("handle") ?? ""));
  if (!EMAIL_RE.test(email) || email.length > 320) return { error: "Enter a valid email address." };
  if (!handle) return { error: "Enter an Instagram handle or profile link, like @yourname." };
  // Who shared the link that brought this person here (validated; ignored if junk or self).
  const refParsed = parseHandle(String(formData.get("ref") ?? ""));
  const referredBy = refParsed && refParsed !== handle ? refParsed : null;

  try {
    const ip = trustedLoginIp(await headers(), { vercel: process.env.VERCEL, trustedHeader: process.env.LOGIN_TRUSTED_IP_HEADER });
    const limit = await consumeLoginAttempt(db, reportCardBuckets(email, ip, process.env.SESSION_SECRET ?? ""));
    if (!limit.allowed) {
      const minutes = Math.ceil(limit.retryAfterSeconds / 60);
      return { error: `That's a lot of lookups. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` };
    }
  } catch {
    // Fail closed: an unavailable limiter must not open an unmetered scrape endpoint.
    console.error("Report card rate limiting unavailable.");
    return { error: "This is temporarily unavailable. Please try again shortly." };
  }

  // Capture the signup first: it counts even if the scrape then fails.
  const entry = await db.waitlistEntry.upsert({
    where: { email },
    create: { email, instagramHandle: handle, source: "report-card", referredBy },
    update: { instagramHandle: handle },
  });

  try {
    const raw = await getOrFetchProfile(handle);
    if (!raw) throw new ProfileError("not-found", "We couldn't find that Instagram profile.");
    const analysis = analyzeProfile(raw, handle);
    // Enrich the waitlist row now that we know who this is. Non-fatal if it fails.
    await db.waitlistEntry
      .update({ where: { id: entry.id }, data: { instagramUserId: raw.id ?? null, followers: analysis.followers } })
      .catch(err => console.error("Waitlist enrichment failed:", err));
    return { analysis, email };
  } catch (err) {
    if (err instanceof ProfileError) return { error: `${err.message} ${WAITLIST_NOTE}`, email };
    console.error("Report card lookup failed:", err);
    return { error: `We couldn't read that profile right now. You can try again in a few minutes. ${WAITLIST_NOTE}`, email };
  }
}
