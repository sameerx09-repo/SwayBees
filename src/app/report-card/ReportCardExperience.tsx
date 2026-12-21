"use client";

import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/Button";
import { generateReportCard, type ReportCardState } from "./actions";
import { ReportCard } from "./ReportCard";
import { HonestRead } from "./HonestRead";
import { ReportCardLoading } from "./ReportCardLoading";

const initialState: ReportCardState = {};

export function ReportCardExperience({ refHandle = "" }: { refHandle?: string }) {
  const [state, formAction, isPending] = useActionState(generateReportCard, initialState);
  const [copied, setCopied] = useState(false);
  // navigator.share only exists on some devices (mostly phones); false on the server so SSR markup stays stable.
  const canShare = useSyncExternalStore(() => () => {}, () => "share" in navigator, () => false);
  const [readInView, setReadInView] = useState(false);
  const a = state.analysis;

  // Track whether the private read is on screen, so the floating "read more" button hides once they get there.
  useEffect(() => {
    if (!a) return;
    const el = document.getElementById("honest-read");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setReadInView(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, [a]);

  function scrollToRead() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("honest-read")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  // The link friends open: a public page showing the card with a "Get yours" button.
  const shareUrl = a ? `${typeof window === "undefined" ? "" : window.location.origin}/report-card/s/${a.handle}` : "";

  async function copyLink() {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    try {
      await navigator.share({
        title: "My Instagram Report Card",
        text: "Here's my Instagram report card. Get yours free:",
        url: shareUrl,
      });
    } catch {
      // Dismissed the share sheet — nothing to do.
    }
  }

  if (a) {
    return (
      <div className="flex flex-col items-center gap-10 w-full">
        <div className="flex flex-col items-center gap-5 w-full">
          <ReportCard a={a} />
          <div className="flex flex-wrap justify-center gap-3">
            {/* Plain anchor, not <Link>: this is a file download from a route handler, not a page navigation. */}
            <a
              href={`/report-card/card/${a.handle}?download=1`}
              download
              className="inline-block text-sm font-semibold px-6 py-3.5 rounded-full bg-gradient-social text-white shadow-[0_6px_20px_-6px_var(--color-accent)] hover:opacity-95 transition-all hover:-translate-y-px"
            >
              Download card
            </a>
            {canShare && (
              <Button variant="secondary" type="button" onClick={share}>
                Share
              </Button>
            )}
            <Button variant="secondary" type="button" onClick={copyLink}>
              {copied ? "Link copied" : "Copy share link"}
            </Button>
          </div>
          <p className="text-sm text-muted text-center max-w-[380px]">
            You&rsquo;re on the SwayBees waitlist. We&rsquo;ll email your waitlist link to{" "}
            <span className="font-semibold text-ink">{state.email}</span>. Send your card to friends so they can get theirs.
          </p>
        </div>

        <button
          type="button"
          onClick={scrollToRead}
          className="w-full max-w-[460px] cursor-pointer rounded-2xl border border-accent-2/30 bg-accent-soft px-5 py-4 text-left transition-colors hover:border-accent-2/60"
        >
          <span className="flex items-center gap-2 text-sm font-bold text-accent-2">
            <span aria-hidden>🔒</span> Your private read is below
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-muted-strong">
            {countOf(a.honest.working.length, "thing")} working · {a.honest.holdingBack.length} holding you back · your next 30 days. Only you see this.
          </span>
          <span aria-hidden className="mt-2 block text-center text-xl leading-none text-accent-2 animate-bounce motion-reduce:animate-none">⌄</span>
        </button>

        <HonestRead a={a} />

        {!readInView && (
          <button
            type="button"
            onClick={scrollToRead}
            className="fixed bottom-5 left-1/2 z-20 flex -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper shadow-[0_10px_30px_-8px_rgba(0,0,0,0.45)]"
          >
            Read my private take <span aria-hidden className="animate-bounce motion-reduce:animate-none">↓</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <>
    {isPending && <ReportCardLoading />}
    {/* Stays mounted while pending (just hidden) so the submitted action is never cancelled. */}
    <form
      action={formAction}
      className={`${isPending ? "hidden " : ""}w-full max-w-[460px] bg-surface border border-border rounded-3xl p-7 sm:p-9 flex flex-col gap-5 shadow-[0_20px_60px_-24px_rgba(0,0,0,0.15)]`}
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-muted">Your Instagram</span>
        <input
          type="text"
          name="handle"
          required
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="@yourhandle or profile link"
          className="text-base border-b border-border pb-2 bg-transparent outline-none focus:border-ink"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-muted">Email, to join the waitlist</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="text-base border-b border-border pb-2 bg-transparent outline-none focus:border-ink"
        />
      </label>

      {refHandle && <input type="hidden" name="ref" value={refHandle} />}

      {/* Honeypot — hidden from people, irresistible to form-filling bots. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={isPending} className="mt-1 disabled:opacity-70">
        Get my report card
      </Button>

      <p className="text-xs text-faint text-center leading-relaxed">
        Public profiles only. We read your latest posts, never your DMs, and never post anything for you.
        Submitting adds you to the SwayBees waitlist.
      </p>
    </form>
    </>
  );
}

function countOf(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}
