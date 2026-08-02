import Link from "next/link";
import { notFound } from "next/navigation";
import { findBatch } from "@/lib/mock";
import { stage } from "@/lib/stages";

/**
 * Primaries only — one frame per stage, so the tray reads as a progression.
 * Tapping a stage opens every photo taken during it.
 *
 * Frames render the stage's own light until real photographs replace them.
 */
export default async function TimelinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const batch = findBatch(id);
  if (!batch) notFound();

  const sown = new Date(batch.sownAt);

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 pt-6 pb-16 sm:px-8 sm:pt-10">
      <header className="flex items-center justify-between">
        <Link
          href={`/batch/${batch.batchId}`}
          className="text-[13px] text-faint transition-colors hover:text-dim"
        >
          ← {batch.batchId}
        </Link>
        <span className="label-micro">Timeline</span>
      </header>

      <h1 className="rise mt-10 max-w-[14ch] text-[32px] leading-[1.05] font-medium tracking-[-0.03em] text-balance">
        {batch.variety}
      </h1>

      <div className="mt-9 grid gap-4 sm:grid-cols-2">
        {batch.events.map((event, i) => {
          const s = stage(event.stage);
          const at = new Date(event.at);
          const day =
            Math.floor((at.getTime() - sown.getTime()) / 86_400_000) + 1;

          return (
            <figure
              key={event.stage}
              data-stage={event.stage}
              className="rise card overflow-hidden"
              style={{ animationDelay: `${80 + i * 70}ms` }}
            >
              {/* Photo frame — full-bleed, nothing competing with it */}
              <div
                className="relative aspect-[4/3] w-full"
                style={{
                  background:
                    "radial-gradient(120% 90% at 50% 8%, var(--stage-glow) 0%, transparent 70%), var(--color-surface-2)",
                }}
              >
                <span className="label-micro absolute bottom-3 left-4">
                  Awaiting photo
                </span>
                {event.photos > 1 && (
                  <span className="tnum absolute right-4 bottom-3 text-[11px] text-faint">
                    +{event.photos - 1}
                  </span>
                )}
              </div>

              <figcaption className="flex items-baseline justify-between px-4 py-3.5">
                <span
                  className="text-[14px] font-medium"
                  style={{ color: "var(--stage-accent)" }}
                >
                  {s.label}
                </span>
                <span className="tnum text-[11px] tracking-wider text-faint">
                  DAY {day}
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
