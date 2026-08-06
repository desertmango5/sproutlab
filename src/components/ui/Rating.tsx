"use client";

import { useRef } from "react";

const STEPS = 10;

/**
 * 1–10 as an instrument bar, matching the stage-segment language on a tray
 * card. Segments are only ~30px wide on a phone, so the control is drag-first
 * and 44px tall: you slide and read the value, rather than needing to land on
 * one specific segment.
 */
export function Rating({
  value,
  onChange,
  accent = "amber",
}: {
  value: number | null;
  onChange: (v: number) => void;
  accent?: "amber" | "accent";
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const fill =
    accent === "amber" ? "var(--color-amber)" : "var(--color-accent)";

  function valueFromX(clientX: number) {
    const el = trackRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / rect.width;
    return Math.min(STEPS, Math.max(1, Math.ceil(ratio * STEPS)));
  }

  function apply(clientX: number) {
    const next = valueFromX(clientX);
    if (next !== null && next !== value) onChange(next);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-valuemin={1}
        aria-valuemax={STEPS}
        aria-valuenow={value ?? undefined}
        aria-label="Rating out of 10"
        className="flex h-11 cursor-pointer touch-none gap-1 outline-none focus-visible:ring-2 focus-visible:ring-line"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          apply(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 0) apply(e.clientX);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(Math.max(1, (value ?? 1) - 1));
          } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onChange(Math.min(STEPS, (value ?? 0) + 1));
          }
        }}
      >
        {Array.from({ length: STEPS }, (_, i) => i + 1).map((n) => (
          <span
            key={n}
            className="flex-1 rounded-[4px] transition-colors duration-150"
            style={{
              background:
                value !== null && n <= value ? fill : "var(--color-surface-2)",
            }}
          />
        ))}
      </div>

      <div className="flex justify-between">
        <span className="label-micro">1</span>
        <span className="label-micro">{STEPS}</span>
      </div>
    </div>
  );
}
