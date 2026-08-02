export type StageId =
  | "sow"
  | "germination"
  | "blackout"
  | "light"
  | "harvest";

export type Stage = {
  id: StageId;
  label: string;
  /** Position in the microgreen progression, 1-indexed. */
  order: number;
  /** Shown under the stage name on a tray card. */
  caption: string;
};

export const STAGES: Stage[] = [
  { id: "sow", label: "Sow", order: 1, caption: "Seeded" },
  {
    id: "germination",
    label: "Germination",
    order: 2,
    caption: "Covered + weighted",
  },
  { id: "blackout", label: "Blackout", order: 3, caption: "Covered" },
  { id: "light", label: "Light", order: 4, caption: "Under grow light" },
  { id: "harvest", label: "Harvest", order: 5, caption: "Cut" },
];

export const STAGE_COUNT = STAGES.length;

export function stage(id: StageId): Stage {
  const found = STAGES.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown stage: ${id}`);
  return found;
}
