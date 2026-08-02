"use client";

/**
 * 1–10, laid out 5 across so every target stays thumb-sized on a phone.
 * A slider would be faster and less honest — these are judgments, not sweeps.
 */
export function Rating({
  value,
  onChange,
  accent = "amber",
}: {
  value: number | null;
  onChange: (v: number) => void;
  accent?: "amber" | "chloro";
}) {
  const on =
    accent === "amber"
      ? "border-amber/45 bg-amber/14 text-amber"
      : "border-chloro/45 bg-chloro/14 text-chloro";

  return (
    <div className="grid grid-cols-5 gap-1.5">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-pressed={value === n}
          className={`tnum h-13 rounded-xl border text-[15px] transition-colors duration-150 ${
            value === n
              ? on
              : "border-line-soft bg-surface-2 text-dim hover:border-line"
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
