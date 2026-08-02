import type { StageId } from "./stages";

/**
 * Placeholder data for the design pass. Replaced by Supabase queries
 * once the interface is settled.
 */

export type Person = "Michael" | "Kelly";
export type Session = "AM" | "PM";

export type NextAction =
  | { kind: "due"; label: string }
  | { kind: "missed"; label: string }
  | { kind: "none"; label: string };

export type StageEvent = {
  stage: StageId;
  at: string;
  photos: number;
  /** Germination only — weight placed on the tray. */
  weightLbs?: number;
  /** Light only — hours per day. */
  lightHours?: number;
};

export type Watering = {
  id: string;
  at: string;
  session: Session;
  by: Person;
  method: "Mist" | "Bottom-fill" | "Both";
  solution: "Plain" | "Nutrient";
  ph: number;
  /** Only recorded when nutrients were added. */
  ec?: number;
  /** Bottom-fill only, in cups. */
  cups?: string;
};

export type Note = {
  id: string;
  at: string;
  stage: StageId;
  body: string;
  /** Shown again on future grows of this variety + method. */
  carried: boolean;
  /** Which batch it was written in. */
  from: string;
};

export type Batch = {
  trayId: "A" | "B";
  batchId: string;
  variety: string;
  stage: StageId;
  day: number;
  sownAt: string;
  seedGrams: number;
  cocoGrams: number;
  soakHours: number | null;
  medium: string;
  supplier: string | null;
  lot: string | null;
  lastPh: number | null;
  nextAction: NextAction;
  events: StageEvent[];
  waterings: Watering[];
  notes: Note[];
};

export const ACTIVE_BATCHES: Batch[] = [
  {
    trayId: "A",
    batchId: "MG-027",
    variety: "Black Oil Sunflower",
    stage: "blackout",
    day: 4,
    sownAt: "2026-07-29T07:20",
    seedGrams: 62,
    cocoGrams: 340,
    soakHours: 8,
    medium: "Coco fiber",
    supplier: "True Leaf Market",
    lot: "TLM-88213",
    lastPh: 6.2,
    nextAction: { kind: "missed", label: "Missed AM check-in" },
    events: [
      { stage: "sow", at: "2026-07-29T07:20", photos: 1 },
      { stage: "germination", at: "2026-07-29T07:35", photos: 1, weightLbs: 10 },
      { stage: "blackout", at: "2026-08-01T08:05", photos: 1 },
    ],
    waterings: [
      {
        id: "w1",
        at: "2026-08-01T19:40",
        session: "PM",
        by: "Kelly",
        method: "Bottom-fill",
        solution: "Plain",
        ph: 6.2,
        cups: "1½",
      },
      {
        id: "w2",
        at: "2026-08-01T08:05",
        session: "AM",
        by: "Michael",
        method: "Mist",
        solution: "Plain",
        ph: 6.3,
      },
    ],
    notes: [
      {
        id: "n1",
        at: "2026-08-01T08:06",
        stage: "germination",
        body: "Used 10 lb weight. Hulls stayed on more than I'd like — try 5 lb next time.",
        carried: true,
        from: "MG-027",
      },
      {
        id: "n2",
        at: "2026-06-12T18:20",
        stage: "germination",
        body: "12 h soak left the seed slimy. 8 h was plenty.",
        carried: true,
        from: "MG-014",
      },
      {
        id: "n4",
        at: "2026-06-15T07:10",
        stage: "blackout",
        body: "Blackout ran 3 days and the stems were still short. Give it a full 4 next time.",
        carried: true,
        from: "MG-014",
      },
    ],
  },
  {
    trayId: "B",
    batchId: "MG-028",
    variety: "Red Acre Cabbage",
    stage: "light",
    day: 8,
    sownAt: "2026-07-25T18:10",
    seedGrams: 18,
    cocoGrams: 320,
    soakHours: null,
    medium: "Coco fiber",
    supplier: "Johnny's",
    lot: null,
    lastPh: 6.4,
    nextAction: { kind: "due", label: "PM check-in due" },
    events: [
      { stage: "sow", at: "2026-07-25T18:10", photos: 1 },
      { stage: "germination", at: "2026-07-25T18:20", photos: 2, weightLbs: 5 },
      { stage: "blackout", at: "2026-07-28T07:50", photos: 1 },
      { stage: "light", at: "2026-07-30T07:30", photos: 3, lightHours: 16 },
    ],
    waterings: [
      {
        id: "w3",
        at: "2026-08-02T07:45",
        session: "AM",
        by: "Michael",
        method: "Bottom-fill",
        solution: "Nutrient",
        ph: 6.4,
        ec: 1.2,
        cups: "2",
      },
      {
        id: "w4",
        at: "2026-08-01T19:30",
        session: "PM",
        by: "Kelly",
        method: "Both",
        solution: "Plain",
        ph: 6.5,
        cups: "1",
      },
    ],
    notes: [
      {
        id: "n3",
        at: "2026-07-30T07:32",
        stage: "light",
        body: "Stems leggy at 16 h. Worth trying 14 h next run.",
        carried: true,
        from: "MG-028",
      },
    ],
  },
];

export function findBatch(batchId: string): Batch | undefined {
  return ACTIVE_BATCHES.find(
    (b) => b.batchId.toLowerCase() === batchId.toLowerCase(),
  );
}

/** Notes that carry forward to a future grow of the same variety. */
export function carriedNotes(variety: string): Note[] {
  return ACTIVE_BATCHES.filter((b) => b.variety === variety)
    .flatMap((b) => b.notes)
    .filter((n) => n.carried);
}

export const VARIETIES = [
  "Black Oil Sunflower",
  "Red Acre Cabbage",
  "Genovese Basil",
  "Daikon Radish",
  "Buttercrunch Lettuce",
];

export const SUPPLIERS = ["True Leaf Market", "Johnny's", "Botanical Interests"];
export const MEDIUMS = ["Coco fiber", "Hemp mat", "Potting mix"];

/**
 * Costs derive from consumable purchases, never typed per batch.
 * 11 lb coco block at $21.50 → 4990 g.
 */
export const COCO_COST_PER_GRAM = 21.5 / 4990;

/** Seed cost per gram, from the most recent purchase of that variety. */
export const SEED_COST_PER_GRAM: Record<string, number> = {
  "Black Oil Sunflower": 0.011,
  "Red Acre Cabbage": 0.09,
};

export function batchCost(batch: Batch) {
  const seed = (SEED_COST_PER_GRAM[batch.variety] ?? 0) * batch.seedGrams;
  const medium = COCO_COST_PER_GRAM * batch.cocoGrams;
  return { seed, medium, total: seed + medium };
}

export const CUP_FRACTIONS = [
  "¼",
  "½",
  "¾",
  "1",
  "1¼",
  "1½",
  "1¾",
  "2",
  "2½",
  "3",
];
