import type { StageId } from "@/lib/stages";
import type { SessionId } from "@/lib/time";

export type Person = "Michael" | "Kelly";
export type { SessionId };

export type NextAction =
  | { kind: "due"; label: string }
  | { kind: "missed"; label: string }
  | { kind: "none"; label: string };

export type StageEvent = {
  stage: StageId;
  enteredAt: string;
  weightLbs: number | null;
  lightHours: number | null;
  photos: number;
  /** Storage paths for this stage, primary first. */
  photoPaths: string[];
};

export type Watering = {
  id: string;
  occurredAt: string;
  session: SessionId;
  person: Person;
  method: "Mist" | "Bottom-fill" | "Both";
  solution: "Plain" | "Nutrient";
  ph: number;
  ec: number | null;
  cups: string | null;
};

export type Note = {
  id: string;
  createdAt: string;
  stage: StageId | null;
  body: string;
  carryForward: boolean;
  fromBatch: string | null;
};

export type Batch = {
  id: string;
  batchCode: string;
  tray: "A" | "B" | null;
  variety: string;
  varietyId: string;
  methodId: string;
  stage: StageId;
  status: "active" | "harvested" | "lost";
  sownAt: string;
  day: number;
  seedGrams: number;
  mediumGrams: number | null;
  medium: string | null;
  soaked: boolean;
  soakHours: number | null;
  supplier: string | null;
  lot: string | null;
  seedCost: number | null;
  mediumCost: number | null;
  lastPh: number | null;
  photos: number;
  nextAction: NextAction;
  events: StageEvent[];
  waterings: Watering[];
  notes: Note[];
};

export type Lookup = { id: string; name: string };

// Dates and sessions are farm-timezone concerns, not server-clock ones.
export { dayCount, farmSession as currentSession } from "@/lib/time";
