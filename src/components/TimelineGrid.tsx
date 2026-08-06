"use client";

import { useCallback, useEffect, useState } from "react";
import type { StageId } from "@/lib/stages";

export type Frame = {
  stage: StageId;
  label: string;
  day: number;
  photos: { path: string; url: string }[];
};

type Shot = {
  url: string;
  stage: StageId;
  label: string;
  day: number;
  /** Position within its own stage, for "2 of 3". */
  indexInStage: number;
  countInStage: number;
};

export function TimelineGrid({
  frames,
  variety,
}: {
  frames: Frame[];
  variety: string;
}) {
  // One flat list, so the viewer can run the whole grow start to finish.
  const shots: Shot[] = frames.flatMap((f) =>
    f.photos.map((p, i) => ({
      url: p.url,
      stage: f.stage,
      label: f.label,
      day: f.day,
      indexInStage: i + 1,
      countInStage: f.photos.length,
    })),
  );

  const [open, setOpen] = useState<number | null>(null);
  const current = open === null ? null : shots[open];

  const move = useCallback(
    (delta: number) =>
      setOpen((i) =>
        i === null ? null : Math.min(shots.length - 1, Math.max(0, i + delta)),
      ),
    [shots.length],
  );

  useEffect(() => {
    if (open === null) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };

    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, move]);

  /** Where each stage starts in the flat list, so a thumbnail knows its index. */
  const offsets = frames.map((_, i) =>
    frames.slice(0, i).reduce((n, f) => n + f.photos.length, 0),
  );

  return (
    <>
      <div className="mt-9 grid gap-4 sm:grid-cols-2">
        {frames.map((frame, i) => {
          const base = offsets[i];
          const [primary, ...rest] = frame.photos;

          return (
            <figure
              key={frame.stage}
              data-stage={frame.stage}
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
                {primary ? (
                  <button
                    type="button"
                    onClick={() => setOpen(base)}
                    aria-label={`View ${frame.label} photo`}
                    className="absolute inset-0 cursor-zoom-in"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={primary.url}
                      alt={`${variety} — ${frame.label}, day ${frame.day}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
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
                  {frame.label}
                </span>
                <span className="tnum text-[11px] tracking-wider text-faint">
                  DAY {frame.day}
                </span>
              </figcaption>

              {rest.length > 0 && (
                <div className="flex flex-wrap gap-2 px-4 pb-4">
                  {rest.map((p, j) => (
                    <button
                      key={p.path}
                      type="button"
                      onClick={() => setOpen(base + j + 1)}
                      aria-label={`View ${frame.label} photo ${j + 2}`}
                      className="h-16 w-16 overflow-hidden rounded-lg border border-line-soft transition-colors hover:border-line"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.url}
                        alt={`${variety} — ${frame.label}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </figure>
          );
        })}
      </div>

      {current && (
        <PhotoViewer
          shot={current}
          variety={variety}
          position={(open ?? 0) + 1}
          total={shots.length}
          onClose={() => setOpen(null)}
          onMove={move}
        />
      )}
    </>
  );
}

function PhotoViewer({
  shot,
  variety,
  position,
  total,
  onClose,
  onMove,
}: {
  shot: Shot;
  variety: string;
  position: number;
  total: number;
  onClose: () => void;
  onMove: (delta: number) => void;
}) {
  const [startX, setStartX] = useState<number | null>(null);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${variety}, ${shot.label}`}
      onPointerDown={(e) => setStartX(e.clientX)}
      onPointerUp={(e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 50) onMove(dx < 0 ? 1 : -1);
        setStartX(null);
      }}
    >
      <div className="safe-b flex items-center justify-between px-5 pt-5">
        <div>
          <div className="text-[15px] font-medium text-ink">{shot.label}</div>
          <div className="tnum mt-1 text-[12px] text-faint">
            DAY {shot.day}
            {shot.countInStage > 1 &&
              ` · ${shot.indexInStage} of ${shot.countInStage}`}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo"
          className="-mr-2 h-11 w-11 text-[20px] leading-none text-dim transition-colors hover:text-ink"
        >
          ✕
        </button>
      </div>

      {/* Tapping the backdrop closes; tapping the photo does not. */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close photo"
        className="flex flex-1 cursor-zoom-out items-center justify-center px-4 py-4"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={shot.url}
          alt={`${variety} — ${shot.label}, day ${shot.day}`}
          onClick={(e) => e.stopPropagation()}
          className="max-h-full max-w-full cursor-default rounded-lg object-contain"
        />
      </button>

      <div className="safe-b flex items-center justify-between px-5 pb-5">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={position === 1}
          aria-label="Previous photo"
          className="h-11 w-11 rounded-lg text-[18px] text-dim transition-colors hover:text-ink disabled:opacity-25"
        >
          ←
        </button>
        <span className="tnum text-[12px] text-faint">
          {position} / {total}
        </span>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={position === total}
          aria-label="Next photo"
          className="h-11 w-11 rounded-lg text-[18px] text-dim transition-colors hover:text-ink disabled:opacity-25"
        >
          →
        </button>
      </div>
    </div>
  );
}
