"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Field } from "@/components/ui/Field";
import { Rating } from "@/components/ui/Rating";
import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { uploadPhotos } from "@/lib/photos";
import { logHarvest } from "@/app/batch/[id]/harvest/actions";
import type { Batch } from "@/lib/db/types";

function Readout({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5 border-t border-line-soft pt-3.5">
      <span className="label-micro">{label}</span>
      <span className={`tnum text-[17px] ${accent ? "text-amber" : "text-ink"}`}>
        {value}
      </span>
    </div>
  );
}

export function HarvestFlow({ batch }: { batch: Batch }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [grams, setGrams] = useState("");
  const [overall, setOverall] = useState<number | null>(null);
  const [flavor, setFlavor] = useState<number | null>(null);
  const [impressions, setImpressions] = useState("");
  const [lesson, setLesson] = useState("");
  const [carry, setCarry] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const weight = Number.parseFloat(grams);
  const ready = Number.isFinite(weight) && weight > 0;

  const totalCost = (batch.seedCost ?? 0) + (batch.mediumCost ?? 0);
  const hasCost = batch.seedCost !== null || batch.mediumCost !== null;
  const perGram = ready && hasCost ? totalCost / weight : null;
  const multiple = ready ? weight / batch.seedGrams : 0;

  async function submit() {
    setSaving(true);
    setError(null);

    try {
      const uploaded = await uploadPhotos(files, batch.id, "harvest");

      const result = await logHarvest({
        batchId: batch.id,
        varietyId: batch.varietyId,
        methodId: batch.methodId,
        grams: weight,
        overall,
        flavor,
        impressions,
        lesson,
        carry,
        photoPaths: uploaded.map((u) => u.path),
      });

      if (result.error) {
        setError(result.error);
        return;
      }

      setStep(2);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      data-stage="harvest"
      className="mx-auto w-full max-w-[560px] px-5 pt-6 pb-10 sm:px-8"
    >
      <header className="flex items-center justify-between">
        <span className="label-micro">Harvest · Tray {batch.tray}</span>
        <Link
          href={`/batch/${batch.batchCode}`}
          aria-label="Cancel harvest"
          className="text-[18px] leading-none text-faint transition-colors hover:text-dim"
        >
          ✕
        </Link>
      </header>

      <div className="pt-10">
        {/* The photo comes first. After the cut there is nothing to photograph. */}
        {step === 0 && (
          <section className="rise">
            <h1 className="text-[32px] leading-[1.08] font-medium tracking-[-0.03em] text-balance">
              Before you cut
            </h1>
            <p className="mt-3.5 max-w-[34ch] text-[15px] leading-relaxed text-dim">
              {`A photo of ${batch.variety} as it stands. Once the tray’s cut, this shot is gone.`}
            </p>

            <div className="mt-9">
              <PhotoPicker files={files} onChange={setFiles} accent="amber" />
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="rise">
            <h1 className="text-[32px] leading-[1.08] font-medium tracking-[-0.03em]">
              {batch.variety}
            </h1>
            <p className="tnum mt-3 text-[14px] text-dim">
              Day {batch.day} · {batch.seedGrams} g seed
            </p>

            <div className="mt-10 flex flex-col gap-8">
              <Field label="Harvest weight">
                {/* Number and unit sit together — the input is sized to its
                    content rather than stretching the unit to the far edge. */}
                <div className="flex h-16 items-center rounded-xl border border-line-soft bg-surface-2 px-5 focus-within:border-line">
                  <div className="flex items-baseline gap-2">
                    <input
                      autoFocus
                      value={grams}
                      onChange={(e) => setGrams(e.target.value)}
                      inputMode="decimal"
                      placeholder="0"
                      style={{ width: `${Math.max(1, grams.length)}ch` }}
                      className="tnum bg-transparent text-[28px] font-medium text-ink placeholder:text-faint focus:outline-none"
                    />
                    <span className="label-micro">g</span>
                  </div>
                </div>
                {ready && (
                  <p className="tnum text-[12px] text-faint">
                    {multiple.toFixed(1)}× seed weight
                  </p>
                )}
              </Field>

              <Field
                label="Overall"
                hint={
                  <span className="tnum text-[13px] text-amber">
                    {overall === null ? "—" : `${overall}/10`}
                  </span>
                }
              >
                <Rating value={overall} onChange={setOverall} />
              </Field>

              <Field
                label="Flavor"
                hint={
                  <span className="tnum text-[13px] text-amber">
                    {flavor === null ? "—" : `${flavor}/10`}
                  </span>
                }
              >
                <Rating value={flavor} onChange={setFlavor} />
              </Field>

              <Field label="Impressions" hint="optional">
                <textarea
                  value={impressions}
                  onChange={(e) => setImpressions(e.target.value)}
                  rows={3}
                  placeholder="How did it come out?"
                  className="w-full resize-none rounded-xl border border-line-soft bg-surface-2 p-4 text-[15px] leading-relaxed text-ink placeholder:text-faint focus:border-line focus:outline-none"
                />
              </Field>

              <Field label="Next time" hint="optional">
                <textarea
                  value={lesson}
                  onChange={(e) => setLesson(e.target.value)}
                  rows={3}
                  placeholder="What we'd do differently…"
                  className="w-full resize-none rounded-xl border border-line-soft bg-surface-2 p-4 text-[15px] leading-relaxed text-ink placeholder:text-faint focus:border-line focus:outline-none"
                />
                {lesson.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCarry((c) => !c)}
                    className="flex items-center gap-3 self-start py-1 text-left"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] transition-colors ${
                        carry
                          ? "border-amber bg-amber text-[#20160a]"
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
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="rise">
            <div className="text-[44px] leading-none text-amber">✓</div>
            <h1 className="mt-6 text-[32px] leading-[1.08] font-medium tracking-[-0.03em] text-balance">
              {batch.variety} harvested
            </h1>
            <p className="mt-3 text-[14px] text-dim">
              Tray {batch.tray} is now open.
            </p>

            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-5">
              <Readout label="Weight" value={`${weight.toFixed(1)} g`} accent />
              <Readout label="Yield" value={`${multiple.toFixed(1)}× seed`} />
              <Readout label="Days" value={String(batch.day)} />
              <Readout label="Overall" value={overall ? `${overall}/10` : "—"} />
              <Readout label="Flavor" value={flavor ? `${flavor}/10` : "—"} />
              <Readout
                label="Cost"
                value={perGram === null ? "—" : `$${perGram.toFixed(3)}/g`}
              />
            </div>

            {carry && lesson.trim().length > 0 && (
              <p className="mt-9 rounded-xl border border-line-soft bg-surface p-4 text-[14px] leading-relaxed text-dim">
                Saved for next time you grow {batch.variety}.
              </p>
            )}
          </section>
        )}
      </div>

      {error && (
        <p className="mt-6 rounded-xl border border-alert/30 bg-alert/8 p-4 text-[13px] text-alert">
          {error}
        </p>
      )}

      <footer className="safe-b sticky bottom-0 mt-9 bg-bg pt-4">
        {step === 0 && (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="h-[46px] w-full rounded-xl bg-amber text-[14px] font-medium text-[#20160a] transition-opacity hover:opacity-90"
          >
            {files.length > 0 ? "Continue" : "Skip photo"}
          </button>
        )}

        {step === 1 && (
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setStep(0)}
              disabled={saving}
              className="h-[46px] rounded-xl border border-line-soft px-6 text-[14px] text-dim transition-colors hover:border-line disabled:opacity-50"
            >
              Back
            </button>
            <button
              type="button"
              disabled={!ready || saving}
              onClick={submit}
              className="h-[46px] flex-1 rounded-xl bg-amber text-[14px] font-medium text-[#20160a] transition-opacity hover:opacity-90 disabled:bg-surface-2 disabled:text-faint"
            >
              {saving ? "Saving…" : "Log harvest"}
            </button>
          </div>
        )}

        {step === 2 && (
          <Link
            href="/"
            className="flex h-[46px] items-center justify-center rounded-xl bg-amber text-[14px] font-medium text-[#20160a] transition-opacity hover:opacity-90"
          >
            Back to dashboard
          </Link>
        )}
      </footer>
    </div>
  );
}
