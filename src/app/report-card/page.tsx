import type { Metadata } from "next";
import { ReportCardExperience } from "./ReportCardExperience";
import { QuickTasksCard, UgcCard, HowItWorks } from "./EarnLanes";

// The lookup scrapes Instagram through Apify, which can take up to ~60s.
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Your Instagram Report Card · SwayBees",
  description: "A card you'll want to post, and an honest read you won't. Drop your handle.",
};

export default async function ReportCardPage({ searchParams }: { searchParams: Promise<{ ref?: string | string[] }> }) {
  const { ref } = await searchParams;
  const refHandle = typeof ref === "string" ? ref.slice(0, 40) : "";

  return (
    <div className="flex flex-col items-center px-4 pt-10 sm:pt-14 pb-20 min-h-screen bg-[radial-gradient(circle_at_top,_var(--color-accent-soft),_var(--color-paper)_55%)]">
      <header className="flex flex-col items-center text-center max-w-[560px] mb-9">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-social text-base font-bold text-white">S</span>
          <span className="text-2xl font-extrabold tracking-tight">SwayBees</span>
        </div>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FFC93C] px-3.5 py-1 text-xs font-bold text-[#14110C]">
          <span aria-hidden>🐝</span> Opening soon
        </span>
        <p className="mt-3 text-sm leading-relaxed text-muted-strong">
          Earn from quick tasks. <span className="font-semibold text-ink">Earn more from UGC videos.</span>
        </p>

        <h1 className="mt-8 text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1]">
          Your Instagram <span className="text-gradient-social">Report Card.</span>
        </h1>
        <p className="text-[15px] sm:text-base text-muted-strong mt-4 leading-relaxed">
          Drop your handle. Get a card you&rsquo;ll be proud to post, and a straight, private read on how your
          profile is really doing.
        </p>
      </header>

      {/* Wide screens: earning cards flank the card and stay in view while scrolling. Narrower: card first, then the earning cards. */}
      <div className="w-full max-w-[1240px] flex flex-col items-center gap-6 xl:grid xl:grid-cols-[1fr_640px_1fr] xl:items-start">
        <div className="xl:order-2 w-full flex justify-center">
          <ReportCardExperience refHandle={refHandle} />
        </div>
        <div className="xl:order-1 w-full max-w-[640px] xl:max-w-none xl:sticky xl:top-8">
          <QuickTasksCard />
        </div>
        <div className="xl:order-3 w-full max-w-[640px] xl:max-w-none xl:sticky xl:top-8">
          <UgcCard />
        </div>
      </div>

      <div className="mt-12 flex w-full justify-center">
        <HowItWorks />
      </div>
    </div>
  );
}
