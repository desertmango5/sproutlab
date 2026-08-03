# SproutLab

Grow records for a small indoor farm.

Two 1020 microgreen trays today; a 12-cell propagation tank and a 17-site
NFT system later, once they've been run for real. See [SPEC.md](SPEC.md)
for the decisions behind the design.

## Stack

Next.js 16 · React 19 · Tailwind v4 · TypeScript · Supabase (Postgres, auth,
storage) · installable PWA · deployed on Vercel.

## Running locally

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL and publishable key
npm run dev
```

The app requires a signed-in user for everything except `/login`. Create the
account from the Supabase dashboard under Authentication → Users; there is no
public sign-up, by design.

## Database

The schema lives in [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql).
Run it once in the Supabase SQL Editor. It creates the tables, row level
security policies, the private `batch-photos` storage bucket, and seeds the
lookup tables.

Row level security gives any signed-in user full access — Michael and Kelly
share one account — and denies anonymous requests entirely.

## Deploying

1. Push to GitHub
2. Import the repository in Vercel
3. Add both variables from `.env.example` under Settings → Environment Variables
4. Deploy

The build requires no other configuration.

## Icons

App icons are generated from a single vector source:

```bash
node scripts/make-icons.mjs
```

## Notes

- All measurements are set in tabular figures, so columns of numbers align
- A tray card carries the light that tray is actually receiving — germination
  and blackout render dark, light glows, harvest is warmest
- The service worker never caches page data. Offline shows an offline page
  rather than a stale reading
- Dates, sessions and day counts resolve in the farm's timezone
  (`America/Phoenix`), never the server's — Vercel runs in UTC, which would
  otherwise roll the app over to tomorrow every afternoon
