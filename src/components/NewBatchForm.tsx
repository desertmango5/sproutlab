"use client";

import { useState } from "react";
import Link from "next/link";
import { Field } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { PickList } from "@/components/ui/PickList";
import { createBatch } from "@/app/batch/new/actions";
import type { Note } from "@/lib/db/types";
import { stage } from "@/lib/stages";

const TRAYS = ["A", "B"] as const;
const SOAKED = ["No", "Yes"] as const;

function NumberInput({
  value,
  onChange,
  suffix,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
  placeholder?: string;
}) {
  return (
    <div className="flex h-13 items-center rounded-xl border border-line-soft bg-surface-2 px-4 focus-within:border-line">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode="decimal"
        placeholder={placeholder}
        className="tnum w-full bg-transparent text-[16px] text-ink placeholder:text-faint focus:outline-none"
      />
      {suffix && <span className="label-micro ml-2 shrink-0">{suffix}</span>}
    </div>
  );
}

export function NewBatchForm({
  tray,
  varieties,
  mediums,
  suggestedCode,
  notesByVariety,
  takenTrays,
}: {
  tray: "A" | "B";
  varieties: string[];
  mediums: string[];
  suggestedCode: string;
  notesByVariety: Record<string, Note[]>;
  takenTrays: ("A" | "B")[];
}) {
  const now = new Date();
  const [trayId, setTrayId] = useState<"A" | "B">(tray);
  const [variety, setVariety] = useState<string | null>(null);
  const [medium, setMedium] = useState<string | null>(
    mediums.includes("Coco fiber") ? "Coco fiber" : null,
  );
  const [seed, setSeed] = useState("");
  const [mediumGrams, setMediumGrams] = useState("");
  const [soaked, setSoaked] = useState<(typeof SOAKED)[number]>("No");
  const [soakHours, setSoakHours] = useState("");
  const [date, setDate] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`,
  );
  const [time, setTime] = useState(now.toTimeString().slice(0, 5)); // 24-hour
  const [batchCode, setBatchCode] = useState(suggestedCode);
  const [notesOpen, setNotesOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const notes = variety ? (notesByVariety[variety] ?? []) : [];
  const trayTaken = takenTrays.includes(trayId);
  const seedGrams = Number.parseFloat(seed);
  const ready =
    Boolean(variety) &&
    Number.isFinite(seedGrams) &&
    seedGrams > 0 &&
    Boolean(batchCode.trim()) &&
    !trayTaken;

  async function submit() {
    if (!variety) return;
    setSaving(true);
    setError(null);

    const result = await createBatch({
      batchCode: batchCode.trim(),
      tray: trayId,
      varietyName: variety,
      mediumName: medium,
      sownAt: `${date}T${time}`,
      seedGrams,
      mediumGrams: Number.parseFloat(mediumGrams) || null,
      soaked: soaked === "Yes",
      soakHours: Number.parseFloat(soakHours) || null,
    });

    // A successful create redirects, so reaching here means it failed.
    if (result?.error) {
      setError(result.error);
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[560px] px-5 pt-6 pb-10 sm:px-8 sm:pt-10">
      <header className="flex items-center justify-between">
        <Link
          href="/"
          className="text-[13px] text-faint transition-colors hover:text-dim"
        >
          ← Dashboard
        </Link>
        <span className="label-micro">New batch</span>
      </header>

      <h1 className="rise mt-10 text-[32px] leading-[1.05] font-medium tracking-[-0.03em]">
        Sow a tray
      </h1>

      <div className="mt-10 flex flex-col gap-7">
        <Field label="Variety">
          <PickList
            options={varieties}
            value={variety}
            onChange={setVariety}
            placeholder="Choose a variety…"
          />
        </Field>

        {/* What we learned last time, before anything gets decided */}
        {notes.length > 0 && (
          <div className="-mt-3 overflow-hidden rounded-xl border border-line-soft bg-surface">
            <button
              type="button"
              onClick={() => setNotesOpen((o) => !o)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left"
            >
              <span className="text-[13px] text-dim">
                Notes available
                <span className="tnum ml-2 text-faint">{notes.length}</span>
              </span>
              <span className="text-[12px] text-faint">
                {notesOpen ? "Hide" : "Show"}
              </span>
            </button>
            {notesOpen && (
              <ul className="border-t border-line-soft">
                {notes.map((n) => (
                  <li
                    key={n.id}
                    className="border-b border-line-soft px-4 py-3.5 last:border-b-0"
                  >
                    <p className="text-[14px] leading-relaxed">{n.body}</p>
                    <p className="tnum mt-2 text-[11px] tracking-wider text-faint">
                      {(n.stage ? stage(n.stage).label : "General").toUpperCase()}
                      {n.fromBatch && ` · ${n.fromBatch}`} ·{" "}
                      {n.createdAt.slice(0, 10)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <Field
          label="Tray"
          hint={trayTaken ? "already in use" : undefined}
        >
          <Segmented options={TRAYS} value={trayId} onChange={setTrayId} />
        </Field>

        <Field label="Tray ID" hint="suggested">
          <NumberInput value={batchCode} onChange={setBatchCode} />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Date">
            <div className="flex h-13 items-center rounded-xl border border-line-soft bg-surface-2 px-4 focus-within:border-line">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="tnum w-full bg-transparent text-[15px] text-ink focus:outline-none"
              />
            </div>
          </Field>
          <Field label="Time" hint="24 h">
            <div className="flex h-13 items-center rounded-xl border border-line-soft bg-surface-2 px-4 focus-within:border-line">
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="tnum w-full bg-transparent text-[15px] text-ink focus:outline-none"
              />
            </div>
          </Field>
        </div>

        <Field label="Seed weight">
          <NumberInput
            value={seed}
            onChange={setSeed}
            suffix="g"
            placeholder="0"
          />
        </Field>

        <Field label="Soaked">
          <Segmented options={SOAKED} value={soaked} onChange={setSoaked} />
          {soaked === "Yes" && (
            <NumberInput
              value={soakHours}
              onChange={setSoakHours}
              suffix="hours"
              placeholder="0"
            />
          )}
        </Field>

        <Field label="Growing medium">
          <PickList options={mediums} value={medium} onChange={setMedium} />
        </Field>

        <Field label="Medium weight" hint="dry">
          <NumberInput
            value={mediumGrams}
            onChange={setMediumGrams}
            suffix="g"
            placeholder="0"
          />
        </Field>
      </div>

      {error && (
        <p className="mt-6 rounded-xl border border-alert/30 bg-alert/8 p-4 text-[13px] text-alert">
          {error}
        </p>
      )}

      <div className="safe-b sticky bottom-0 mt-9 bg-bg pt-4">
        <button
          type="button"
          disabled={!ready || saving}
          onClick={submit}
          className="h-[46px] w-full rounded-xl bg-accent text-[14px] font-medium text-accent-ink transition-opacity hover:opacity-90 disabled:bg-surface-2 disabled:text-faint"
        >
          {saving
            ? "Sowing…"
            : trayTaken
              ? `Tray ${trayId} is in use`
              : `Sow tray ${trayId}`}
        </button>
      </div>
    </div>
  );
}
