import Link from "next/link";
import { notFound } from "next/navigation";
import { findBatch, type Batch } from "@/lib/mock";
import { STAGES, stage } from "@/lib/stages";

function when(iso: string) {
  const d = new Date(iso);
  return {
    date: d
      .toLocaleDateString("en-US", { day: "numeric", month: "short" })
      .toUpperCase(),
    time: d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5 border-t border-line-soft pt-3">
      <span className="label-micro">{label}</span>
      <span className="tnum text-[14px] text-dim">{value}</span>
    </div>
  );
}

function StageTrack({ batch }: { batch: Batch }) {
  const current = stage(batch.stage);

  return (
    <ol className="mt-4">
      {STAGES.map((s) => {
        const event = batch.events.find((e) => e.stage === s.id);
        const reached = s.order <= current.order;
        const isCurrent = s.id === batch.stage;
        const t = event ? when(event.at) : null;

        const detail = [
          event?.weightLbs != null ? `${event.weightLbs} lb weight` : null,
          event?.lightHours != null ? `${event.lightHours} h/day` : null,
          event?.photos ? `${event.photos} photo${event.photos > 1 ? "s" : ""}` : null,
        ].filter(Boolean);

        return (
          <li
            key={s.id}
            data-stage={isCurrent ? s.id : undefined}
            className="flex gap-4"
          >
            {/* Rail */}
            <div className="flex flex-col items-center">
              <span
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                style={{
                  background: isCurrent
                    ? "var(--stage-accent)"
                    : reached
                      ? "var(--color-faint)"
                      : "var(--color-line)",
                  boxShadow: isCurrent
                    ? "0 0 0 4px color-mix(in oklab, var(--stage-accent) 18%, transparent)"
                    : undefined,
                }}
              />
              {s.order < STAGES.length && (
                <span
                  className="w-px flex-1"
                  style={{
                    background: reached
                      ? "var(--color-line)"
                      : "var(--color-line-soft)",
                  }}
                />
              )}
            </div>

            <div className="flex-1 pb-7">
              <div className="flex items-baseline justify-between gap-4">
                <span
                  className={`text-[15px] font-medium ${reached ? "" : "text-faint"}`}
                  style={
                    isCurrent ? { color: "var(--stage-accent)" } : undefined
                  }
                >
                  {s.label}
                </span>
                {t && (
                  <span className="tnum shrink-0 text-[11px] tracking-wider text-faint">
                    {t.date} · {t.time}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[13px] text-faint">
                {reached ? detail.join(" · ") || s.caption : "—"}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default async function BatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const batch = findBatch(id);
  if (!batch) notFound();

  const current = stage(batch.stage);
  const totalPhotos = batch.events.reduce((n, e) => n + e.photos, 0);

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 pt-6 pb-16 sm:px-8 sm:pt-10">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          className="text-[13px] text-faint transition-colors hover:text-dim"
        >
          ← Dashboard
        </Link>
        <span className="tnum text-[11px] tracking-wider text-faint">
          {batch.batchId}
        </span>
      </header>

      <section className="rise mt-10" data-stage={batch.stage}>
        <span className="label-micro">Tray {batch.trayId}</span>
        <h1 className="mt-4 max-w-[14ch] text-[36px] leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-[42px]">
          {batch.variety}
        </h1>
        <div className="mt-4 flex items-center gap-2.5">
          <span
            className="text-[15px] font-medium"
            style={{ color: "var(--stage-accent)" }}
          >
            {current.label}
          </span>
          <span className="text-faint">·</span>
          <span className="tnum text-[14px] text-dim">Day {batch.day}</span>
        </div>
      </section>

      {/* Photo timeline entry point — the screen worth showing people */}
      <Link
        href={`/batch/${batch.batchId}/timeline`}
        className="rise card mt-9 flex items-center justify-between p-5"
        data-stage={batch.stage}
        style={{ animationDelay: "80ms" }}
      >
        <div>
          <div className="text-[15px] font-medium">Photo timeline</div>
          <div className="tnum mt-1 text-[13px] text-faint">
            {totalPhotos} photos · {batch.events.length} stages
          </div>
        </div>
        <span className="text-dim">→</span>
      </Link>

      {/* Only offered once the tray is under light */}
      {batch.stage === "light" && (
        <Link
          href={`/batch/${batch.batchId}/harvest`}
          className="rise mt-3 flex h-14 items-center justify-center rounded-2xl bg-amber text-[15px] font-medium text-[#20160a] transition-opacity hover:opacity-90"
          style={{ animationDelay: "110ms" }}
        >
          Harvest this tray
        </Link>
      )}

      <section className="rise mt-12" style={{ animationDelay: "140ms" }}>
        <h2 className="label-micro">Stages</h2>
        <StageTrack batch={batch} />
      </section>

      <section className="rise mt-4" style={{ animationDelay: "200ms" }}>
        <h2 className="label-micro">Watering log</h2>
        <ul className="mt-4">
          {batch.waterings.map((w) => {
            const t = when(w.at);
            return (
              <li
                key={w.id}
                className="flex items-baseline justify-between gap-4 border-t border-line-soft py-3.5"
              >
                <div className="min-w-0">
                  <div className="text-[14px]">
                    {w.method}
                    <span className="text-faint"> · </span>
                    <span className={w.solution === "Nutrient" ? "text-chloro" : "text-dim"}>
                      {w.solution}
                    </span>
                    {w.cups && (
                      <>
                        <span className="text-faint"> · </span>
                        <span className="tnum text-dim">{w.cups} cups</span>
                      </>
                    )}
                  </div>
                  <div className="tnum mt-1 text-[11px] tracking-wider text-faint">
                    {t.date} · {t.time} · {w.session} · {w.by.toUpperCase()}
                  </div>
                </div>
                <div className="flex shrink-0 gap-4">
                  <span className="tnum text-[13px] text-dim">
                    pH {w.ph.toFixed(1)}
                  </span>
                  {w.ec != null && (
                    <span className="tnum text-[13px] text-dim">
                      EC {w.ec.toFixed(1)}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rise mt-12" style={{ animationDelay: "260ms" }}>
        <h2 className="label-micro">Notes</h2>
        <ul className="mt-4">
          {batch.notes.map((n) => (
            <li key={n.id} className="border-t border-line-soft py-4">
              <p className="text-[15px] leading-relaxed">{n.body}</p>
              <p className="tnum mt-2.5 text-[11px] tracking-wider text-faint">
                {stage(n.stage).label.toUpperCase()} · {n.from} ·{" "}
                {n.at.slice(0, 10)}
                {n.carried && (
                  <span className="text-chloro-deep"> · CARRIED</span>
                )}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rise mt-12" style={{ animationDelay: "320ms" }}>
        <h2 className="label-micro">Batch</h2>
        <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3">
          <Fact label="Sown" value={batch.sownAt.replace("T", " ")} />
          <Fact label="Seed" value={`${batch.seedGrams} g`} />
          <Fact
            label="Soak"
            value={batch.soakHours == null ? "None" : `${batch.soakHours} h`}
          />
          <Fact label="Medium" value={batch.medium} />
          <Fact label="Coco" value={`${batch.cocoGrams} g`} />
          <Fact label="Supplier" value={batch.supplier ?? "—"} />
          <Fact label="Lot" value={batch.lot ?? "—"} />
        </div>
      </section>
    </div>
  );
}
