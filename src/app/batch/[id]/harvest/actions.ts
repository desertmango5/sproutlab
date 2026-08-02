"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type HarvestPayload = {
  batchId: string;
  varietyId: string;
  methodId: string;
  grams: number;
  overall: number | null;
  flavor: number | null;
  impressions: string;
  lesson: string;
  carry: boolean;
  photoPaths: string[];
};

export async function logHarvest(
  payload: HarvestPayload,
): Promise<{ error: string | null }> {
  const supabase = await createClient();

  // Photos first — they were taken before the cut and shouldn't be lost
  // if something later fails.
  if (payload.photoPaths.length > 0) {
    const { data: existing } = await supabase
      .from("photos")
      .select("id")
      .eq("batch_id", payload.batchId)
      .eq("stage", "harvest")
      .eq("is_primary", true)
      .maybeSingle();

    const { error } = await supabase.from("photos").insert(
      payload.photoPaths.map((path, i) => ({
        batch_id: payload.batchId,
        stage: "harvest",
        storage_path: path,
        is_primary: !existing && i === 0,
      })),
    );
    if (error) return { error: `Photos: ${error.message}` };
  }

  const { error: stageError } = await supabase
    .from("batch_stages")
    .upsert(
      { batch_id: payload.batchId, stage: "harvest" },
      { onConflict: "batch_id,stage" },
    );
  if (stageError) return { error: `Stage: ${stageError.message}` };

  const { error: harvestError } = await supabase.from("harvests").insert({
    batch_id: payload.batchId,
    grams: payload.grams,
    overall_rating: payload.overall,
    flavor_rating: payload.flavor,
    impressions: payload.impressions.trim() || null,
  });
  if (harvestError) return { error: `Harvest: ${harvestError.message}` };

  if (payload.lesson.trim()) {
    const { error } = await supabase.from("notes").insert({
      batch_id: payload.batchId,
      variety_id: payload.varietyId,
      method_id: payload.methodId,
      stage: "harvest",
      body: payload.lesson.trim(),
      carry_forward: payload.carry,
    });
    if (error) return { error: `Note: ${error.message}` };
  }

  // Frees the tray — the partial index only counts active batches.
  const { error: batchError } = await supabase
    .from("batches")
    .update({ stage: "harvest", status: "harvested" })
    .eq("id", payload.batchId);
  if (batchError) return { error: `Batch: ${batchError.message}` };

  revalidatePath("/", "layout");
  return { error: null };
}
