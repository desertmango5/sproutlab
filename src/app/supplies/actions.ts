"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type PurchasePayload = {
  kind: "seed" | "medium" | "other";
  /** Variety name for seed, medium name for medium, free text for other. */
  what: string;
  supplierName: string | null;
  lot: string | null;
  grams: number | null;
  price: number;
  purchasedOn: string;
};

type Client = Awaited<ReturnType<typeof createClient>>;

async function resolveByName(
  supabase: Client,
  table: "varieties" | "mediums" | "suppliers",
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
 * Fills in costs for batches that never had one — a price logged after
 * sowing is still the right price. Batches with a cost already set are
 * left alone, since that figure may have been edited deliberately.
 */
async function backfillCosts(
  supabase: Client,
  column: "variety_id" | "medium_id",
  id: string,
  ratePerGram: number,
): Promise<number> {
  const costColumn = column === "variety_id" ? "seed_cost" : "medium_cost";
  const gramsColumn = column === "variety_id" ? "seed_grams" : "medium_grams";

  const { data } = await supabase
    .from("batches")
    .select(`id, ${gramsColumn}`)
    .eq(column, id)
    .is(costColumn, null);

  const rows = (data ?? []) as unknown as Record<string, string | number>[];
  let filled = 0;

  for (const row of rows) {
    const grams = Number(row[gramsColumn]);
    if (!Number.isFinite(grams) || grams <= 0) continue;

    await supabase
      .from("batches")
      .update({ [costColumn]: ratePerGram * grams })
      .eq("id", row.id as string);
    filled += 1;
  }

  return filled;
}

export async function createPurchase(
  payload: PurchasePayload,
): Promise<{ error: string | null; backfilled?: number }> {
  const supabase = await createClient();

  let varietyId: string | null = null;
  let mediumId: string | null = null;
  let label: string | null = null;

  if (payload.kind === "seed") {
    const variety = await resolveByName(supabase, "varieties", payload.what);
    if ("error" in variety) return { error: variety.error };
    varietyId = variety.id;
  } else if (payload.kind === "medium") {
    const medium = await resolveByName(supabase, "mediums", payload.what);
    if ("error" in medium) return { error: medium.error };
    mediumId = medium.id;
  } else {
    label = payload.what;
  }

  let supplierId: string | null = null;
  if (payload.supplierName) {
    const supplier = await resolveByName(
      supabase,
      "suppliers",
      payload.supplierName,
    );
    if ("error" in supplier) return { error: supplier.error };
    supplierId = supplier.id;
  }

  const { error } = await supabase.from("consumable_purchases").insert({
    kind: payload.kind,
    variety_id: varietyId,
    medium_id: mediumId,
    supplier_id: supplierId,
    label,
    lot: payload.lot,
    grams: payload.grams,
    price: payload.price,
    purchased_on: payload.purchasedOn,
  });

  if (error) return { error: error.message };

  let backfilled = 0;
  if (payload.grams && payload.grams > 0) {
    const rate = payload.price / payload.grams;
    if (varietyId) {
      backfilled = await backfillCosts(supabase, "variety_id", varietyId, rate);
    } else if (mediumId) {
      backfilled = await backfillCosts(supabase, "medium_id", mediumId, rate);
    }
  }

  revalidatePath("/", "layout");
  return { error: null, backfilled };
}
