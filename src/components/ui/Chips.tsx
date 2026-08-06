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
            className={`tnum h-11 min-w-12 rounded-[10px] border px-3.5 text-[14px] transition-colors duration-200 ${
              on
                ? "border-accent/40 bg-accent/12 text-accent"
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
