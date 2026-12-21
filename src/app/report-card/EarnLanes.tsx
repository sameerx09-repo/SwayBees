// Always-visible SwayBees messaging around the report card: the two ways to earn, and how it works.
// Server components, no state, so they render instantly and never depend on the lookup finishing.

const TASKS = [
  { icon: "👍", name: "Like a post", fill: "30%" },
  { icon: "💬", name: "Comment", fill: "50%" },
  { icon: "🏷️", name: "Tag a friend", fill: "60%" },
  { icon: "🔁", name: "Share a reel", fill: "70%" },
];

export function QuickTasksCard() {
  return (
    <section aria-labelledby="quick-tasks-title" className="rounded-3xl border border-border bg-surface p-5 sm:p-6 shadow-[0_16px_40px_-26px_rgba(0,0,0,0.18)]">
      <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-accent">
        Start here · Quick tasks
      </span>
      <h2 id="quick-tasks-title" className="mt-3 text-lg font-bold tracking-tight leading-snug">Earn from simple tasks</h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-strong">
        A few seconds each. No video needed. You earn for every approved task.
      </p>
      <ul className="mt-4">
        {TASKS.map((t, i) => (
          <li key={t.name} className="flex items-center gap-3 border-t border-border-light py-2.5 text-sm">
            <span aria-hidden>{t.icon}</span>
            <span className="flex-1">{t.name}</span>
            <span aria-hidden className="h-1.5 w-12 overflow-hidden rounded-full bg-border">
              <span className="rc-grow block h-1.5 rounded-full bg-accent-2" style={{ width: t.fill, animationDelay: `${i * 0.15}s` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function UgcCard() {
  return (
    <section aria-labelledby="ugc-title" className="rounded-3xl bg-gradient-social p-[2px] shadow-[0_16px_40px_-26px_rgba(0,0,0,0.25)]">
      <div className="rounded-[22px] bg-surface p-5 sm:p-6">
        <span className="inline-block rounded-full bg-[#FFC93C] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#14110C]">
          Level up · Earn the most
        </span>
        <h2 id="ugc-title" className="mt-3 text-lg font-bold tracking-tight leading-snug">Earn more with UGC videos</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-strong">
          Make a video for a brand. Bigger briefs, higher pay per approved video.
        </p>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-paper p-3.5">
          <span aria-hidden className="flex h-12 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-social text-base">🎬</span>
          <div>
            <p className="text-sm font-semibold">UGC video</p>
            <p className="text-xs text-muted">for an example brand</p>
          </div>
        </div>
        <p className="mt-4 text-[11px] text-muted">Pay per approved collab</p>
        <span aria-hidden className="mt-1 block h-2 overflow-hidden rounded-full bg-border">
          <span className="rc-grow block h-2 w-full rounded-full bg-gradient-social" style={{ animationDelay: "0.6s" }} />
        </span>
      </div>
    </section>
  );
}

const STEPS = ["Brands post collabs", "We match them to you", "You do the task or video", "We check it, you get paid"];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="w-full max-w-[1000px] border-t border-border pt-6">
      <h2 id="how-title" className="text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">How SwayBees works</h2>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-start gap-3 text-sm">
            <span className="text-gradient-social text-xl font-bold leading-none">{String(i + 1).padStart(2, "0")}</span>
            <span className="pt-0.5 leading-snug">{s}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
