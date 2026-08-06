import Link from "next/link";
import { notFound } from "next/navigation";
import { TimelineGrid, type Frame } from "@/components/TimelineGrid";
import { getBatch, signedPhotoUrls } from "@/lib/db/queries";
import { dayCount } from "@/lib/time";
import { stage } from "@/lib/stages";

/**
 * One frame per stage, so the tray reads as a progression. The primary photo
 * leads; anything else from that stage follows as thumbnails. Tapping any of
 * them opens the viewer, which runs the whole grow start to finish.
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

  const frames: Frame[] = batch.events.map((event) => ({
    stage: event.stage,
    label: stage(event.stage).label,
    day: dayCount(batch.sownAt, new Date(event.enteredAt)),
    photos: event.photoPaths
      .filter((path) => urls[path])
      .map((path) => ({ path, url: urls[path] })),
  }));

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

      {frames.length === 0 ? (
        <p className="mt-9 text-[14px] text-faint">No stages recorded yet.</p>
      ) : (
        <TimelineGrid frames={frames} variety={batch.variety} />
      )}
    </div>
  );
}
