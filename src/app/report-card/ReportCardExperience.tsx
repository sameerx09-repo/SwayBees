"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { generateReportCard, type ReportCardState } from "./actions";
import { ReportCard } from "./ReportCard";
import { HonestRead } from "./HonestRead";

const initialState: ReportCardState = {};

export function ReportCardExperience({ refHandle = "" }: { refHandle?: string }) {
  const [state, formAction, isPending] = useActionState(generateReportCard, initialState);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const a = state.analysis;

  // navigator.share only exists on some devices (mostly phones); detect after mount to keep SSR markup stable.
  useEffect(() => setCanShare(typeof navigator !== "undefined" && "share" in navigator), []);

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

        <HonestRead a={a} />
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="w-full max-w-[460px] bg-surface border border-border rounded-3xl p-7 sm:p-9 flex flex-col gap-5 shadow-[0_20px_60px_-24px_rgba(0,0,0,0.15)]"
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
        {isPending ? "Reading your profile… (up to a minute)" : "Get my report card"}
      </Button>

      <p className="text-xs text-faint text-center leading-relaxed">
        Public profiles only. We read your latest posts, never your DMs, and never post anything for you.
        Submitting adds you to the SwayBees waitlist.
      </p>
    </form>
  );
}
