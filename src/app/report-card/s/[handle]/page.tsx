import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/Button";
import { getCachedProfile } from "@/lib/report-card/profile";
import { analyzeProfile, parseHandle, type Analysis } from "@/lib/report-card/analyze";
import { SITE_URL } from "@/lib/report-card/site";

// The page a creator's friends land on when they open a shared link. It shows
// only the public card (never the private honest read) and turns the visit into
// a signup: the button carries ?ref=<handle> so we can see which shares convert.
// Like the card image, it only serves handles that were looked up through the
// email-gated form — it never triggers a scrape.

async function load(rawHandle: string): Promise<Analysis | null> {
  const handle = parseHandle(decodeURIComponent(rawHandle));
  if (!handle) return null;
  const raw = await getCachedProfile(handle);
  if (!raw) return null;
  try {
    return analyzeProfile(raw, handle);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const a = await load((await params).handle);
  if (!a) return { title: "SwayBees" };
  const title = `${a.fullName}'s Instagram Report Card`;
  const description = "Get your own Instagram Report Card: a card you'll be proud to post, and an honest read on your profile.";
  const image = { url: `${SITE_URL}/report-card/card/${a.handle}`, width: 1080, height: 1350 };
  return {
    metadataBase: new URL(SITE_URL),
    title: `${title} · SwayBees`,
    description,
    openGraph: { title, description, images: [image], type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function SharedReportCardPage({ params }: { params: Promise<{ handle: string }> }) {
  const a = await load((await params).handle);
  if (!a) notFound();

  return (
    <div className="flex flex-col items-center px-4 pt-12 sm:pt-16 pb-24 min-h-screen bg-[radial-gradient(circle_at_top,_var(--color-accent-soft),_var(--color-paper)_55%)]">
      <div className="mb-8">
        <Logo size="sm" />
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element -- the card is a generated PNG route */}
      <img
        src={`/report-card/card/${a.handle}`}
        alt={`${a.fullName}'s Instagram report card`}
        className="w-full max-w-[400px] rounded-[28px] shadow-[0_30px_80px_-30px_rgba(131,65,190,0.7)]"
      />

      <div className="text-center max-w-[420px] mt-9 flex flex-col items-center gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight leading-tight">
          Want yours? <span className="text-gradient-social">Takes 10 seconds.</span>
        </h1>
        <p className="text-sm text-muted-strong leading-relaxed">
          Drop your Instagram handle and get your own card, plus a private, honest read on how your profile is really doing.
        </p>
        <Button href={`/report-card?ref=${encodeURIComponent(a.handle)}`}>Get my report card</Button>
        <p className="text-xs text-faint">Free. Joins you to the SwayBees waitlist.</p>
      </div>
    </div>
  );
}
