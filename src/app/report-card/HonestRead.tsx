import type { Analysis } from "@/lib/report-card/analyze";

function Block({ title, items, tone }: { title: string; items: string[]; tone: "good" | "warn" | "neutral" }) {
  const dot = tone === "good" ? "bg-success" : tone === "warn" ? "bg-accent-3" : "bg-accent-2";
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-bold tracking-tight">{title}</h3>
      <ul className="flex flex-col gap-2.5">
        {items.map(t => (
          <li key={t} className="flex gap-3 text-sm text-muted-strong leading-relaxed">
            <span className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function HonestRead({ a }: { a: Analysis }) {
  const h = a.honest;
  return (
    <div id="honest-read" className="scroll-mt-6 w-full max-w-[640px] bg-surface border border-border rounded-3xl p-7 sm:p-10 flex flex-col gap-7 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.15)]">
      <div>
        <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-2">
          <span aria-hidden>🔒</span> Just for you · not on your card
        </div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-2.5">The honest read</h2>
        <p className="text-[15px] text-ink leading-relaxed mt-3">{h.headline}</p>
      </div>

      <Block title="What's actually working" items={h.working} tone="good" />
      <Block title="What's holding you back" items={h.holdingBack} tone="warn" />
      <Block title="How a brand will read this" items={h.brandView} tone="neutral" />
      <Block title="Your next 30 days" items={h.next} tone="neutral" />

      <p className="text-xs text-faint leading-relaxed border-t border-border-light pt-5">
        Based on your latest {a.sampleSize} public posts. Benchmarks are rough ranges for {a.tier} accounts (
        {a.benchmark.low}–{a.benchmark.high}% engagement), not official Instagram figures. Your own Instagram Insights
        (reach, saves, shares) will always tell you more than public numbers can.
      </p>
    </div>
  );
}
