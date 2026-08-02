"use client";

export function Chips({
  options,
  value,
  onChange,
}: {
  options: readonly string[];
  value: string | null;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const on = opt === value;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            aria-pressed={on}
            className={`tnum h-11 min-w-13 rounded-xl border px-3.5 text-[15px] transition-colors duration-200 ${
              on
                ? "border-chloro/40 bg-chloro/12 text-chloro"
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
