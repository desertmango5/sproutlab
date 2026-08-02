"use client";

import { createClient } from "@/lib/supabase/client";
import type { StageId } from "@/lib/stages";

const MAX_EDGE = 1600;
const QUALITY = 0.82;

/**
 * Phone photos run 3–5 MB. Downscaling to 1600px puts them near 300 KB with
 * no visible loss on any screen this app is used on.
 */
export async function downscale(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));

  if (scale === 1 && file.size < 400_000) return file;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );
  return blob ?? file;
}

export type UploadedPhoto = { path: string; stage: StageId };

/** Uploads to the private bucket and returns the storage paths. */
export async function uploadPhotos(
  files: File[],
  batchId: string,
  stage: StageId,
): Promise<UploadedPhoto[]> {
  if (files.length === 0) return [];

  const supabase = createClient();
  const out: UploadedPhoto[] = [];

  for (const file of files) {
    const blob = await downscale(file);
    const path = `${batchId}/${stage}/${crypto.randomUUID()}.jpg`;

    const { error } = await supabase.storage
      .from("batch-photos")
      .upload(path, blob, { contentType: "image/jpeg", upsert: false });

    if (error) throw new Error(`Photo upload failed: ${error.message}`);
    out.push({ path, stage });
  }

  return out;
}
