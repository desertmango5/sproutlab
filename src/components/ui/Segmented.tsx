"use client";

/**
 * Touch-first choice control. Large targets, no hover dependency —
 * this gets used twice a day with wet hands.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  accent = "chloro",
}: {
  options: readonly T[];
  value: T | null;
  onChange: (v: T) => void;
  accent?: "chloro" | "amber";
}) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-1.5">
      {options.map((opt) => {
        const on = opt === value;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            aria-pressed={on}
            className={`h-12 rounded-xl border text-[14px] font-medium transition-colors duration-200 ${
              on
                ? accent === "amber"
                  ? "border-amber/40 bg-amber/12 text-amber"
                  : "border-chloro/40 bg-chloro/12 text-chloro"
                : "border-line-soft bg-surface-2 text-dim hover:border-line"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
