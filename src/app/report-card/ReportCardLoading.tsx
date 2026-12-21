"use client";

import { useEffect, useState } from "react";

const STEP_MS = 4000;

const STEPS = [
  { icon: "🏪", title: "Brands post collabs", body: "Each one has a budget and the audience the brand wants to reach.", chip: "Example brand · UGC video", status: "Open", tone: "bg-accent-soft text-accent" },
  { icon: "🎯", title: "We match them to you", body: "You see collabs that fit your profile. No pitching, no haggling.", chip: "Matched to your profile", status: "Good fit", tone: "bg-success/15 text-success" },
  { icon: "🎬", title: "You do the work", body: "Make a video, or comment, like, share or tag a friend. Then submit it.", chip: "Submitted for review", status: "Pending", tone: "bg-accent-3/25 text-ink" },
  { icon: "💰", title: "We check it, you get paid", body: "The SwayBees team reviews the work. Approved work goes to your wallet.", chip: "Approved · credited", status: "Paid", tone: "bg-success/15 text-success" },
];

/** Shown while the profile is being read (6-60s), so the wait explains SwayBees instead of being dead time. */
export function ReportCardLoading() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI(n => (n + 1) % STEPS.length), STEP_MS);
    return () => clearInterval(t);
  }, []);

  const s = STEPS[i];

  return (
    <div className="w-full max-w-[460px] bg-surface border border-border rounded-3xl p-7 sm:p-9 shadow-[0_20px_60px_-24px_rgba(0,0,0,0.15)]">
      <div role="status" className="flex items-center gap-2.5">
        <span aria-hidden className="h-4 w-4 shrink-0 rounded-full border-2 border-accent border-t-transparent animate-spin motion-reduce:animate-none" />
        <span className="text-sm font-semibold">Reading your profile…</span>
      </div>
      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-border">
        <div className="rc-progress h-1 rounded-full bg-gradient-social" />
      </div>

      <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">How SwayBees works</p>

      {/* key remounts the block each step so the fade-in replays */}
      <div key={i} className="rc-step-in mt-3 min-h-[230px]" aria-live="off">
        <span aria-hidden className="flex h-13 w-13 items-center justify-center rounded-2xl bg-accent-soft text-2xl">{s.icon}</span>
        <h2 className="mt-4 text-xl font-bold tracking-tight leading-tight">{s.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-strong">{s.body}</p>
        <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3">
          <span className="text-xs text-ink">{s.chip}</span>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${s.tone}`}>{s.status}</span>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-center gap-1.5" aria-hidden>
        {STEPS.map((_, n) => (
          <span key={n} className={`h-1.5 rounded-full transition-all duration-300 ${n === i ? "w-5 bg-accent" : "w-1.5 bg-border"}`} />
        ))}
      </div>

      <p className="mt-6 text-center text-xs text-faint">Submitting also adds you to the SwayBees waitlist.</p>
    </div>
  );
}
