"use client";

/**
 * A measurement you can adjust without precise tapping. The value is the
 * instrument reading, so it's set in mono and dominates the control.
 */
export function Stepper({
  value,
  onChange,
  step = 0.1,
  min = 0,
  max = 14,
  suffix,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
}) {
  const clamp = (n: number) =>
    Math.min(max, Math.max(min, Math.round(n * 10) / 10));

  return (
    <div className="flex items-stretch gap-1.5">
      <button
        type="button"
        onClick={() => onChange(clamp(value - step))}
        aria-label="Decrease"
        className="h-11 w-11 shrink-0 rounded-[10px] border border-line-soft bg-surface-2 text-[16px] text-dim transition-colors hover:border-line active:bg-surface"
      >
        −
      </button>

      <div className="flex flex-1 items-baseline justify-center gap-1.5 rounded-[10px] border border-line-soft bg-surface-2">
        <span className="tnum text-[22px] font-medium text-ink">
          {value.toFixed(1)}
        </span>
        {suffix && <span className="label-micro">{suffix}</span>}
      </div>

      <button
        type="button"
        onClick={() => onChange(clamp(value + step))}
        aria-label="Increase"
        className="h-11 w-11 shrink-0 rounded-[10px] border border-line-soft bg-surface-2 text-[16px] text-dim transition-colors hover:border-line active:bg-surface"
      >
        +
      </button>
    </div>
  );
}
