import type { StageId } from "@/lib/stages";

export type Person = "Michael" | "Kelly";
export type SessionId = "AM" | "PM";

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

/** Days since sowing, counting the sow day as day 1. */
export function dayCount(sownAt: string, now = new Date()): number {
  const sown = new Date(sownAt);
  const days = Math.floor(
    (now.getTime() - sown.getTime()) / 86_400_000,
  );
  return Math.max(1, days + 1);
}

export function currentSession(now = new Date()): SessionId {
  return now.getHours() < 12 ? "AM" : "PM";
}
