-- SproutLab — initial schema
-- v1 covers microgreens. Propagation and NFT tables come later; the shared
-- infrastructure (varieties, methods, notes, photos, consumables) is built to
-- take them without restructuring.

-- ============================================================
-- Lookup tables — editable from the UI, not hardcoded enums
-- ============================================================

create table growing_methods (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  -- A method can be tagged long before its workflow exists.
  has_workflow boolean not null default false,
  sort        integer not null default 0,
  created_at  timestamptz not null default now()
);

create table categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);

create table mediums (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

create table suppliers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Varieties — one row per seed you buy.
-- Workflow follows the method, so stats and notes are scoped to
-- variety + method and never mix.
-- ============================================================

create table varieties (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  category_id uuid references categories (id) on delete set null,
  created_at  timestamptz not null default now()
);

create table variety_methods (
  variety_id uuid not null references varieties (id) on delete cascade,
  method_id  uuid not null references growing_methods (id) on delete cascade,
  primary key (variety_id, method_id)
);

-- ============================================================
-- Consumables — what you bought, so batch cost derives from
-- weights already being recorded
-- ============================================================

create table consumable_purchases (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('seed', 'medium', 'other')),
  -- Seed purchases point at a variety; medium purchases at a medium.
  variety_id   uuid references varieties (id) on delete set null,
  medium_id    uuid references mediums (id) on delete set null,
  supplier_id  uuid references suppliers (id) on delete set null,
  label        text,
  lot          text,
  grams        numeric(10, 2) check (grams > 0),
  price        numeric(10, 2) not null check (price >= 0),
  purchased_on date not null default current_date,
  created_at   timestamptz not null default now()
);

-- ============================================================
-- Batches
-- ============================================================

create table batches (
  id           uuid primary key default gen_random_uuid(),
  batch_code   text not null unique,
  method_id    uuid not null references growing_methods (id),
  variety_id   uuid not null references varieties (id),
  -- Microgreens only: fixed trays A (left) and B (right).
  tray         text check (tray in ('A', 'B')),
  sown_at      timestamptz not null,
  seed_grams   numeric(10, 2) not null check (seed_grams > 0),
  soaked       boolean not null default false,
  soak_hours   numeric(5, 2),
  medium_id    uuid references mediums (id),
  medium_grams numeric(10, 2),
  -- Auto-filled from the latest purchase, always editable.
  seed_cost    numeric(10, 2),
  medium_cost  numeric(10, 2),
  stage        text not null default 'sow'
                 check (stage in ('sow', 'germination', 'blackout', 'light', 'harvest')),
  status       text not null default 'active'
                 check (status in ('active', 'harvested', 'lost')),
  created_at   timestamptz not null default now()
);

-- One active batch per tray at a time.
create unique index batches_one_per_tray
  on batches (tray)
  where status = 'active' and tray is not null;

create index batches_variety on batches (variety_id);

-- Stage transitions, each with the fields unique to that stage
create table batch_stages (
  id          uuid primary key default gen_random_uuid(),
  batch_id    uuid not null references batches (id) on delete cascade,
  stage       text not null
                check (stage in ('sow', 'germination', 'blackout', 'light', 'harvest')),
  entered_at  timestamptz not null default now(),
  -- Germination: what was stacked on the tray.
  weight_lbs  numeric(5, 2),
  -- Light: hours per day.
  light_hours numeric(4, 1),
  created_at  timestamptz not null default now(),
  unique (batch_id, stage)
);

-- ============================================================
-- Check-ins — one guided flow, twice a day.
-- The unique constraint is what makes "missed check-in" answerable.
-- ============================================================

create table check_ins (
  id          uuid primary key default gen_random_uuid(),
  occurred_on date not null default current_date,
  session     text not null check (session in ('AM', 'PM')),
  person      text not null check (person in ('Michael', 'Kelly')),
  created_at  timestamptz not null default now(),
  unique (occurred_on, session)
);

create table waterings (
  id          uuid primary key default gen_random_uuid(),
  batch_id    uuid not null references batches (id) on delete cascade,
  check_in_id uuid references check_ins (id) on delete set null,
  occurred_at timestamptz not null default now(),
  session     text not null check (session in ('AM', 'PM')),
  person      text not null check (person in ('Michael', 'Kelly')),
  method      text not null check (method in ('Mist', 'Bottom-fill', 'Both')),
  solution    text not null check (solution in ('Plain', 'Nutrient')),
  -- Always measured.
  ph          numeric(3, 1) not null check (ph between 0 and 14),
  -- Only when nutrients were added.
  ec          numeric(4, 2),
  -- Bottom-fill only, kept as written: ¼, 1½, …
  cups        text,
  created_at  timestamptz not null default now(),
  constraint ec_needs_nutrient check (ec is null or solution = 'Nutrient')
);

create index waterings_batch on waterings (batch_id, occurred_at desc);

-- ============================================================
-- Harvest — one cut, but modelled as a child table so a second
-- cut never needs a migration
-- ============================================================

create table harvests (
  id             uuid primary key default gen_random_uuid(),
  batch_id       uuid not null references batches (id) on delete cascade,
  harvested_at   timestamptz not null default now(),
  grams          numeric(10, 2) not null check (grams >= 0),
  overall_rating smallint check (overall_rating between 1 and 10),
  flavor_rating  smallint check (flavor_rating between 1 and 10),
  impressions    text,
  created_at     timestamptz not null default now()
);

create index harvests_batch on harvests (batch_id);

-- ============================================================
-- Notes — written at any point, optionally carried forward to
-- future grows of the same variety + method
-- ============================================================

create table notes (
  id            uuid primary key default gen_random_uuid(),
  batch_id      uuid references batches (id) on delete set null,
  variety_id    uuid not null references varieties (id) on delete cascade,
  method_id     uuid not null references growing_methods (id) on delete cascade,
  -- Null means general — shows on every stage.
  stage         text check (stage in ('sow', 'germination', 'blackout', 'light', 'harvest')),
  body          text not null check (length(btrim(body)) > 0),
  carry_forward boolean not null default false,
  archived      boolean not null default false,
  created_at    timestamptz not null default now()
);

create index notes_carry
  on notes (variety_id, method_id, stage)
  where carry_forward and not archived;

-- ============================================================
-- Photos — files live in storage, rows describe them
-- ============================================================

create table photos (
  id           uuid primary key default gen_random_uuid(),
  batch_id     uuid not null references batches (id) on delete cascade,
  stage        text not null
                 check (stage in ('sow', 'germination', 'blackout', 'light', 'harvest')),
  storage_path text not null unique,
  -- The one shown in the batch timeline.
  is_primary   boolean not null default false,
  taken_at     timestamptz not null default now(),
  created_at   timestamptz not null default now()
);

create index photos_batch on photos (batch_id, taken_at);

-- At most one primary per stage.
create unique index photos_one_primary
  on photos (batch_id, stage)
  where is_primary;

-- ============================================================
-- Row level security
-- Michael and Kelly share one account, so any signed-in user has
-- full access and anonymous requests get nothing.
-- ============================================================

alter table growing_methods      enable row level security;
alter table categories           enable row level security;
alter table mediums              enable row level security;
alter table suppliers            enable row level security;
alter table varieties            enable row level security;
alter table variety_methods      enable row level security;
alter table consumable_purchases enable row level security;
alter table batches              enable row level security;
alter table batch_stages         enable row level security;
alter table check_ins            enable row level security;
alter table waterings            enable row level security;
alter table harvests             enable row level security;
alter table notes                enable row level security;
alter table photos               enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'growing_methods', 'categories', 'mediums', 'suppliers', 'varieties',
    'variety_methods', 'consumable_purchases', 'batches', 'batch_stages',
    'check_ins', 'waterings', 'harvests', 'notes', 'photos'
  ]
  loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (true) with check (true)',
      t || '_authenticated', t
    );
  end loop;
end $$;

-- ============================================================
-- Photo storage
-- ============================================================

insert into storage.buckets (id, name, public)
values ('batch-photos', 'batch-photos', false)
on conflict (id) do nothing;

create policy "batch photos readable by signed in users"
  on storage.objects for select to authenticated
  using (bucket_id = 'batch-photos');

create policy "batch photos writable by signed in users"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'batch-photos');

create policy "batch photos updatable by signed in users"
  on storage.objects for update to authenticated
  using (bucket_id = 'batch-photos');

create policy "batch photos deletable by signed in users"
  on storage.objects for delete to authenticated
  using (bucket_id = 'batch-photos');

-- ============================================================
-- Seed data — the setup as it stands today
-- ============================================================

insert into growing_methods (name, has_workflow, sort) values
  ('Microgreen', true,  1),
  ('NFT',        false, 2),
  ('Kratky',     false, 3);

insert into categories (name, sort) values
  ('Leafy green',   1),
  ('Herb',          2),
  ('Brassica',      3),
  ('Allium',        4),
  ('Legume / shoot', 5),
  ('Grass',         6),
  ('Edible flower', 7),
  ('Fruiting',      8),
  ('Other',         9);

insert into mediums (name) values
  ('Coco fiber'),
  ('Hemp mat');
