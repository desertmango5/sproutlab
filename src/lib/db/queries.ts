import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { StageId } from "@/lib/stages";
import { farmDate, farmWallTimeToUtc } from "@/lib/time";
import {
  currentSession,
  dayCount,
  type Batch,
  type Lookup,
  type NextAction,
  type Note,
  type SessionId,
  type StageEvent,
  type Watering,
} from "./types";

/**
 * Check-ins are recorded once per session for the whole farm, not per tray,
 * so this answers "what's outstanding right now" for every card at once.
 *
 * A session can only be missed if something was already growing when it
 * began — sowing a tray at two in the afternoon doesn't retroactively owe
 * you that morning's check-in.
 */
export async function nextAction(now = new Date()): Promise<NextAction> {
  const supabase = await createClient();
  const today = farmDate(now);

  const [checkIns, oldest] = await Promise.all([
    supabase.from("check_ins").select("session").eq("occurred_on", today),
    supabase
      .from("batches")
      .select("sown_at")
      .eq("status", "active")
      .order("sown_at", { ascending: true })
      .limit(1),
  ]);

  const earliestSown = oldest.data?.[0]?.sown_at as string | undefined;
  if (!earliestSown) return { kind: "none", label: "Nothing growing" };

  const done = new Set(
    (checkIns.data ?? []).map((r) => r.session as SessionId),
  );
  const session = currentSession(now);
  const sownAt = new Date(earliestSown);

  /** A session is missable only if a tray predates the start of it. */
  const startedBefore = (wall: string) =>
    sownAt < farmWallTimeToUtc(`${today}T${wall}`);

  if (session === "PM" && !done.has("AM") && startedBefore("00:00")) {
    return { kind: "missed", label: "Missed AM check-in" };
  }
  if (!done.has(session)) {
    return { kind: "due", label: `${session} check-in due` };
  }
  return { kind: "none", label: "Up to date" };
}

const BATCH_SELECT = `
  id, batch_code, tray, sown_at, seed_grams, medium_grams, soaked, soak_hours,
  seed_cost, medium_cost, stage, status, variety_id, method_id,
  varieties ( name ),
  mediums ( name ),
  batch_stages ( stage, entered_at, weight_lbs, light_hours ),
  waterings ( id, occurred_at, session, person, method, solution, ph, ec, cups ),
  photos ( id, stage, storage_path, is_primary, taken_at )
`;

type RawBatch = {
  id: string;
  batch_code: string;
  tray: "A" | "B" | null;
  sown_at: string;
  seed_grams: number;
  medium_grams: number | null;
  soaked: boolean;
  soak_hours: number | null;
  seed_cost: number | null;
  medium_cost: number | null;
  stage: StageId;
  status: "active" | "harvested" | "lost";
  variety_id: string;
  method_id: string;
  varieties: { name: string } | null;
  mediums: { name: string } | null;
  batch_stages: {
    stage: StageId;
    entered_at: string;
    weight_lbs: number | null;
    light_hours: number | null;
  }[];
  waterings: {
    id: string;
    occurred_at: string;
    session: SessionId;
    person: "Michael" | "Kelly";
    method: "Mist" | "Bottom-fill" | "Both";
    solution: "Plain" | "Nutrient";
    ph: number;
    ec: number | null;
    cups: string | null;
  }[];
  photos: {
    id: string;
    stage: StageId;
    storage_path: string;
    is_primary: boolean;
    taken_at: string;
  }[];
};

function shape(raw: RawBatch, action: NextAction, notes: Note[] = []): Batch {
  const waterings: Watering[] = [...raw.waterings]
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
    .map((w) => ({
      id: w.id,
      occurredAt: w.occurred_at,
      session: w.session,
      person: w.person,
      method: w.method,
      solution: w.solution,
      ph: Number(w.ph),
      ec: w.ec === null ? null : Number(w.ec),
      cups: w.cups,
    }));

  const events: StageEvent[] = [...raw.batch_stages]
    .sort((a, b) => a.entered_at.localeCompare(b.entered_at))
    .map((e) => {
      // Primary leads; the rest follow in the order they were taken.
      const shots = raw.photos
        .filter((p) => p.stage === e.stage)
        .sort((a, b) => {
          if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
          return a.taken_at.localeCompare(b.taken_at);
        });

      return {
        stage: e.stage,
        enteredAt: e.entered_at,
        weightLbs: e.weight_lbs === null ? null : Number(e.weight_lbs),
        lightHours: e.light_hours === null ? null : Number(e.light_hours),
        photos: shots.length,
        photoPaths: shots.map((p) => p.storage_path),
      };
    });

  return {
    id: raw.id,
    batchCode: raw.batch_code,
    tray: raw.tray,
    variety: raw.varieties?.name ?? "Unknown",
    varietyId: raw.variety_id,
    methodId: raw.method_id,
    stage: raw.stage,
    status: raw.status,
    sownAt: raw.sown_at,
    day: dayCount(raw.sown_at),
    seedGrams: Number(raw.seed_grams),
    mediumGrams: raw.medium_grams === null ? null : Number(raw.medium_grams),
    medium: raw.mediums?.name ?? null,
    soaked: raw.soaked,
    soakHours: raw.soak_hours === null ? null : Number(raw.soak_hours),
    supplier: null,
    lot: null,
    seedCost: raw.seed_cost === null ? null : Number(raw.seed_cost),
    mediumCost: raw.medium_cost === null ? null : Number(raw.medium_cost),
    lastPh: waterings[0]?.ph ?? null,
    photos: raw.photos.length,
    nextAction: action,
    events,
    waterings,
    notes,
  };
}

export async function listActiveBatches(): Promise<Batch[]> {
  const supabase = await createClient();
  const action = await nextAction();

  const { data, error } = await supabase
    .from("batches")
    .select(BATCH_SELECT)
    .eq("status", "active")
    .order("tray", { ascending: true });

  if (error) throw new Error(`Loading active batches failed: ${error.message}`);

  return (data as unknown as RawBatch[]).map((b) => shape(b, action));
}

export async function getBatch(batchCode: string): Promise<Batch | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("batches")
    .select(BATCH_SELECT)
    .eq("batch_code", batchCode)
    .maybeSingle();

  if (error) throw new Error(`Loading ${batchCode} failed: ${error.message}`);
  if (!data) return null;

  const raw = data as unknown as RawBatch;
  const notes = await notesFor(raw.variety_id, raw.method_id, raw.id);
  const action = await nextAction();

  return shape(raw, action, notes);
}

/**
 * Notes written in this batch, plus anything carried forward from earlier
 * grows of the same variety and method.
 */
export async function notesFor(
  varietyId: string,
  methodId: string,
  batchId?: string,
): Promise<Note[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("notes")
    .select("id, created_at, stage, body, carry_forward, batch_id, batches ( batch_code )")
    .eq("variety_id", varietyId)
    .eq("method_id", methodId)
    .eq("archived", false)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Loading notes failed: ${error.message}`);

  type RawNote = {
    id: string;
    created_at: string;
    stage: StageId | null;
    body: string;
    carry_forward: boolean;
    batch_id: string | null;
    batches: { batch_code: string } | null;
  };

  return (data as unknown as RawNote[])
    .filter((n) => n.carry_forward || (batchId && n.batch_id === batchId))
    .map((n) => ({
      id: n.id,
      createdAt: n.created_at,
      stage: n.stage,
      body: n.body,
      carryForward: n.carry_forward,
      fromBatch: n.batches?.batch_code ?? null,
    }));
}

export async function carriedNotes(
  varietyId: string,
  methodId: string,
): Promise<Note[]> {
  const notes = await notesFor(varietyId, methodId);
  return notes.filter((n) => n.carryForward);
}

/**
 * Every carried note for microgreens, keyed by variety name — so the new
 * batch form can surface them the moment a variety is picked.
 */
export async function carriedNotesByVariety(): Promise<Record<string, Note[]>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("notes")
    .select(
      "id, created_at, stage, body, carry_forward, varieties!inner ( name ), batches ( batch_code ), growing_methods!inner ( name )",
    )
    .eq("carry_forward", true)
    .eq("archived", false)
    .eq("growing_methods.name", "Microgreen")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Loading carried notes failed: ${error.message}`);

  type RawCarried = {
    id: string;
    created_at: string;
    stage: StageId | null;
    body: string;
    carry_forward: boolean;
    varieties: { name: string };
    batches: { batch_code: string } | null;
  };

  const out: Record<string, Note[]> = {};
  for (const n of data as unknown as RawCarried[]) {
    (out[n.varieties.name] ??= []).push({
      id: n.id,
      createdAt: n.created_at,
      stage: n.stage,
      body: n.body,
      carryForward: true,
      fromBatch: n.batches?.batch_code ?? null,
    });
  }
  return out;
}

/**
 * The photo bucket is private, so images need short-lived signed URLs.
 * Generated per request rather than stored — an expired link in the
 * database would be worse than none.
 */
export async function signedPhotoUrls(
  paths: string[],
): Promise<Record<string, string>> {
  if (paths.length === 0) return {};

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("batch-photos")
    .createSignedUrls(paths, 60 * 60);

  if (error) throw new Error(`Signing photos failed: ${error.message}`);

  const out: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
  }
  return out;
}

// ============================================================
// Consumables
// ============================================================

export type Purchase = {
  id: string;
  kind: "seed" | "medium" | "other";
  /** Variety name, medium name, or free-text label. */
  what: string;
  supplier: string | null;
  lot: string | null;
  grams: number | null;
  price: number;
  purchasedOn: string;
  /** Null when the purchase has no weight to divide by. */
  costPerGram: number | null;
};

export async function listPurchases(): Promise<Purchase[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("consumable_purchases")
    .select(
      "id, kind, label, lot, grams, price, purchased_on, varieties ( name ), mediums ( name ), suppliers ( name )",
    )
    .order("purchased_on", { ascending: false });

  if (error) throw new Error(`Loading supplies failed: ${error.message}`);

  type RawPurchase = {
    id: string;
    kind: "seed" | "medium" | "other";
    label: string | null;
    lot: string | null;
    grams: number | null;
    price: number;
    purchased_on: string;
    varieties: { name: string } | null;
    mediums: { name: string } | null;
    suppliers: { name: string } | null;
  };

  return (data as unknown as RawPurchase[]).map((p) => {
    const grams = p.grams === null ? null : Number(p.grams);
    const price = Number(p.price);
    return {
      id: p.id,
      kind: p.kind,
      what: p.varieties?.name ?? p.mediums?.name ?? p.label ?? "—",
      supplier: p.suppliers?.name ?? null,
      lot: p.lot,
      grams,
      price,
      purchasedOn: p.purchased_on,
      costPerGram: grams && grams > 0 ? price / grams : null,
    };
  });
}

// ============================================================
// Lookups
// ============================================================

async function lookup(table: string): Promise<Lookup[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(table)
    .select("id, name")
    .order("name");
  if (error) throw new Error(`Loading ${table} failed: ${error.message}`);
  return data as Lookup[];
}

export const listVarieties = () => lookup("varieties");
export const listMediums = () => lookup("mediums");
export const listSuppliers = () => lookup("suppliers");

export async function listMethods(): Promise<
  (Lookup & { hasWorkflow: boolean })[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("growing_methods")
    .select("id, name, has_workflow")
    .order("sort");
  if (error) throw new Error(`Loading methods failed: ${error.message}`);
  return (data as { id: string; name: string; has_workflow: boolean }[]).map(
    (m) => ({ id: m.id, name: m.name, hasWorkflow: m.has_workflow }),
  );
}

/** Next MG-### in sequence, offered as a suggestion the user can override. */
export async function suggestBatchCode(): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("batches")
    .select("batch_code")
    .like("batch_code", "MG-%")
    .order("batch_code", { ascending: false })
    .limit(1);

  const last = data?.[0]?.batch_code as string | undefined;
  const n = last ? Number.parseInt(last.slice(3), 10) : 0;
  return `MG-${String((Number.isFinite(n) ? n : 0) + 1).padStart(3, "0")}`;
}
