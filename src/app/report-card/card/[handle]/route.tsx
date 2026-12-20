import { ImageResponse } from "next/og";
import { getCachedProfile } from "@/lib/report-card/profile";
import { analyzeProfile, cardTiles, compact, formatNoun, parseHandle } from "@/lib/report-card/analyze";
import { CARD_GRADIENT, HONEY, HONEYCOMB, INK, bestMomentStats } from "../../ReportCard";
import { SITE_HOST } from "@/lib/report-card/site";

// Renders the shareable card as a 1080×1350 PNG (Instagram's 4:5 portrait).
// It only ever reads a cached snapshot — it can never trigger a paid scrape —
// so the only way a handle has a card is by having been looked up through the
// email-gated form first. Satori supports flexbox only: every multi-child div
// needs display:flex, and text with interpolations must be a single string.

export async function GET(request: Request, ctx: { params: Promise<{ handle: string }> }) {
  const { handle: rawHandle } = await ctx.params;
  const handle = parseHandle(decodeURIComponent(rawHandle));
  if (!handle) return new Response("Not found", { status: 404 });

  const raw = await getCachedProfile(handle);
  if (!raw) return new Response("No report card has been generated for this profile yet.", { status: 404 });

  let a;
  try {
    a = analyzeProfile(raw, handle);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const download = new URL(request.url).searchParams.get("download") === "1";
  const initial = (a.fullName || a.handle).trim().charAt(0).toUpperCase();
  const tiles = cardTiles(a);
  const hasBest = !!a.images.best;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: 72,
          color: "white",
          backgroundImage: CARD_GRADIENT,
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", top: -140, right: -140, width: 520, height: 520, borderRadius: 9999, background: "rgba(255,255,255,0.14)", display: "flex" }} />
        <div style={{ position: "absolute", bottom: -200, left: -120, width: 620, height: 620, borderRadius: 9999, background: "rgba(20,17,12,0.22)", display: "flex" }} />

        {/* Honeycomb corner: brand motif, one honey-filled cell. */}
        <svg
          width={Math.round(HONEYCOMB.width * 1.6)}
          height={Math.round(HONEYCOMB.height * 1.6)}
          viewBox={`0 0 ${HONEYCOMB.width} ${HONEYCOMB.height}`}
          style={{ position: "absolute", top: -34, right: -48 }}
        >
          {HONEYCOMB.cells.map((c, i) => (
            <polygon key={i} points={c.points} fill={c.fill} stroke="rgba(255,255,255,0.4)" strokeWidth={2} />
          ))}
        </svg>

        {/* Brand badge: honey-yellow pill, the loudest thing on the card. */}
        <div style={{ display: "flex" }}>
          <div style={{ display: "flex", alignItems: "center", background: HONEY, color: INK, borderRadius: 9999, padding: "12px 34px 12px 12px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, borderRadius: 9999, background: INK, fontSize: 36 }}>🐝</div>
            <div style={{ display: "flex", fontSize: 46, fontWeight: 800, marginLeft: 18 }}>SwayBees</div>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26, letterSpacing: 5, textTransform: "uppercase", opacity: 0.9, marginTop: 22 }}>
          Instagram Report Card
        </div>

        <div style={{ display: "flex", alignItems: "center", marginTop: 40 }}>
          {a.images.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
            <img
              src={a.images.avatar}
              width={140}
              height={140}
              style={{ width: 140, height: 140, borderRadius: 9999, border: "6px solid rgba(255,255,255,0.75)", objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                width: 140,
                height: 140,
                borderRadius: 9999,
                border: "6px solid rgba(255,255,255,0.75)",
                background: "rgba(255,255,255,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 64,
                fontWeight: 700,
              }}
            >
              {initial}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 36 }}>
            <div style={{ fontSize: 52, fontWeight: 700 }}>{a.fullName.slice(0, 22)}</div>
            <div style={{ fontSize: 32, opacity: 0.85, marginTop: 6 }}>
              {`@${a.handle} · ${compact(a.followers)} followers`}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 56 }}>
          <div style={{ fontSize: 26, letterSpacing: 5, textTransform: "uppercase", opacity: 0.8 }}>You are</div>
          <div style={{ fontSize: 92, fontWeight: 800, lineHeight: 1.02, marginTop: 12 }}>{a.archetype.title}</div>
          <div style={{ fontSize: 34, opacity: 0.92, marginTop: 20, lineHeight: 1.3 }}>{a.archetype.blurb}</div>
        </div>

        {hasBest ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: 44,
              background: "rgba(255,255,255,0.18)",
              border: "2px solid rgba(255,255,255,0.3)",
              borderRadius: 36,
              padding: 24,
            }}
          >
            <img
              src={a.images.best as string}
              width={190}
              height={190}
              style={{ width: 190, height: 190, borderRadius: 24, objectFit: "cover" }}
            />
            <div style={{ display: "flex", flexDirection: "column", marginLeft: 32, flex: 1 }}>
              <div style={{ fontSize: 22, letterSpacing: 4, textTransform: "uppercase", opacity: 0.8 }}>
                {`Your best moment · ${formatNoun(a.best.format)}`}
              </div>
              {a.best.caption ? (
                <div style={{ fontSize: 32, fontWeight: 700, marginTop: 10, lineHeight: 1.25, lineClamp: 3 }}>
                  {`“${a.best.caption}”`}
                </div>
              ) : null}
              <div style={{ fontSize: 26, opacity: 0.9, marginTop: 12 }}>{bestMomentStats(a)}</div>
            </div>
          </div>
        ) : null}

        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
          {tiles.map(h => (
            <div
              key={h.label}
              style={{
                display: "flex",
                alignItems: "center",
                background: "rgba(255,255,255,0.18)",
                border: "2px solid rgba(255,255,255,0.3)",
                borderRadius: 36,
                padding: hasBest ? "18px 40px" : "26px 40px",
                marginTop: hasBest ? 16 : 20,
              }}
            >
              <div style={{ fontSize: hasBest ? 64 : 76, fontWeight: 800, minWidth: 260, display: "flex" }}>{h.value}</div>
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 20 }}>
                <div style={{ fontSize: 34, fontWeight: 700 }}>{h.label}</div>
                {h.note ? <div style={{ fontSize: 26, opacity: 0.85, marginTop: 4 }}>{h.note}</div> : null}
              </div>
            </div>
          ))}
          {/* Watermark: branded link baked into every download and shared image. */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 22 }}>
            <div style={{ display: "flex", fontSize: 22, opacity: 0.8 }}>{`Based on ${a.sampleSize} recent posts`}</div>
            <div
              style={{
                display: "flex",
                fontSize: 25,
                fontWeight: 800,
                padding: "13px 28px",
                borderRadius: 9999,
                background: HONEY,
                color: INK,
              }}
            >
              {`🐝 Get yours free · ${SITE_HOST}/report-card`}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      headers: {
        "Cache-Control": "public, max-age=300",
        ...(download ? { "Content-Disposition": `attachment; filename="${a.handle}-instagram-report-card.png"` } : {}),
      },
    },
  );
}
