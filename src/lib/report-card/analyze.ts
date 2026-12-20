// Turns one scraped Instagram profile into the two outputs of the report card
// tool: (1) a flattering-but-true "card" and (2) a private, honest read.
//
// Everything here is a pure function of the scrape — no I/O, no LLM — so it is
// deterministic, free to run, and every sentence is backed by a number we can
// point at. The card never states something false: it only chooses WHICH true
// stats to lead with. The honest read is where the unflattering ones go.
//
// Benchmarks are rough creator-account ranges, not an official Instagram
// figure; the UI says so. They exist to give the numbers a frame of reference,
// not to be precise to a decimal.

import type { ApifyProfileDetails, ApifyProfilePost } from "@/lib/apify";

export type Tier = "nano" | "micro" | "mid" | "macro" | "mega";
export type Verdict = "above" | "in-line" | "below";
export type FormatKey = "reel" | "photo" | "carousel";

export type Highlight = { value: string; label: string; note?: string };

export type Analysis = {
  handle: string;
  fullName: string;
  verified: boolean;
  followers: number;
  following: number;
  postsCount: number;
  sampleSize: number;
  tier: Tier;
  benchmark: { low: number; high: number };
  /** Mean / median per-post engagement rate, % of followers. null when like counts are hidden. */
  engagementRate: number | null;
  medianEngagementRate: number | null;
  verdict: Verdict | null;
  likesHidden: boolean;
  avgLikes: number | null;
  avgComments: number;
  commentsPer100Likes: number | null;
  best: {
    url: string | null;
    likes: number;
    comments: number;
    er: number;
    caption: string;
    format: FormatKey;
    vsMedian: number | null;
  };
  formats: Partial<Record<FormatKey, { count: number; medianEr: number }>>;
  bestFormat: FormatKey | null;
  medianViewsToFollowers: number | null;
  postsPerWeek: number | null;
  daysSinceLastPost: number | null;
  archetype: { title: string; blurb: string };
  highlights: Highlight[];
  /** Embedded JPEG data-URLs for the card (null when we couldn't copy them). */
  images: { avatar: string | null; best: string | null };
  /** Original Instagram CDN URLs — used once at scrape time to make `images`. */
  imageSources: { avatar: string | null; best: string | null };
  honest: {
    headline: string;
    working: string[];
    holdingBack: string[];
    brandView: string[];
    next: string[];
  };
};

export class ProfileError extends Error {
  constructor(public code: "not-found" | "private" | "too-few-posts", message: string) {
    super(message);
  }
}

// ---- small helpers --------------------------------------------------

const FORMAT_LABEL: Record<FormatKey, string> = { reel: "Reels", photo: "photos", carousel: "carousels" };

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}
function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** 1234 → "1.2K", 1_250_000 → "1.3M". Locale pinned so server and client render identically. */
export function compact(n: number): string {
  if (n >= 1_000_000) return `${round1(n / 1_000_000).toLocaleString("en-US")}M`;
  if (n >= 10_000) return `${Math.round(n / 1000).toLocaleString("en-US")}K`;
  if (n >= 1_000) return `${round1(n / 1000).toLocaleString("en-US")}K`;
  return Math.round(n).toLocaleString("en-US");
}

function tierFor(followers: number): { tier: Tier; low: number; high: number } {
  if (followers < 10_000) return { tier: "nano", low: 3, high: 6 };
  if (followers < 50_000) return { tier: "micro", low: 2, high: 4 };
  if (followers < 250_000) return { tier: "mid", low: 1.5, high: 3 };
  if (followers < 1_000_000) return { tier: "macro", low: 1, high: 2 };
  return { tier: "mega", low: 0.5, high: 1.5 };
}

function formatOf(p: ApifyProfilePost): FormatKey {
  if (p.productType === "clips" || p.type === "Video") return "reel";
  if (p.type === "Sidecar") return "carousel";
  return "photo";
}

function cleanCaption(c: string | undefined): string {
  // Strip hashtags/mentions: captions are often "text #viral #fyp #love", and the
  // tags make a poor quote in the read.
  const one = (c ?? "").replace(/[#@][\p{L}\p{N}_.]+/gu, "").replace(/\s+/g, " ").trim();
  if (!one) return "";
  return one.length > 90 ? `${one.slice(0, 87).trimEnd()}…` : one;
}

// ---- main -----------------------------------------------------------

export function analyzeProfile(raw: ApifyProfileDetails, requestedHandle: string): Analysis {
  if (!raw || raw.error || (!raw.username && raw.followersCount == null)) {
    throw new ProfileError("not-found", "We couldn't find that Instagram profile.");
  }
  if (raw.private) {
    throw new ProfileError("private", "That account is private, so we can't read its posts.");
  }

  const followers = raw.followersCount ?? 0;
  const posts = (raw.latestPosts ?? []).filter(p => p.timestamp);
  if (followers <= 0 || posts.length < 3) {
    throw new ProfileError("too-few-posts", "That profile doesn't have enough recent posts to read yet (we need at least 3).");
  }

  const handle = (raw.username ?? requestedHandle).toLowerCase();
  const { tier, low, high } = tierFor(followers);

  const likesHidden = posts.every(p => (p.likesCount ?? -1) < 0);
  const withLikes = posts.filter(p => (p.likesCount ?? -1) >= 0);

  const rows = posts.map(p => {
    const likes = Math.max(p.likesCount ?? 0, 0);
    const comments = Math.max(p.commentsCount ?? 0, 0);
    const hasLikes = (p.likesCount ?? -1) >= 0;
    return {
      post: p,
      format: formatOf(p),
      likes,
      comments,
      er: hasLikes ? ((likes + comments) / followers) * 100 : null,
      views: p.videoPlayCount ?? p.videoViewCount ?? null,
    };
  });
  const erRows = rows.filter(r => r.er !== null) as Array<(typeof rows)[number] & { er: number }>;

  const ers = erRows.map(r => r.er);
  const engagementRate = ers.length ? mean(ers) : null;
  const medianEr = ers.length ? median(ers) : null;
  const verdict: Verdict | null =
    medianEr === null ? null : medianEr >= high ? "above" : medianEr >= low ? "in-line" : "below";

  const avgLikes = withLikes.length ? mean(withLikes.map(p => p.likesCount as number)) : null;
  const avgComments = mean(rows.map(r => r.comments));
  const totalLikes = withLikes.reduce((a, p) => a + (p.likesCount as number), 0);
  const totalCommentsOnLiked = withLikes.reduce((a, p) => a + Math.max(p.commentsCount ?? 0, 0), 0);
  const commentsPer100Likes = totalLikes > 0 ? (totalCommentsOnLiked / totalLikes) * 100 : null;

  // Best post = highest engagement rate (falls back to comments when likes are hidden).
  const bestRow = erRows.length
    ? erRows.reduce((a, b) => (b.er > a.er ? b : a))
    : rows.reduce((a, b) => (b.comments > a.comments ? b : a));
  const bestVsMedian =
    medianEr && bestRow.er !== null && medianEr > 0 ? bestRow.er / medianEr : null;
  const best = {
    url: bestRow.post.url ?? null,
    likes: bestRow.likes,
    comments: bestRow.comments,
    er: bestRow.er ?? 0,
    caption: cleanCaption(bestRow.post.caption),
    format: bestRow.format,
    vsMedian: bestVsMedian,
  };

  // Format comparison — only meaningful with ≥2 posts of a format.
  const formats: Analysis["formats"] = {};
  for (const key of ["reel", "photo", "carousel"] as const) {
    const group = erRows.filter(r => r.format === key);
    if (group.length >= 2) formats[key] = { count: group.length, medianEr: median(group.map(r => r.er)) };
  }
  const formatEntries = Object.entries(formats) as Array<[FormatKey, { count: number; medianEr: number }]>;
  const bestFormat =
    formatEntries.length >= 2 ? formatEntries.reduce((a, b) => (b[1].medianEr > a[1].medianEr ? b : a))[0] : null;

  const reelViews = rows.filter(r => r.format === "reel" && r.views && r.views > 0).map(r => r.views as number);
  const medianViewsToFollowers = reelViews.length >= 2 ? median(reelViews) / followers : null;

  // Cadence from non-pinned posts (pinned ones are often months old).
  const times = posts
    .filter(p => !p.isPinned)
    .map(p => new Date(p.timestamp as string).getTime())
    .filter(t => Number.isFinite(t))
    .sort((a, b) => b - a);
  let postsPerWeek: number | null = null;
  let daysSinceLastPost: number | null = null;
  if (times.length >= 3) {
    const spanDays = (times[0] - times[times.length - 1]) / 86_400_000;
    postsPerWeek = spanDays > 0 ? ((times.length - 1) / spanDays) * 7 : null;
    daysSinceLastPost = Math.max(0, Math.floor((Date.now() - times[0]) / 86_400_000));
  }

  const cv = ers.length >= 6 && medianEr ? stdev(ers) / mean(ers) : null;
  const meanOverMedian = engagementRate && medianEr ? engagementRate / medianEr : null;

  // ---- archetype: first true condition wins ---------------------------
  const archetype = pickArchetype({
    bestVsMedian,
    sampleSize: erRows.length,
    medianViewsToFollowers,
    verdict,
    bestFormat,
    commentsPer100Likes,
    cv,
    postsPerWeek,
    followers,
  });

  // ---- card highlights: true stats, strongest first -------------------
  const cands: Array<Highlight & { score: number }> = [];
  if (engagementRate !== null && verdict) {
    const mult = engagementRate / ((low + high) / 2);
    cands.push({
      value: `${round1(engagementRate)}%`,
      label: "engagement rate",
      note:
        verdict === "above"
          ? `${round1(mult)}× the usual for your size`
          : verdict === "in-line"
            ? "right where healthy accounts your size sit"
            : undefined,
      score: verdict === "above" ? 100 : verdict === "in-line" ? 60 : 5,
    });
  }
  if (best.likes > 0) {
    cands.push({
      value: compact(best.likes),
      label: "likes on your best post",
      note: bestVsMedian && bestVsMedian >= 2 ? `${round1(bestVsMedian)}× your usual` : undefined,
      score: bestVsMedian && bestVsMedian >= 2 ? 85 : 40,
    });
  }
  if (medianViewsToFollowers !== null && medianViewsToFollowers >= 0.5) {
    cands.push({
      value: `${round1(medianViewsToFollowers)}×`,
      label: "Reel views vs. your followers",
      note: medianViewsToFollowers >= 1 ? "your Reels travel beyond your own audience" : "typical Reel",
      score: medianViewsToFollowers >= 1 ? 95 : 45,
    });
  }
  if (commentsPer100Likes !== null && commentsPer100Likes >= 3) {
    cands.push({
      value: round1(commentsPer100Likes).toLocaleString("en-US"),
      label: "comments per 100 likes",
      note: "people stop to talk, not just tap",
      score: commentsPer100Likes >= 5 ? 80 : 55,
    });
  }
  if (postsPerWeek !== null && postsPerWeek >= 2) {
    cands.push({
      value: `${round1(postsPerWeek)}`,
      label: "posts a week",
      note: "consistency brands notice",
      score: postsPerWeek >= 4 ? 70 : 50,
    });
  }
  cands.push({ value: compact(followers), label: "followers", score: 30 });
  if (avgLikes !== null) cands.push({ value: compact(avgLikes), label: "average likes per post", score: 25 });
  cands.push({ value: compact(avgComments), label: "average comments per post", score: 20 });
  const highlights = cands
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ score: _score, ...h }) => h);

  const a: Analysis = {
    handle,
    fullName: displayName(raw.fullName, handle),
    verified: !!raw.verified,
    followers,
    following: raw.followsCount ?? 0,
    postsCount: raw.postsCount ?? 0,
    sampleSize: rows.length,
    tier,
    benchmark: { low, high },
    engagementRate,
    medianEngagementRate: medianEr,
    verdict,
    likesHidden,
    avgLikes,
    avgComments,
    commentsPer100Likes,
    best,
    formats,
    bestFormat,
    medianViewsToFollowers,
    postsPerWeek,
    daysSinceLastPost,
    archetype,
    highlights,
    images: { avatar: raw.cardImages?.avatar ?? null, best: raw.cardImages?.best ?? null },
    imageSources: { avatar: raw.profilePicUrl ?? null, best: bestRow.post.displayUrl ?? null },
    honest: { headline: "", working: [], holdingBack: [], brandView: [], next: [] },
  };
  a.honest = buildHonestRead(a, { cv, meanOverMedian });
  return a;
}

/**
 * Instagram display names are often decorated with Unicode "fonts" (small caps,
 * Devanagari…) that the card font can't draw — they'd show as empty boxes. Keep
 * Latin letters and emoji; if no real letters remain, use the @handle.
 */
function displayName(name: string | undefined, handle: string): string {
  const kept = (name ?? "")
    .replace(/[^\u0020-\u024F\p{Extended_Pictographic}\u200D\uFE0F]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return /[A-Za-z]{2}/.test(kept) ? kept : handle;
}

function stdev(xs: number[]): number {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map(x => (x - m) ** 2)));
}

function pickArchetype(i: {
  bestVsMedian: number | null;
  sampleSize: number;
  medianViewsToFollowers: number | null;
  verdict: Verdict | null;
  bestFormat: FormatKey | null;
  commentsPer100Likes: number | null;
  cv: number | null;
  postsPerWeek: number | null;
  followers: number;
}): { title: string; blurb: string } {
  // A profile whose typical post is below benchmark gets a neutral title only.
  // Celebratory titles ("Breakout", "Conversation Starter"…) can be technically
  // true of one stat while contradicting the private read, so they're reserved
  // for profiles whose typical post is at or above benchmark.
  const weak = i.verdict === "below";
  if (weak)
    return i.followers < 50_000
      ? { title: "The Rising Voice", blurb: "Early in the climb, with a clear path to improve." }
      : { title: "The Established Voice", blurb: "A sizeable audience, with room to make it work harder." };
  if (i.bestVsMedian !== null && i.bestVsMedian >= 3 && i.sampleSize >= 6)
    return { title: "The Breakout", blurb: "One post did the work of ten. You know how to land a moment." };
  if (i.medianViewsToFollowers !== null && i.medianViewsToFollowers >= 1.5)
    return { title: "The Reach Magnet", blurb: "Your Reels get seen by far more people than follow you." };
  if (i.verdict === "above" && i.bestFormat === "reel")
    return { title: "The Reel Machine", blurb: "Video is your home turf, and your audience shows up for it." };
  if (i.commentsPer100Likes !== null && i.commentsPer100Likes >= 4)
    return { title: "The Conversation Starter", blurb: "Your audience doesn't just like, they reply." };
  if (i.verdict === "above")
    return { title: "The Over-Performer", blurb: "You're punching well above your follower count." };
  if (i.cv !== null && i.cv < 0.35)
    return { title: "The Steady Hand", blurb: "Dependable results post after post. Brands love predictable." };
  if (i.postsPerWeek !== null && i.postsPerWeek >= 4)
    return { title: "The Daily Force", blurb: "You show up constantly. That habit compounds." };
  return i.followers < 50_000
    ? { title: "The Rising Voice", blurb: "A growing audience, and the shape of something building." }
    : { title: "The Established Voice", blurb: "A sizeable audience and a real body of work." };
}

// ---- the honest read -----------------------------------------------

function buildHonestRead(
  a: Analysis,
  x: { cv: number | null; meanOverMedian: number | null },
): Analysis["honest"] {
  const working: string[] = [];
  const holdingBack: string[] = [];
  const brandView: string[] = [];
  const next: string[] = [];

  const er = a.engagementRate;
  const med = a.medianEngagementRate;
  const pct = (n: number) => `${round1(n)}%`;
  const band = `${a.benchmark.low}–${a.benchmark.high}%`;

  // Headline
  let headline: string;
  if (a.likesHidden) {
    headline =
      "Your like counts are hidden, so neither we nor a brand can score your engagement from the outside. That makes you harder to trust than you'd think.";
  } else if (a.verdict === "above") {
    headline = `Your typical post lands at ${pct(med!)} engagement, above the ${band} that's normal at your size. The audience is real and responsive. Your job now is volume and packaging, not proving yourself.`;
  } else if (a.verdict === "in-line") {
    headline = `Your typical post lands at ${pct(med!)} engagement, inside the ${band} range for your size. That's healthy but unremarkable. Nothing is broken, and nothing yet sets you apart.`;
  } else {
    headline = `Your typical post lands at ${pct(med!)} engagement, below the ${band} that's normal at your size. Most of your followers aren't seeing or reacting to what you post, which is the number a brand will weigh most.`;
  }

  // What's working
  if (a.verdict === "above") working.push(`Engagement above the ${band} norm for ${a.tier} accounts is hard to fake, and it's usually the first thing a brand checks.`);
  if (a.bestFormat && a.formats[a.bestFormat]) {
    const f = a.formats[a.bestFormat]!;
    const others = (Object.entries(a.formats) as Array<[FormatKey, { count: number; medianEr: number }]>)
      .filter(([k]) => k !== a.bestFormat)
      .map(([, v]) => v.medianEr);
    if (others.length && f.medianEr >= Math.max(...others) * 1.25)
      working.push(`${cap(FORMAT_LABEL[a.bestFormat])} clearly outperform your other formats (${pct(f.medianEr)} vs ${pct(Math.max(...others))}). That's your audience telling you what it wants.`);
  }
  if (a.medianViewsToFollowers !== null && a.medianViewsToFollowers >= 1)
    working.push(`Your typical Reel gets ${round1(a.medianViewsToFollowers)}× your follower count in views, so Instagram is pushing you to non-followers. That's discovery working.`);
  if (a.commentsPer100Likes !== null && a.commentsPer100Likes >= 3)
    working.push(`${round1(a.commentsPer100Likes)} comments per 100 likes is a talking audience. Comments are the engagement that's hardest to fake, so they're a strong trust signal.`);
  if (a.postsPerWeek !== null && a.postsPerWeek >= 2.5)
    working.push(`About ${round1(a.postsPerWeek)} posts a week is a pace that keeps you in the feed.`);
  if (a.best.vsMedian !== null && a.best.vsMedian >= 2)
    working.push(`Your best post did ${round1(a.best.vsMedian)}× your usual. Whatever you did there is replicable, so study it.`);
  if (!working.length) working.push("Your audience is real and your numbers are stable, which is a more solid base than it sounds. The gaps below are fixable.");

  // What's holding it back
  if (a.verdict === "below")
    holdingBack.push(`${pct(med!)} against a ${band} norm means your reach or your hook is weak. Followers are scrolling past, which is a content problem more than an audience-size problem.`);
  if (x.meanOverMedian !== null && x.meanOverMedian >= 1.5)
    holdingBack.push(`Your average (${pct(er!)}) is propped up by a few big posts. Your typical post is ${pct(med!)}. Brands will assume the lower number.`);
  if (a.best.vsMedian !== null && a.best.vsMedian >= 3)
    holdingBack.push("One post is carrying the profile. That's luck until you can repeat it.");
  if (x.cv !== null && x.cv > 0.7)
    holdingBack.push("Results swing wildly from post to post. Brands pay for predictability, and an unpredictable account is a risk to them.");
  if (a.commentsPer100Likes !== null && a.commentsPer100Likes < 1)
    holdingBack.push(`Only ${round1(a.commentsPer100Likes)} comments per 100 likes. People tap but don't talk, and comment-based campaigns are where brands spend.`);
  if (a.postsPerWeek !== null && a.postsPerWeek < 1.5)
    holdingBack.push(`About ${round1(a.postsPerWeek)} posts a week is too sparse to build momentum. The algorithm rewards the accounts it hears from regularly.`);
  if (a.daysSinceLastPost !== null && a.daysSinceLastPost > 14)
    holdingBack.push(`Your last post was ${a.daysSinceLastPost} days ago. A quiet profile reads as an inactive one.`);
  if (a.bestFormat && a.formats[a.bestFormat]) {
    const worst = (Object.entries(a.formats) as Array<[FormatKey, { count: number; medianEr: number }]>)
      .filter(([k, v]) => k !== a.bestFormat && v.count >= 3)
      .sort((p, q) => p[1].medianEr - q[1].medianEr)[0];
    if (worst && worst[1].medianEr * 1.5 < a.formats[a.bestFormat]!.medianEr)
      holdingBack.push(`Your ${FORMAT_LABEL[worst[0]]} get ${pct(worst[1].medianEr)}, well behind ${FORMAT_LABEL[a.bestFormat]}. You may be spending effort where it doesn't pay.`);
  }
  if (med !== null && med < a.benchmark.low * 0.4)
    holdingBack.push("An engagement rate this far below the norm is also what inactive or purchased followers look like. Brands run audits for exactly this, so it's worth checking where your followers came from.");
  if (a.following > 0 && a.followers / a.following < 2 && a.followers > 1000)
    holdingBack.push(`You follow ${compact(a.following)} accounts against ${compact(a.followers)} followers. That ratio can read as follow-for-follow growth, even if yours wasn't.`);
  if (a.likesHidden)
    holdingBack.push("Hidden like counts hide your best evidence. Turn them on, or be ready to share screenshots of your Insights with every brand.");
  if (!holdingBack.length) holdingBack.push("Nothing alarming in the last posts we looked at. The upside is in doing more of what already works, not in fixing something broken.");

  // How a brand will read this
  brandView.push(
    med !== null
      ? `They'll look at your typical post (${pct(med)}), not your best one. Right now that reads as ${a.verdict === "above" ? "a strong, responsive audience" : a.verdict === "in-line" ? "a solid, average-quality audience" : "a weaker audience than your follower count suggests"}.`
      : "They can't see your engagement, so they'll ask for proof before paying you.",
  );
  if (a.tier === "nano" || a.tier === "micro")
    brandView.push("At your size, brands tend to weigh engagement quality heavily, so your rate matters more than your follower count.");
  else
    brandView.push("At your size, brands will also ask about audience location and age. Be ready with your Insights screenshots.");
  if (a.daysSinceLastPost !== null && a.daysSinceLastPost <= 7)
    brandView.push("You posted recently, so you read as active. That's the baseline.");

  // Next 30 days
  if (a.bestFormat) next.push(`Post more ${FORMAT_LABEL[a.bestFormat]}. They're your strongest format, so shift the mix toward them for a month and compare.`);
  if (a.best.caption) next.push(`Reverse-engineer your best post ("${a.best.caption}"). Note the hook, the topic and the length, then make three variations.`);
  if (a.commentsPer100Likes !== null && a.commentsPer100Likes < 2)
    next.push("End every caption with one specific question, not 'thoughts?'. Comments are the cheapest engagement to grow.");
  if (a.postsPerWeek !== null && a.postsPerWeek < 2.5) next.push("Commit to a fixed 3-posts-a-week rhythm for 30 days, even if two of them are small.");
  if (a.verdict === "below") next.push("Rework your first line and first 2 seconds of every post. That's the single biggest lever on a below-benchmark rate.");
  if (a.likesHidden) next.push("Un-hide like counts and add a media kit with your Insights (reach, saves, audience split).");
  next.push("Re-run this in 30 days and compare the median, not the average.");

  return { headline, working, holdingBack, brandView, next: next.slice(0, 4) };
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Accepts "@name", "name", or any instagram.com URL; returns a normalized handle or null. */
export function parseHandle(input: string): string | null {
  let s = input.trim();
  if (!s) return null;
  const url = s.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  if (url) s = url[1];
  s = s.replace(/^@/, "").replace(/\/+$/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(s)) return null;
  // Reserved path segments on instagram.com aren't profiles.
  if (["p", "reel", "reels", "explore", "stories", "accounts", "tv"].includes(s.toLowerCase())) return null;
  return s.toLowerCase();
}


/**
 * Stat tiles for the card. When the best-post image is shown, that post's own
 * likes appear in the "best moment" block, so the duplicate tile is dropped to
 * make room for it.
 */
export function cardTiles(a: Analysis): Highlight[] {
  if (!a.images.best) return a.highlights;
  return a.highlights.filter(h => h.label !== "likes on your best post").slice(0, 2);
}

/** "Reel" / "photo" / "carousel" for display. */
export function formatNoun(f: FormatKey): string {
  return f === "reel" ? "Reel" : f === "carousel" ? "carousel" : "photo";
}
