"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { StageId } from "@/lib/stages";
import type { Person, SessionId } from "@/lib/db/types";

export type TrayEntryPayload = {
  batchId: string;
  varietyId: string;
  methodId: string;
  stage: StageId;
  method: "Mist" | "Bottom-fill" | "Both" | null;
  solution: "Plain" | "Nutrient";
  ph: number;
  ec: number | null;
  cups: string | null;
  note: string;
  carry: boolean;
  photoPaths: string[];
  /** Set when the tray moved on during this check-in. */
  advanceTo: StageId | null;
};

export type CheckInPayload = {
  person: Person;
  session: SessionId;
  trays: TrayEntryPayload[];
};

export async function saveCheckIn(
  payload: CheckInPayload,
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  // One row per (day, session) — re-running a check-in updates it rather
  // than creating a second.
  const { data: checkIn, error: checkInError } = await supabase
    .from("check_ins")
    .upsert(
      {
        occurred_on: today,
        session: payload.session,
        person: payload.person,
      },
      { onConflict: "occurred_on,session" },
    )
    .select("id")
    .single();

  if (checkInError) return { error: checkInError.message };

  for (const tray of payload.trays) {
    if (tray.method) {
      const { error } = await supabase.from("waterings").insert({
        batch_id: tray.batchId,
        check_in_id: checkIn.id,
        session: payload.session,
        person: payload.person,
        method: tray.method,
        solution: tray.solution,
        ph: tray.ph,
        ec: tray.solution === "Nutrient" ? tray.ec : null,
        cups:
          tray.method === "Bottom-fill" || tray.method === "Both"
            ? tray.cups
            : null,
      });
      if (error) return { error: `Watering: ${error.message}` };
    }

    if (tray.note.trim()) {
      const { error } = await supabase.from("notes").insert({
        batch_id: tray.batchId,
        variety_id: tray.varietyId,
        method_id: tray.methodId,
        stage: tray.stage,
        body: tray.note.trim(),
        carry_forward: tray.carry,
      });
      if (error) return { error: `Note: ${error.message}` };
    }

    if (tray.photoPaths.length > 0) {
      // The stage keeps its existing primary; otherwise the first one wins.
      const { data: existing } = await supabase
        .from("photos")
        .select("id")
        .eq("batch_id", tray.batchId)
        .eq("stage", tray.stage)
        .eq("is_primary", true)
        .maybeSingle();

      const rows = tray.photoPaths.map((path, i) => ({
        batch_id: tray.batchId,
        stage: tray.stage,
        storage_path: path,
        is_primary: !existing && i === 0,
      }));

      const { error } = await supabase.from("photos").insert(rows);
      if (error) return { error: `Photos: ${error.message}` };
    }

    if (tray.advanceTo) {
      const { error: stageError } = await supabase.from("batch_stages").insert({
        batch_id: tray.batchId,
        stage: tray.advanceTo,
      });
      if (stageError) return { error: `Stage: ${stageError.message}` };

      const { error: batchError } = await supabase
        .from("batches")
        .update({ stage: tray.advanceTo })
        .eq("id", tray.batchId);
      if (batchError) return { error: `Batch: ${batchError.message}` };
    }
  }

  revalidatePath("/", "layout");
  return { error: null };
}
