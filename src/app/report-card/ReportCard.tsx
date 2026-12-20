import type { Analysis } from "@/lib/report-card/analyze";
import { cardTiles, compact, formatNoun } from "@/lib/report-card/analyze";
import { SITE_HOST } from "@/lib/report-card/site";

// The on-page version of the shareable card (height grows with content so
// nothing clips on narrow screens). The downloadable PNG
// (report-card/card/[handle]/route.tsx) mirrors this layout; keep them in step.
export const CARD_GRADIENT = "linear-gradient(150deg, #8341BE 0%, #D0268C 55%, #FE8C2C 100%)";

// SwayBees' brand colour on the card is honey yellow: it is the one colour that is
// NOT in the purple-pink-orange background, so the logo badge and the call-to-action
// pill pop off the card (and read as a bee). Ink is the near-black used app-wide.
export const HONEY = "#FFC93C";
export const INK = "#14110C";

/** A small honeycomb cluster (pointy-top hexagons), as SVG polygon data for both the HTML card and the PNG. */
export const HONEYCOMB = (() => {
  const r = 46;
  const w = Math.sqrt(3) * r;
  const hex = (cx: number, cy: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const ang = ((60 * k - 30) * Math.PI) / 180;
      return `${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`;
    }).join(" ");
  const ox = 56;
  const oy = 56;
  return {
    width: Math.round(ox + 2 * w + r),
    height: Math.round(oy + 3 * r + 12),
    cells: [
      { points: hex(ox, oy), fill: "none" },
      { points: hex(ox + w, oy), fill: HONEY },
      { points: hex(ox + 2 * w, oy), fill: "none" },
      { points: hex(ox + w / 2, oy + 1.5 * r), fill: "none" },
      { points: hex(ox + 1.5 * w, oy + 1.5 * r), fill: "rgba(255,255,255,0.18)" },
      { points: hex(ox + w, oy + 3 * r), fill: "none" },
    ],
  };
})();

/** "2.3K likes · 188 comments · 2.9× your usual" */
export function bestMomentStats(a: Analysis): string {
  const parts = [`${compact(a.best.likes)} likes`, `${compact(a.best.comments)} comments`];
  if (a.best.vsMedian !== null && a.best.vsMedian >= 1.5) parts.push(`${Math.round(a.best.vsMedian * 10) / 10}× your usual`);
  return parts.join(" · ");
}

export function ReportCard({ a }: { a: Analysis }) {
  const initial = (a.fullName || a.handle).trim().charAt(0).toUpperCase();
  const tiles = cardTiles(a);

  return (
    <div
      className="relative w-full max-w-[400px] min-h-[500px] overflow-hidden rounded-[28px] text-white shadow-[0_30px_80px_-30px_rgba(131,65,190,0.7)] flex flex-col p-7"
      style={{ backgroundImage: CARD_GRADIENT }}
    >
      {/* decorative blobs */}
      <div className="absolute -top-16 -right-16 h-52 w-52 rounded-full bg-white/15 blur-2xl" />
      <div className="absolute -bottom-20 -left-12 h-60 w-60 rounded-full bg-[#14110C]/25 blur-3xl" />

      <svg
        aria-hidden
        width={Math.round(HONEYCOMB.width * 0.78)}
        height={Math.round(HONEYCOMB.height * 0.78)}
        viewBox={`0 0 ${HONEYCOMB.width} ${HONEYCOMB.height}`}
        className="absolute -top-6 -right-8 opacity-90"
      >
        {HONEYCOMB.cells.map((c, i) => (
          <polygon key={i} points={c.points} fill={c.fill} fillOpacity={c.fill === HONEY ? 0.95 : 1} stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
        ))}
      </svg>

      {/* Brand badge: honey-yellow pill, the loudest thing on the card. */}
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 font-extrabold text-[17px] leading-none" style={{ background: HONEY, color: INK }}>
          <span className="h-7 w-7 rounded-full flex items-center justify-center text-sm" style={{ background: INK }}>🐝</span>
          SwayBees
        </div>
      </div>
      <div className="relative mt-3 text-[11px] font-semibold tracking-[0.18em] uppercase text-white/85">Instagram Report Card</div>

      <div className="relative mt-5 flex items-center gap-3.5">
        {a.images.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element -- small embedded data-URL; next/image can't optimize it
          <img src={a.images.avatar} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-white/70" />
        ) : (
          <div className="h-14 w-14 shrink-0 rounded-full bg-white/20 ring-2 ring-white/70 flex items-center justify-center text-2xl font-bold">
            {initial}
          </div>
        )}
        <div className="min-w-0">
          <div className="text-lg font-bold leading-tight truncate">{a.fullName}</div>
          <div className="text-sm text-white/80 truncate">
            @{a.handle} · {compact(a.followers)} followers
          </div>
        </div>
      </div>

      <div className="relative mt-6">
        <div className="text-[11px] uppercase tracking-[0.18em] text-white/75">You are</div>
        <div className="text-[28px] sm:text-[32px] font-extrabold leading-[1.05] mt-1">{a.archetype.title}</div>
        <p className="text-sm text-white/90 mt-2 leading-snug">{a.archetype.blurb}</p>
      </div>

      {a.images.best && (
        <div className="relative mt-5 flex gap-3.5 items-center rounded-2xl bg-white/16 backdrop-blur-sm border border-white/25 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- small embedded data-URL */}
          <img src={a.images.best} alt="" className="h-[88px] w-[88px] shrink-0 rounded-xl object-cover" />
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.18em] text-white/75">Your best moment · {formatNoun(a.best.format)}</div>
            {a.best.caption && <div className="text-[13px] font-semibold leading-snug mt-1 line-clamp-2">&ldquo;{a.best.caption}&rdquo;</div>}
            <div className="text-[11px] text-white/85 mt-1">{bestMomentStats(a)}</div>
          </div>
        </div>
      )}

      <div className="relative mt-auto pt-5 flex flex-col gap-2.5">
        {tiles.map(h => (
          <div key={h.label} className="rounded-2xl bg-white/16 backdrop-blur-sm border border-white/25 px-4 py-3 flex items-baseline gap-3">
            <div className="text-[26px] font-extrabold leading-none shrink-0">{h.value}</div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold leading-tight">{h.label}</div>
              {h.note && <div className="text-[11px] text-white/80 leading-tight mt-0.5">{h.note}</div>}
            </div>
          </div>
        ))}
        <div className="mt-1.5 flex flex-col items-center gap-2">
          <span className="text-[10px] text-white/80">Based on {a.sampleSize} recent posts</span>
          <span className="rounded-full px-4 py-2 text-[12px] font-extrabold whitespace-nowrap" style={{ background: HONEY, color: INK }}>
            🐝 Get yours free · {SITE_HOST}/report-card
          </span>
        </div>
      </div>
    </div>
  );
}
