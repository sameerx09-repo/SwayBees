import { scrapeProfileDetails, type ApifyProfileDetails } from "@/lib/apify";
import { db } from "@/lib/db";
import { DEMO_HANDLE, demoProfile } from "./fixture";
import { analyzeProfile } from "./analyze";
import { fetchCardImage } from "./images";

/** A snapshot younger than this is reused instead of paying for a new scrape. */
export const SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000;

/** Reads a cached snapshot (any age) — used by the share-image route, which must never trigger a scrape. */
export async function getCachedProfile(handle: string): Promise<ApifyProfileDetails | null> {
  if (process.env.NODE_ENV !== "production" && handle === DEMO_HANDLE) return demoProfile;
  const row = await db.profileSnapshot.findUnique({ where: { handle } });
  return row ? (row.data as ApifyProfileDetails) : null;
}

/** Fresh-enough snapshot, else scrape + store. */
export async function getOrFetchProfile(handle: string): Promise<ApifyProfileDetails | null> {
  if (process.env.NODE_ENV !== "production" && handle === DEMO_HANDLE) return demoProfile;

  const cached = await db.profileSnapshot.findUnique({ where: { handle } });
  if (cached && Date.now() - cached.fetchedAt.getTime() < SNAPSHOT_TTL_MS) {
    return cached.data as ApifyProfileDetails;
  }

  const fresh = await scrapeProfileDetails(handle);
  if (fresh) await attachCardImages(fresh, handle);
  // Don't cache "not found"/error payloads — a typo shouldn't poison the handle for 24h.
  if (fresh && !fresh.error && fresh.followersCount != null) {
    await db.profileSnapshot.upsert({
      where: { handle },
      create: { handle, data: fresh as object },
      update: { data: fresh as object, fetchedAt: new Date() },
    });
  }
  return fresh;
}


/**
 * Copies the avatar and the best post's image into `raw.cardImages` while their
 * (short-lived) CDN links are still valid. Uses the analysis to know which post
 * is "best", so the card's best-moment image always matches its stats. Any
 * failure just leaves the images off; it never blocks the lookup.
 */
export async function attachCardImages(raw: ApifyProfileDetails, handle: string): Promise<void> {
  try {
    const { imageSources } = analyzeProfile(raw, handle);
    const [avatar, best] = await Promise.all([
      fetchCardImage(imageSources.avatar, 256, 80),
      fetchCardImage(imageSources.best, 560, 75),
    ]);
    raw.cardImages = { ...(avatar ? { avatar } : {}), ...(best ? { best } : {}) };
  } catch {
    // Unanalyzable profile (private, too few posts…) — nothing to attach.
  }
}
