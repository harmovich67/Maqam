# رواق · Riwaq

A rental marketplace for brokers, tenants and a super admin. Plain JavaScript (no TypeScript), Next.js App Router.

## Run it

```bash
npm install
npm run dev        # or: npm run build && npm start
```

First request creates `data/riwaq.db` (SQLite) and seeds demo data.

## Demo accounts

Password for all three: `Riwaq@2026`

| Role | Email |
| --- | --- |
| Broker | broker@riwaq.app |
| Super admin | admin@riwaq.app |
| Tenant | tenant@riwaq.app |

More brokers: salma@riwaq.app, karim@riwaq.app. Second tenant: omar@riwaq.app.

## Database: SQLite now, Neon later

The whole app talks to `lib/db/index.js`, which picks a driver:

- **No `DATABASE_URL`** → SQLite (`better-sqlite3`), file at `SQLITE_PATH` or `./data/riwaq.db`. This is the default, and what runs locally.
- **`DATABASE_URL` set** → Postgres through Neon's serverless driver (`@neondatabase/serverless`). Used on Vercel, where the filesystem is read-only and SQLite writes would vanish.

Schema lives in `lib/db/schema.js` in both dialects; queries are written once with `?` placeholders and translated for Postgres. Tables are created and seeded on first request, so a fresh Neon database fills itself.

To force a driver: `DB_DRIVER=sqlite` or `DB_DRIVER=pg`.

## Environment

```
AUTH_SECRET=...        # signs the session cookie; set this in production
DATABASE_URL=...       # Neon connection string; omit for SQLite
SQLITE_PATH=./data/riwaq.db
```

## Live tours (WebRTC)

`/live/<tourId>` is the in-app room. The broker and the tenant each open it from the request in their inbox; the broker's acceptance sets that link.

- Signaling: `signals` table in the same database. `GET /api/live/<id>/signals` is an SSE stream that polls the table every 350ms server-side and pushes new offers, answers and ICE candidates; `GET /api/live/<id>/signals/poll` is the polling fallback the client switches to if the stream drops. Vercel cannot hold a socket open, so the database is the queue.
- ICE: Google + Twilio STUN always. TURN comes from env so it can be swapped without a code change:

```
NEXT_PUBLIC_TURN_URLS=turn:openrelay.metered.ca:80,turn:openrelay.metered.ca:443,turn:openrelay.metered.ca:443?transport=tcp
NEXT_PUBLIC_TURN_USERNAME=...
NEXT_PUBLIC_TURN_CREDENTIAL=...
```

Currently Metered's free Open Relay. The upgrade path is Cloudflare Realtime TURN (1 TB/month free, `stun.cloudflare.com` unlimited), which needs a Cloudflare account and token.

- Hanging up posts a `bye` signal so the other side sees "call ended", and closes the tour (`completed` for the broker, `cancelled` for the tenant).

## Deploy

```bash
npx vercel deploy --prod
```

Needs `DATABASE_URL` (Neon) in the project environment, otherwise writes have nowhere to land.

## Map

```
app/
  page.js                  home
  explore/                 search + filters
  listing/[id]/            gallery, 3D tour, inquiry
  login/ signup/           auth
  app/                     dashboard shell (sidebar on desktop, bottom nav on phone)
    listings/              broker CRUD + admin all
    admin/                 approvals, brokers, categories
    saved/ inbox/ account/
lib/
  db/                      driver switch, schema, seed
  actions.js               server actions (auth, listings, favourites, admin)
  queries.js               reads
components/                UI + Apartment3D (react-three-fiber) + Tour3D (lazy wrapper)
```
