"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Segmented } from "@/components/ui/Segmented";
import { Stepper } from "@/components/ui/Stepper";
import { Chips } from "@/components/ui/Chips";
import { Field } from "@/components/ui/Field";
import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { uploadPhotos } from "@/lib/photos";
import { saveCheckIn, type TrayEntryPayload } from "@/app/check-in/actions";
import type { Batch, Person, SessionId } from "@/lib/db/types";
import { STAGES, stage, type StageId } from "@/lib/stages";

const METHODS = ["Mist", "Bottom-fill", "Both"] as const;
const SOLUTIONS = ["Plain", "Nutrient"] as const;
const PEOPLE: readonly Person[] = ["Michael", "Kelly"];

const CUP_FRACTIONS = [
  "¼", "½", "¾", "1", "1¼", "1½", "1¾", "2", "2½", "3",
] as const;

type TrayEntry = {
  method: (typeof METHODS)[number] | null;
  solution: (typeof SOLUTIONS)[number];
  ph: number;
  ec: number;
  cups: string | null;
  files: File[];
  note: string;
  carry: boolean;
  skipped: boolean;
  advanceTo: StageId | null;
};

const blank: TrayEntry = {
  method: null,
  solution: "Plain",
  ph: 6.3,
  ec: 1.2,
  cups: null,
  files: [],
  note: "",
  carry: false,
  skipped: false,
  advanceTo: null,
};

export function CheckInFlow({
  batches,
  session,
}: {
  batches: Batch[];
  session: SessionId;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [who, setWho] = useState<Person>("Michael");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<Record<string, TrayEntry>>(
    Object.fromEntries(batches.map((b) => [b.id, { ...blank }])),
  );

  const total = batches.length + 1; // who + one per tray
  const done = step > batches.length;

  const patch = (id: string, p: Partial<TrayEntry>) =>
    setEntries((e) => ({ ...e, [id]: { ...e[id], ...p } }));

  async function finish() {
    setSaving(true);
    setError(null);

    try {
      const trays: TrayEntryPayload[] = [];

      for (const batch of batches) {
        const entry = entries[batch.id];
        const uploaded = await uploadPhotos(
          entry.files,
          batch.id,
          batch.stage,
        );

        trays.push({
          batchId: batch.id,
          varietyId: batch.varietyId,
          methodId: batch.methodId,
          stage: batch.stage,
          method: entry.method,
          solution: entry.solution,
          ph: entry.ph,
          ec: entry.ec,
          cups: entry.cups,
          note: entry.note,
          carry: entry.carry,
          photoPaths: uploaded.map((u) => u.path),
          advanceTo: entry.advanceTo,
        });
      }

      const result = await saveCheckIn({ person: who, session, trays });
      if (result.error) {
        setError(result.error);
        return;
      }

      setStep(batches.length + 1);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-app w-full max-w-[560px] flex-col px-5 pt-6 pb-10 sm:px-8">
      {/* Progress */}
      <header className="flex items-center justify-between">
        <span className="label-micro">{session} check-in</span>
        <div className="flex items-center gap-3">
          <div className="flex gap-1" aria-hidden>
            {Array.from({ length: total }).map((_, i) => (
              <span
                key={i}
                className="h-1 w-6 rounded-full transition-colors duration-300"
                style={{
                  background:
                    i <= step ? "var(--color-chloro)" : "var(--color-line)",
                }}
              />
            ))}
          </div>
          <Link
            href="/"
            aria-label="Close check-in"
            className="text-[18px] leading-none text-faint transition-colors hover:text-dim"
          >
            ✕
          </Link>
        </div>
      </header>

      <div className="flex-1 pt-10">
        {step === 0 && (
          <section className="rise">
            <h1 className="text-[30px] leading-[1.1] font-medium tracking-[-0.025em]">
              Who&rsquo;s doing this one?
            </h1>
            <p className="mt-3 text-[14px] text-dim">
              {batches.length} tray{batches.length === 1 ? "" : "s"} to check.
            </p>
            <div className="mt-8">
              <Segmented options={PEOPLE} value={who} onChange={setWho} />
            </div>
          </section>
        )}

        {batches.map((batch, i) =>
          step === i + 1 ? (
            <TrayStep
              key={batch.id}
              batch={batch}
              entry={entries[batch.id]}
              onChange={(p) => patch(batch.id, p)}
            />
          ) : null,
        )}

        {done && (
          <section className="rise pt-10 text-center">
            <div className="text-[44px] leading-none text-chloro">✓</div>
            <h1 className="mt-6 text-[30px] leading-[1.1] font-medium tracking-[-0.025em]">
              {session} check-in logged
            </h1>
            <p className="mt-3 text-[14px] text-dim">
              {batches.length} tray{batches.length === 1 ? "" : "s"} · {who}
            </p>
          </section>
        )}
      </div>

      {error && (
        <p className="mt-6 rounded-xl border border-alert/30 bg-alert/8 p-4 text-[13px] text-alert">
          {error}
        </p>
      )}

      {/* Advance */}
      <footer className="safe-b sticky bottom-0 mt-10 bg-bg pt-4">
        {done ? (
          <Link
            href="/"
            className="flex h-14 items-center justify-center rounded-2xl bg-chloro text-[15px] font-medium text-[#06210a] transition-opacity hover:opacity-90"
          >
            Back to dashboard
          </Link>
        ) : (
          <div className="flex gap-2.5">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                disabled={saving}
                className="h-14 rounded-2xl border border-line-soft px-6 text-[15px] text-dim transition-colors hover:border-line disabled:opacity-50"
              >
                Back
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                step === batches.length ? finish() : setStep((s) => s + 1)
              }
              className="h-14 flex-1 rounded-2xl bg-chloro text-[15px] font-medium text-[#06210a] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving
                ? "Saving…"
                : step === batches.length
                  ? "Finish"
                  : "Next"}
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}

function TrayStep({
  batch,
  entry,
  onChange,
}: {
  batch: Batch;
  entry: TrayEntry;
  onChange: (p: Partial<TrayEntry>) => void;
}) {
  const current = stage(batch.stage);
  const next = STAGES.find((s) => s.order === current.order + 1);
  const [notesOpen, setNotesOpen] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  const stageNotes = batch.notes.filter(
    (n) => n.carryForward && (n.stage === batch.stage || n.stage === null),
  );
  const wetsTray = entry.method === "Bottom-fill" || entry.method === "Both";
  const stagePhotos =
    batch.events.find((e) => e.stage === batch.stage)?.photos ?? 0;

  return (
    <section className="rise" data-stage={batch.stage}>
      <div className="flex items-baseline justify-between">
        <span className="label-micro">Tray {batch.tray}</span>
        <span className="tnum text-[11px] tracking-wider text-faint">
          {batch.batchCode}
        </span>
      </div>

      <h1 className="mt-4 text-[30px] leading-[1.08] font-medium tracking-[-0.025em] text-balance">
        {batch.variety}
      </h1>

      <div className="mt-3 flex items-center gap-2.5">
        <span
          className="text-[14px] font-medium"
          style={{ color: "var(--stage-accent)" }}
        >
          {current.label}
        </span>
        <span className="text-faint">·</span>
        <span className="tnum text-[13px] text-dim">Day {batch.day}</span>
      </div>

      {/* Carried knowledge, collapsed until wanted */}
      {stageNotes.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-xl border border-line-soft bg-surface">
          <button
            type="button"
            onClick={() => setNotesOpen((o) => !o)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left"
          >
            <span className="text-[13px] text-dim">
              Notes available
              <span className="tnum ml-2 text-faint">{stageNotes.length}</span>
            </span>
            <span className="text-[12px] text-faint">
              {notesOpen ? "Hide" : "Show"}
            </span>
          </button>
          {notesOpen && (
            <ul className="border-t border-line-soft">
              {stageNotes.map((n) => (
                <li
                  key={n.id}
                  className="border-b border-line-soft px-4 py-3.5 last:border-b-0"
                >
                  <p className="text-[14px] leading-relaxed text-ink">
                    {n.body}
                  </p>
                  <p className="tnum mt-2 text-[11px] text-faint">
                    {n.fromBatch ? `${n.fromBatch} · ` : ""}
                    {n.createdAt.slice(0, 10)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-9 flex flex-col gap-7">
        <Field label="Watering" hint={entry.skipped ? "skipped" : undefined}>
          <Segmented
            options={METHODS}
            value={entry.method}
            onChange={(v) => onChange({ method: v, skipped: false })}
          />
          <button
            type="button"
            onClick={() =>
              onChange({ skipped: !entry.skipped, method: null, cups: null })
            }
            className="self-start text-[13px] text-faint transition-colors hover:text-dim"
          >
            {entry.skipped ? "Actually, I watered" : "Nothing to log"}
          </button>
        </Field>

        {entry.method && (
          <>
            <Field label="Solution">
              <Segmented
                options={SOLUTIONS}
                value={entry.solution}
                onChange={(v) => onChange({ solution: v })}
              />
            </Field>

            {wetsTray && (
              <Field label="Amount" hint="cups">
                <Chips
                  options={CUP_FRACTIONS}
                  value={entry.cups}
                  onChange={(v) => onChange({ cups: v })}
                />
              </Field>
            )}

            <Field label="pH">
              <Stepper
                value={entry.ph}
                onChange={(v) => onChange({ ph: v })}
                max={9}
              />
            </Field>

            {entry.solution === "Nutrient" && (
              <Field label="EC" hint="nutrients added">
                <Stepper
                  value={entry.ec}
                  onChange={(v) => onChange({ ec: v })}
                  max={5}
                />
              </Field>
            )}
          </>
        )}

        <Field label="Photo">
          <PhotoPicker
            files={entry.files}
            onChange={(files) => onChange({ files })}
          />
        </Field>

        <Field label="Note" hint="optional">
          <textarea
            value={entry.note}
            onChange={(e) => onChange({ note: e.target.value })}
            rows={3}
            placeholder="Anything worth remembering…"
            className="w-full resize-none rounded-xl border border-line-soft bg-surface-2 p-4 text-[15px] leading-relaxed text-ink placeholder:text-faint focus:border-line focus:outline-none"
          />
          {entry.note.trim().length > 0 && (
            <button
              type="button"
              onClick={() => onChange({ carry: !entry.carry })}
              className="flex items-center gap-3 self-start py-1 text-left"
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] transition-colors ${
                  entry.carry
                    ? "border-chloro bg-chloro text-[#06210a]"
                    : "border-line text-transparent"
                }`}
              >
                ✓
              </span>
              <span className="text-[13px] text-dim">
                Show next time I grow {batch.variety}
              </span>
            </button>
          )}
        </Field>

        {/* Stage advance lives here because this is when you'd notice */}
        {next && (
          <div className="border-t border-line-soft pt-7">
            {entry.advanceTo ? (
              <div className="flex items-center justify-between">
                <span className="text-[14px] text-chloro">
                  Moving to {stage(entry.advanceTo).label} on save
                </span>
                <button
                  type="button"
                  onClick={() => onChange({ advanceTo: null })}
                  className="text-[13px] text-faint transition-colors hover:text-dim"
                >
                  Undo
                </button>
              </div>
            ) : next.id === "harvest" ? (
              /* Harvest isn't a stage flip — it's a form, and the photo
                 has to happen before the cut. */
              <Link
                href={`/batch/${batch.batchCode}/harvest`}
                className="flex w-full items-center justify-between"
              >
                <span className="text-[14px] text-dim">Ready to harvest?</span>
                <span className="text-[14px] text-amber">Harvest →</span>
              </Link>
            ) : !advancing ? (
              <button
                type="button"
                onClick={() => setAdvancing(true)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="text-[14px] text-dim">
                  Ready for {next.label}?
                </span>
                <span className="text-[14px] text-faint">Advance →</span>
              </button>
            ) : (
              <div className="rounded-xl border border-amber/30 bg-amber/8 p-4">
                {stagePhotos + entry.files.length === 0 ? (
                  <>
                    <p className="text-[14px] leading-relaxed text-ink">
                      No photo for {current.label} yet. Add one before moving
                      on?
                    </p>
                    <div className="mt-4 flex gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAdvancing(false)}
                        className="h-11 flex-1 rounded-xl bg-amber text-[14px] font-medium text-[#20160a]"
                      >
                        Let me add one
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onChange({ advanceTo: next.id });
                          setAdvancing(false);
                        }}
                        className="h-11 rounded-xl border border-line px-4 text-[14px] text-dim"
                      >
                        Continue anyway
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-[14px] text-ink">
                      Move to {next.label}?
                    </p>
                    <div className="mt-4 flex gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onChange({ advanceTo: next.id });
                          setAdvancing(false);
                        }}
                        className="h-11 flex-1 rounded-xl bg-chloro text-[14px] font-medium text-[#06210a]"
                      >
                        Yes, advance
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdvancing(false)}
                        className="h-11 rounded-xl border border-line px-4 text-[14px] text-dim"
                      >
                        Not yet
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
