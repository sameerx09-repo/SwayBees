import sharp from "sharp";

// Instagram's CDN links (profile pic, post thumbnails) are signed and expire
// after ~4 days, so the card can't just link to them. The scrape already
// returns these URLs (no extra Apify credits), so at scrape time we download
// each once, shrink it to a small JPEG and embed it as a data-URL in the
// cached snapshot. Failure is never fatal: the card falls back to an
// initial-letter avatar and no best-post thumbnail.

const ALLOWED_HOSTS = [".cdninstagram.com", ".fbcdn.net"];
const MAX_BYTES = 6 * 1024 * 1024;

function isAllowedImageUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    // Only Instagram's CDN: these URLs come from a third-party scraper's output,
    // so never fetch an arbitrary host from the server (SSRF).
    return u.protocol === "https:" && ALLOWED_HOSTS.some(h => u.hostname.endsWith(h));
  } catch {
    return false;
  }
}

/** Downloads `url`, center-crops to a square of `size` px and returns a JPEG data-URL, or null on any failure. */
export async function fetchCardImage(url: string | null | undefined, size: number, quality: number): Promise<string | null> {
  if (!url || !isAllowedImageUrl(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) return null;
    const jpeg = await sharp(buf).resize(size, size, { fit: "cover" }).jpeg({ quality }).toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}
