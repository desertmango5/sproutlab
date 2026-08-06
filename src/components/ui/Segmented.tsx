"use client";

/**
 * Touch-first choice control. Held at 44px rather than the 40px in the
 * refresh spec — this is the control tapped twice a day at the shelf, and
 * 44px is the floor both iOS and Android specify.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  accent = "accent",
}: {
  options: readonly T[];
  value: T | null;
  onChange: (v: T) => void;
  accent?: "accent" | "amber";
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
            className={`h-11 rounded-[10px] border text-[13px] font-medium transition-colors duration-200 ${
              on
                ? accent === "amber"
                  ? "border-amber/40 bg-amber/12 text-amber"
                  : "border-accent/40 bg-accent/12 text-accent"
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
