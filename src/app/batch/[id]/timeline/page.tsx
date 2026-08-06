import Link from "next/link";
import { notFound } from "next/navigation";
import { getBatch, signedPhotoUrls } from "@/lib/db/queries";
import { dayCount } from "@/lib/time";
import { stage } from "@/lib/stages";

/**
 * One frame per stage, so the tray reads as a progression. The primary photo
 * leads; anything else taken during that stage follows as thumbnails.
 */
export default async function TimelinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const batch = await getBatch(id);
  if (!batch) notFound();

  const urls = await signedPhotoUrls(batch.events.flatMap((e) => e.photoPaths));

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 pt-6 pb-16 sm:px-8 sm:pt-10">
      <header className="flex items-center justify-between">
        <Link
          href={`/batch/${batch.batchCode}`}
          className="text-[13px] text-faint transition-colors hover:text-dim"
        >
          ← {batch.batchCode}
        </Link>
        <span className="label-micro">Timeline</span>
      </header>

      <h1 className="rise mt-10 max-w-[14ch] text-[32px] leading-[1.05] font-medium tracking-[-0.03em] text-balance">
        {batch.variety}
      </h1>

      {batch.events.length === 0 ? (
        <p className="mt-9 text-[14px] text-faint">No stages recorded yet.</p>
      ) : (
        <div className="mt-9 grid gap-4 sm:grid-cols-2">
          {batch.events.map((event, i) => {
            const s = stage(event.stage);
            const day = dayCount(batch.sownAt, new Date(event.enteredAt));
            const [primary, ...rest] = event.photoPaths;
            const primaryUrl = primary ? urls[primary] : undefined;

            return (
              <figure
                key={event.stage}
                data-stage={event.stage}
                className="rise card overflow-hidden"
                style={{ animationDelay: `${80 + i * 70}ms` }}
              >
                {/* Framed like a product — nothing competing with the plant */}
                <div
                  className="relative aspect-[4/3] w-full"
                  style={{
                    background:
                      "radial-gradient(120% 90% at 50% 8%, var(--stage-glow) 0%, transparent 70%), var(--color-surface-2)",
                  }}
                >
                  {primaryUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={primaryUrl}
                      alt={`${batch.variety} — ${s.label}, day ${day}`}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <span className="label-micro absolute bottom-3 left-4">
                      Awaiting photo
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

                {rest.length > 0 && (
                  <div className="flex gap-1.5 px-4 pb-4">
                    {rest.map((path) =>
                      urls[path] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={path}
                          src={urls[path]}
                          alt={`${batch.variety} — ${s.label}`}
                          className="h-14 w-14 rounded-md object-cover"
                        />
                      ) : null,
                    )}
                  </div>
                )}
              </figure>
            );
          })}
        </div>
      )}
    </div>
  );
}
