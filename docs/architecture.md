# Architecture

Hadiria is a single Next.js application that serves both pages and mutations. There is no separate backend service.

```text
Browser (participant or organizer)
  |
  v
Next.js App Router on Vercel
  |-- Server Components: read data, render pages
  |-- Server Actions: validate, authorize, write data
  |-- Route Handlers: QR token, CSV export, PDF proof
  |
  v
Store interface (src/lib/db/types.ts)
  |-- SQLite driver (node:sqlite)        local development and tests
  |-- Supabase driver (PostgREST)        production
  |
  v
Database (data/hadiria.db or Supabase Postgres)
```

## Layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| Pages and layouts | `src/app` | Routing, rendering, redirects |
| Server actions | `src/lib/actions` | Auth checks, input validation, mutations |
| Domain logic | `src/lib/events`, `src/lib/qr`, `src/lib/proof` | Form schema, QR tokens, tickets, proof PDF |
| Data access | `src/lib/db` | Store interface, SQLite driver, Supabase driver, row mapping, errors |
| Session | `src/lib/auth` | Password hashing, signed cookie, current user |
| Shared utilities | `src/lib/shared` | CSV, WIB formatting, rate limit |
| Configuration | `src/lib/env.ts` | One validated place for environment variables |

## Request flow

Participant check-in:

1. Organizer shows `/events/[id]/screen`. The QR contains `/a/[id]` and, in dynamic mode, a signed `t` token (HMAC per 30 second slot).
2. `/a/[id]` verifies the token, checks the time window (and the active session, if any), and issues a short-lived signed ticket (30 minutes) into the form. The form also carries a per-attempt `client_uuid`; the unique partial index on `(event_id, client_uuid)` makes offline retries idempotent.
3. Submitting runs `attendAction`: it verifies the ticket, the window and the rate limit, validates the answers, sets a device cookie, then writes through the Store.
4. The unique index `(event_id, identity_value)` rejects duplicates even under concurrent requests. A successful write redirects to `/a/[id]/sukses?p=<proof token>`.
5. The proof token is signed with `APP_SECRET`, expires in 24 hours, and unlocks the PDF at `/a/[id]/bukti`.

Organizer flow:

1. `loginAction` verifies the scrypt hash and sets an HMAC signed, httpOnly cookie.
2. Every panel page calls `requireUser`; every event action re-checks ownership through `loadOwnedEvent`.
3. Route handlers (`token`, `export.csv`) verify the session and access (owner, co-organizer, or admin) themselves, never relying on the UI.

## Database drivers

- `Store` is the contract: users, events, attendances.
- The SQLite driver uses the built-in `node:sqlite` module, loaded lazily so serverless runtimes that only use Supabase never touch it.
- The Supabase driver maps camelCase objects to snake_case columns (`supabase-mapping.ts`) and is server-only: the service key never reaches the browser.
- `tests/store-contract.ts` is one suite run against SQLite always, and against Supabase when its environment variables are present. This keeps the drivers from drifting.

## Sessions, capacity and offline check-in

- Sessions (`event_sessions`) split an event into windows. When an event has sessions, check-in requires an active one, and attendance rows carry `session_id`.
- Capacity is checked before insert and reconciled after it, so simultaneous submissions cannot leave the seat count over the limit. Overflow becomes a `waitlist` row with its own success page, and organizers promote it later.
- Identity uniqueness is enforced on `attendances.identity_key`. By default that equals the identity value, so one row per event. With per-session identity, the key also contains the session id, so a multi-day attendee can check in once per session while the unique index still guards every write.
- Offline submissions are queued in `localStorage` with a `client_uuid`. The unique partial index on `(event_id, client_uuid)` makes retries idempotent. Kiosk devices never queue or auto-submit on behalf of a previous participant.
- Co-organizers are rows in `event_members`; `canAccessEvent` accepts the owner, members and admins, while destructive actions stay owner-only.

## Time handling

All timestamps are stored as UTC ISO strings. Datetime inputs are interpreted as Asia/Jakarta (UTC+7, no DST) and converted on the server. Display always uses `Asia/Jakarta`.

## Security boundaries

- The participant page never talks to the database directly; everything goes through server actions.
- Secrets (`APP_SECRET`, Supabase service key) live only in server-side environment variables.
- QR and proof tokens are HMAC signed with per-event or app secrets, with expiry and timing-safe comparison.
- Rate limits protect login and check-in. The in-memory counter is per instance, which is a known limit on serverless.

## How to extend

- **New field type:** `FieldType` in `src/lib/db/types.ts`, `formFieldSchema` and `validateAnswers` in `src/lib/events/schema.ts`, render in `src/components/form-field-input.tsx`, add a test in `tests/fields.test.ts`.
- **New store method:** add it to `Store` in `src/lib/db/types.ts`, implement it in both drivers, and cover it in `tests/store-contract.ts`.
- **New page:** add it under `src/app`, call `requireUser` when it belongs to the organizer, and keep the UI copy Indonesian.
