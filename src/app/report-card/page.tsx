import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { ReportCardExperience } from "./ReportCardExperience";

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
    <div className="flex flex-col items-center px-4 pt-12 sm:pt-16 pb-24 min-h-screen bg-[radial-gradient(circle_at_top,_var(--color-accent-soft),_var(--color-paper)_55%)]">
      <div className="mb-10">
        <Logo size="sm" />
      </div>

      <div className="text-center max-w-[560px] mb-9">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1]">
          Your Instagram <span className="text-gradient-social">Report Card.</span>
        </h1>
        <p className="text-[15px] sm:text-base text-muted-strong mt-4 leading-relaxed">
          Drop your handle. Get a card you&rsquo;ll be proud to post, and a straight, private read on how your
          profile is really doing.
        </p>
      </div>

      <ReportCardExperience refHandle={refHandle} />
    </div>
  );
}
