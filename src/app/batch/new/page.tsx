import { NewBatchForm } from "@/components/NewBatchForm";
import {
  carriedNotesByVariety,
  listActiveBatches,
  listMediums,
  listVarieties,
  suggestBatchCode,
} from "@/lib/db/queries";

export default async function NewBatchPage({
  searchParams,
}: {
  searchParams: Promise<{ tray?: string }>;
}) {
  const { tray } = await searchParams;

  const [varieties, mediums, suggestedCode, notesByVariety, active] =
    await Promise.all([
      listVarieties(),
      listMediums(),
      suggestBatchCode(),
      carriedNotesByVariety(),
      listActiveBatches(),
    ]);

  const takenTrays = active
    .map((b) => b.tray)
    .filter((t): t is "A" | "B" => t !== null);

  // Default to whichever tray is free unless one was named.
  const requested = tray === "B" ? "B" : tray === "A" ? "A" : null;
  const fallback = takenTrays.includes("A") ? "B" : "A";

  return (
    <NewBatchForm
      tray={requested ?? fallback}
      varieties={varieties.map((v) => v.name)}
      mediums={mediums.map((m) => m.name)}
      suggestedCode={suggestedCode}
      notesByVariety={notesByVariety}
      takenTrays={takenTrays}
    />
  );
}
