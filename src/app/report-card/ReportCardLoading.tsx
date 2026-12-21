/** Shown while the profile is being read. The SwayBees story lives on the page itself (EarnLanes), so this stays simple. */
export function ReportCardLoading() {
  return (
    <div className="w-full max-w-[460px] bg-surface border border-border rounded-3xl p-7 sm:p-9 shadow-[0_20px_60px_-24px_rgba(0,0,0,0.15)]">
      <div role="status" className="flex items-center gap-2.5">
        <span aria-hidden className="h-4 w-4 shrink-0 rounded-full border-2 border-accent border-t-transparent animate-spin motion-reduce:animate-none" />
        <span className="text-sm font-semibold">Reading your profile…</span>
      </div>
      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-border">
        <div className="rc-progress h-1 rounded-full bg-gradient-social" />
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted">
        This takes a few seconds. Submitting also adds you to the SwayBees waitlist.
      </p>
    </div>
  );
}
