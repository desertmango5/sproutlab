"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { farmWallTimeToUtc } from "@/lib/time";

export type NewBatchPayload = {
  batchCode: string;
  tray: "A" | "B";
  varietyName: string;
  mediumName: string | null;
  sownAt: string; // ISO local, "2026-08-02T07:20"
  seedGrams: number;
  mediumGrams: number | null;
  soaked: boolean;
  soakHours: number | null;
};

type Client = Awaited<ReturnType<typeof createClient>>;

/** Look up by name, creating the row if it's new — this is what "add new" does. */
async function resolveByName(
  supabase: Client,
  table: "varieties" | "mediums",
  name: string,
): Promise<{ id: string } | { error: string }> {
  const { data: found } = await supabase
    .from(table)
    .select("id")
    .eq("name", name)
    .maybeSingle();

  if (found) return { id: found.id };

  const { data, error } = await supabase
    .from(table)
    .insert({ name })
    .select("id")
    .single();

  if (error) return { error: `${table}: ${error.message}` };
  return { id: data.id };
}

/**
 * Cost comes from the most recent purchase, prorated by weight. Always
 * editable afterwards, so a slightly stale price is harmless.
 */
async function costPerGram(
  supabase: Client,
  kind: "seed" | "medium",
  column: "variety_id" | "medium_id",
  id: string,
): Promise<number | null> {
  const { data } = await supabase
    .from("consumable_purchases")
    .select("price, grams")
    .eq("kind", kind)
    .eq(column, id)
    .order("purchased_on", { ascending: false })
    .limit(1);

  const row = data?.[0];
  if (!row || !row.grams || Number(row.grams) <= 0) return null;
  return Number(row.price) / Number(row.grams);
}

export async function createBatch(
  payload: NewBatchPayload,
): Promise<{ error: string | null }> {
  const supabase = await createClient();

  const { data: method, error: methodError } = await supabase
    .from("growing_methods")
    .select("id")
    .eq("name", "Microgreen")
    .single();

  if (methodError) return { error: `Method: ${methodError.message}` };

  const variety = await resolveByName(
    supabase,
    "varieties",
    payload.varietyName,
  );
  if ("error" in variety) return { error: variety.error };

  // A variety is usable by a method only once it's linked to it.
  await supabase
    .from("variety_methods")
    .upsert(
      { variety_id: variety.id, method_id: method.id },
      { onConflict: "variety_id,method_id" },
    );

  let mediumId: string | null = null;
  if (payload.mediumName) {
    const medium = await resolveByName(
      supabase,
      "mediums",
      payload.mediumName,
    );
    if ("error" in medium) return { error: medium.error };
    mediumId = medium.id;
  }

  const seedRate = await costPerGram(
    supabase,
    "seed",
    "variety_id",
    variety.id,
  );
  const mediumRate = mediumId
    ? await costPerGram(supabase, "medium", "medium_id", mediumId)
    : null;

  const { data: batch, error } = await supabase
    .from("batches")
    .insert({
      batch_code: payload.batchCode,
      method_id: method.id,
      variety_id: variety.id,
      tray: payload.tray,
      sown_at: farmWallTimeToUtc(payload.sownAt).toISOString(),
      seed_grams: payload.seedGrams,
      soaked: payload.soaked,
      soak_hours: payload.soaked ? payload.soakHours : null,
      medium_id: mediumId,
      medium_grams: payload.mediumGrams,
      seed_cost: seedRate === null ? null : seedRate * payload.seedGrams,
      medium_cost:
        mediumRate === null || payload.mediumGrams === null
          ? null
          : mediumRate * payload.mediumGrams,
      stage: "sow",
      status: "active",
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        error: error.message.includes("batches_one_per_tray")
          ? `Tray ${payload.tray} already has an active batch.`
          : `${payload.batchCode} is already used.`,
      };
    }
    return { error: error.message };
  }

  const { error: stageError } = await supabase.from("batch_stages").insert({
    batch_id: batch.id,
    stage: "sow",
    entered_at: farmWallTimeToUtc(payload.sownAt).toISOString(),
  });
  if (stageError) return { error: `Stage: ${stageError.message}` };

  revalidatePath("/", "layout");
  redirect(`/batch/${payload.batchCode}`);
}
