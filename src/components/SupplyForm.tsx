"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { PickList } from "@/components/ui/PickList";
import { createPurchase } from "@/app/supplies/actions";

const KINDS = ["Seed", "Medium", "Other"] as const;
type Kind = (typeof KINDS)[number];

const KIND_VALUE = { Seed: "seed", Medium: "medium", Other: "other" } as const;

function TextInput({
  value,
  onChange,
  placeholder,
  prefix,
  suffix,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <div className="flex h-13 items-center rounded-xl border border-line-soft bg-surface-2 px-4 focus-within:border-line">
      {prefix && <span className="label-micro mr-2 shrink-0">{prefix}</span>}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="tnum w-full bg-transparent text-[16px] text-ink placeholder:text-faint focus:outline-none"
      />
      {suffix && <span className="label-micro ml-2 shrink-0">{suffix}</span>}
    </div>
  );
}

export function SupplyForm({
  varieties,
  mediums,
  suppliers,
}: {
  varieties: string[];
  mediums: string[];
  suppliers: string[];
}) {
  const router = useRouter();
  const now = new Date();

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("Seed");
  const [what, setWhat] = useState<string | null>(null);
  const [otherLabel, setOtherLabel] = useState("");
  const [supplier, setSupplier] = useState<string | null>(null);
  const [lot, setLot] = useState("");
  const [grams, setGrams] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const label = kind === "Other" ? otherLabel.trim() : (what ?? "");
  const gramsNum = Number.parseFloat(grams);
  const priceNum = Number.parseFloat(price);
  const ready = Boolean(label) && Number.isFinite(priceNum) && priceNum >= 0;

  const perGram =
    Number.isFinite(gramsNum) && gramsNum > 0 && Number.isFinite(priceNum)
      ? priceNum / gramsNum
      : null;

  function reset() {
    setWhat(null);
    setOtherLabel("");
    setLot("");
    setGrams("");
    setPrice("");
  }

  async function submit() {
    setSaving(true);
    setError(null);
    setResult(null);

    const res = await createPurchase({
      kind: KIND_VALUE[kind],
      what: label,
      supplierName: supplier,
      lot: lot.trim() || null,
      grams: Number.isFinite(gramsNum) && gramsNum > 0 ? gramsNum : null,
      price: priceNum,
      purchasedOn: date,
    });

    setSaving(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setResult(
      res.backfilled
        ? `Logged. Cost filled in for ${res.backfilled} batch${res.backfilled === 1 ? "" : "es"}.`
        : "Logged.",
    );
    reset();
    router.refresh();
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-13 w-full rounded-2xl border border-line-soft text-[14px] text-dim transition-colors hover:border-line"
      >
        Log a purchase
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-line-soft bg-surface p-5 sm:p-6">
      <div className="flex items-baseline justify-between">
        <span className="label-micro">New purchase</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-[13px] text-faint transition-colors hover:text-dim"
        >
          Close
        </button>
      </div>

      <div className="mt-6 flex flex-col gap-6">
        <Field label="Kind">
          <Segmented
            options={KINDS}
            value={kind}
            onChange={(k) => {
              setKind(k);
              setWhat(null);
            }}
          />
        </Field>

        <Field label={kind === "Other" ? "What" : "Item"}>
          {kind === "Seed" ? (
            <PickList
              options={varieties}
              value={what}
              onChange={setWhat}
              placeholder="Choose a variety…"
            />
          ) : kind === "Medium" ? (
            <PickList
              options={mediums}
              value={what}
              onChange={setWhat}
              placeholder="Choose a medium…"
            />
          ) : (
            <TextInput
              value={otherLabel}
              onChange={setOtherLabel}
              placeholder="pH meter, trays…"
            />
          )}
        </Field>

        <Field label="Supplier" hint="optional">
          <PickList
            options={suppliers}
            value={supplier}
            onChange={setSupplier}
          />
        </Field>

        {kind === "Seed" && (
          <Field label="Lot" hint="optional">
            <TextInput value={lot} onChange={setLot} placeholder="—" />
          </Field>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Amount"
            hint={kind === "Other" ? "optional" : "for cost per gram"}
          >
            <TextInput
              value={grams}
              onChange={setGrams}
              suffix="g"
              placeholder="0"
            />
          </Field>
          <Field label="Price">
            <TextInput
              value={price}
              onChange={setPrice}
              prefix="$"
              placeholder="0.00"
            />
          </Field>
        </div>

        {perGram !== null && (
          <p className="tnum -mt-2 text-[12px] text-faint">
            ${perGram.toFixed(4)} per gram
          </p>
        )}

        <Field label="Purchased">
          <div className="flex h-13 items-center rounded-xl border border-line-soft bg-surface-2 px-4 focus-within:border-line">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="tnum w-full bg-transparent text-[15px] text-ink focus:outline-none"
            />
          </div>
        </Field>
      </div>

      {error && (
        <p className="mt-5 rounded-xl border border-alert/30 bg-alert/8 p-4 text-[13px] text-alert">
          {error}
        </p>
      )}
      {result && <p className="mt-5 text-[13px] text-chloro">{result}</p>}

      <button
        type="button"
        disabled={!ready || saving}
        onClick={submit}
        className="mt-6 h-13 w-full rounded-2xl bg-chloro text-[15px] font-medium text-[#06210a] transition-opacity hover:opacity-90 disabled:bg-surface-2 disabled:text-faint"
      >
        {saving ? "Saving…" : "Log purchase"}
      </button>
    </div>
  );
}
