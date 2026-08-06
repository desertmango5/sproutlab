"use client";

import { useState } from "react";

const ADD = "__add__";

/**
 * Remembering pick-list. Native select on purpose — the phone's own picker
 * beats anything custom for one-handed use.
 */
export function PickList({
  options,
  value,
  onChange,
  placeholder = "Choose…",
}: {
  options: string[];
  value: string | null;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const known = value && !options.includes(value) ? [...options, value] : options;

  if (adding) {
    return (
      <div className="flex gap-1.5">
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="New entry"
          className="h-13 flex-1 rounded-xl border border-line bg-surface-2 px-4 text-[15px] text-ink placeholder:text-faint focus:outline-none"
        />
        <button
          type="button"
          onClick={() => {
            const v = draft.trim();
            if (v) onChange(v);
            setDraft("");
            setAdding(false);
          }}
          className="h-13 rounded-xl bg-accent px-5 text-[14px] font-medium text-accent-ink"
        >
          Add
        </button>
      </div>
    );
  }

  return (
    <select
      value={value ?? ""}
      onChange={(e) => {
        if (e.target.value === ADD) setAdding(true);
        else onChange(e.target.value);
      }}
      className={`h-13 w-full appearance-none rounded-xl border border-line-soft bg-surface-2 px-4 text-[15px] focus:border-line focus:outline-none ${
        value ? "text-ink" : "text-faint"
      }`}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {known.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
      <option value={ADD}>+ Add new…</option>
    </select>
  );
}
