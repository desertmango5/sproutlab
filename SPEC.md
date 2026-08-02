# SproutLab — Specification

Grow records for a small indoor farm run by Michael and Kelly.

**v1 scope: microgreens only.** The propagation tank and NFT system are
deliberately deferred until they've been run for real. Kratky is planned.

---

## Physical setup

| System | Configuration | Status |
| --- | --- | --- |
| Microgreens | 2 × 1020 trays — **A** (left), **B** (right), same shelf, fixed | v1 |
| Propagation tank | 12 cells, 4 wide × 3 deep — `A1`–`A4` front row, `C1`–`C4` back | deferred |
| NFT | 3 troughs, flow right → left. Troughs 1 & 3: 6 sites. Trough 2: 5 sites, offset 4". Sites 8" on center | deferred |

NFT site IDs: `1A`–`1F`, `2A`–`2E`, `3A`–`3F` (17 total), lettered right to
left in the direction of flow — so `A` is upstream. Trough and position index
are stored as separate fields so position effects are analyzable.

---

## Varieties

One record per seed you buy (e.g. "Genovese Basil"), with:

- **Growing methods** — multi-select: `Microgreen`, `NFT`, `Kratky`, and any
  you add later
- **Category** — single-select, optional: Leafy green, Herb, Brassica, Allium,
  Legume/shoot, Grass, Edible flower, Fruiting, Other

Methods and categories are **lookup tables editable from the UI**, not
hardcoded enums. Adding one is a row insert — no migration, no risk.

Workflow follows the **method**, not the plant. Basil as a microgreen and basil
in a trough are the same variety record but entirely separate workflows. All
stats, ratings, and carried notes are scoped to **variety + method**, so they
never mix.

A method with no workflow built yet is **visible and marked "not set up yet"** —
it acts as a reminder of what's planned.

---

## Microgreen batch

### Create form

Variety · seed lot (optional) · supplier (optional) · seed weight (g) ·
date · time (24h) · growing medium · medium dry weight (g) · tray (A/B) ·
tray ID (auto-suggested, editable) · soaked Y/N + hours

Variety, supplier, and medium are **remembering pick-lists** with "add new".

### Stages

`Sow → Germination → Blackout → Light → Harvest`

Each stage records a timestamp, optional notes, optional photos.

| Stage | Stage-specific fields |
| --- | --- |
| Germination | covered + weighted — **weight in lbs** |
| Blackout | covered, no weight — timestamp only |
| Light | **hours of light per day** (set at stage start, editable) |
| Harvest | see below |

Light height is not tracked — it's stable and changing it is a chore.

**No predictions.** The app records what happened; it does not forecast stage
transitions or harvest dates.

### Check-in

**One guided AM/PM flow, twice daily**, walking each active tray. AM/PM is
auto-set from the timestamp with a manual override. The dashboard flags a
missed check-in. Check-ins are microgreen-only.

A **Michael / Kelly toggle** records who did the check-in, without needing
separate accounts.

### Watering — logged every time

- Method: mist / bottom-fill / both
- Solution: plain water or nutrient
- **pH — always recorded**
- **EC — only when nutrients were added**
- **Amount in cups (fractions)** — bottom-fill only

Which nutrient product was used is not tracked.

### Harvest — one cut

Date/time · weight (g) · **overall rating 1–10** · **flavor rating 1–10** ·
impressions (text) · photos

---

## Notes

Notes can be written **at any point**, not just at harvest. Each is stamped
with the batch and the stage it was written in.

A checkbox — *"show this next time I grow this variety"* — promotes a batch
note to variety knowledge. It then appears on that stage in future grows,
scoped to variety + method. The stage is auto-set to the current one and can
be changed.

Surfaced as an **auto-collapsed "Notes Available" indicator with a count**.
Opening it shows the notes by date with their source batch, and allows adding
a new note inline (which carries forward by default). Acting on a carried note
means writing a fresh one — no reply threading.

---

## Photos

- **Phone capture only** — choice of camera directly or photo library
- **Multiple per event**, one marked **primary** (first by default)
- **Per-batch timeline** of primaries — stage-by-stage progression. Tapping a
  stage shows all its photos
- Downscaled to ~1600px on upload
- **Soft reminder** on stage advance if that stage has no photo. Never blocking
- **Harvest opens with the photo prompt first**, before weight and ratings —
  once the tray is cut the subject is gone

---

## Costs

Kept on their own page, off the dashboard.

**Consumables log** — seed purchases (variety, supplier, grams, price,
optional lot) and coco fiber (11 lb block, price) → cost per gram for each.

Batch cost = seed + coco, both derived from weights already being recorded.
Auto-fills from the most recent purchase of that variety; **always editable**.

Cost lives on the **batch**, not the lot — lot numbers aren't always available.

**Nutrients are not tracked.** The per-batch amount is a few mL of concentrate;
measurement error would exceed the quantity.

---

## Dashboard — v1

Deliberately minimal until real use shows what deserves promotion.

- **Two tray cards** — variety, current stage, day count, next action
- **Tap a card → the thing that's due** (missed check-in, or the check-in due).
  Nothing due → batch detail
- **Empty tray** → a plain "start a batch" card, nothing else
- Missed check-ins are visibly flagged

Built as **stacking sections** so NFT and Kratky slot in later rather than
forcing a re-layout.

---

## Accounts

Single **shared account**, email + password, **session persists indefinitely**.
Attribution comes from the Michael/Kelly toggle rather than separate logins.

---

## Design direction

**The chrome is clinical. The color comes from the plants.**

Near-black surfaces recede so the photo timeline supplies the color, the way
Apple's dark pages let the product carry it.

- **Type** — Schibsted Grotesk (UI), IBM Plex Mono (all measurements, tabular
  figures). Numbers align and never wobble: `47.2 g` · `pH 6.2` · `EC 1.4`
- **Stage luminance** — a tray card carries the light the tray is actually
  getting. Germination and Blackout render dark; Light glows chlorophyll;
  Harvest is the warmest state in the app. The metaphor is functional, not
  decorative
- **Accent** — a single chlorophyll green (~550nm, not the default UI green),
  used only for the due action and the active stage
- **Photos framed like products** — full-bleed, rounded, nothing competing
- **Touch-first** — large tap targets, no hover-dependent affordances. This is
  used twice a day with wet hands

---

## Stack

Next.js 16 · React 19 · Tailwind v4 · TypeScript · Supabase (Postgres, auth,
storage) · PWA · deployed to Vercel via GitHub.

One responsive layout, good on both desktop and phone — not two designs.

---

## Build order

1. **Design direction** — a real screen, not adjectives ✅
2. **Static screens** — dashboard, check-in, batch detail, timeline, new batch,
   harvest, with fake data. Clickable, no database. Change is free at this
   stage ✅
3. **Wire to Supabase** — schema, RLS, auth, storage
4. **PWA + deploy**
