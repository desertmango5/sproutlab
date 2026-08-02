import Link from "next/link";
import type { Batch } from "@/lib/mock";
import { STAGES, stage } from "@/lib/stages";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="label-micro">{label}</span>
      <span className="tnum text-[13px] text-dim">{value}</span>
    </div>
  );
}

export function TrayCard({ batch, delay = 0 }: { batch: Batch; delay?: number }) {
  const current = stage(batch.stage);
  const action = batch.nextAction;

  const actionColor =
    action.kind === "missed"
      ? "text-alert"
      : action.kind === "due"
        ? "text-chloro"
        : "text-faint";

  // Tapping a tray goes to whatever is due. If nothing is, it opens the batch.
  const href =
    action.kind === "none" ? `/batch/${batch.batchId}` : "/check-in";

  const photos = batch.events.reduce((n, e) => n + e.photos, 0);

  return (
    <Link
      href={href}
      data-stage={batch.stage}
      className="card rise group block w-full p-6 sm:p-7"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Identity */}
      <div className="flex items-baseline justify-between">
        <span className="label-micro">Tray {batch.trayId}</span>
        <span className="tnum text-[11px] tracking-wider text-faint">
          {batch.batchId}
        </span>
      </div>

      {/* The plant, given the most weight on the card */}
      <h2 className="mt-5 max-w-[11ch] text-[32px] leading-[1.05] font-medium tracking-[-0.025em] text-balance sm:text-[38px]">
        {batch.variety}
      </h2>

      {/* Stage progression as an instrument scale */}
      <div className="mt-7 flex gap-1" aria-hidden>
        {STAGES.map((s) => (
          <span key={s.id} className="seg" data-on={s.order <= current.order} />
        ))}
      </div>

      <div className="mt-3.5 flex items-end justify-between gap-4">
        <div>
          <div
            className="text-[15px] font-medium tracking-tight"
            style={{ color: "var(--stage-accent)" }}
          >
            {current.label}
          </div>
          <div className="mt-1 text-[13px] text-faint">{current.caption}</div>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="label-micro">Day</span>
          <span className="tnum text-[26px] leading-none font-medium text-ink">
            {batch.day}
          </span>
        </div>
      </div>

      {/* Instrument readings */}
      <div className="mt-6 grid grid-cols-3 gap-4 border-t border-line-soft pt-5">
        <Stat label="Seed" value={`${batch.seedGrams} g`} />
        <Stat
          label="Last pH"
          value={batch.lastPh === null ? "—" : batch.lastPh.toFixed(1)}
        />
        <Stat label="Photos" value={String(photos)} />
      </div>

      {/* What this card does when you tap it */}
      <div className="mt-5 flex items-center justify-between border-t border-line-soft pt-5">
        <span className={`text-[14px] font-medium ${actionColor}`}>
          {action.label}
        </span>
        <span
          aria-hidden
          className={`${actionColor} transition-transform duration-300 group-hover:translate-x-0.5`}
        >
          →
        </span>
      </div>
    </Link>
  );
}
