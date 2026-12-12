<div align="center">
  <img src="assets/hadiria-mark.png" alt="Hadiria logo" width="120" />
  <h1>Hadiria: QR Attendance and Guest Book</h1>
  <p><b>Turn any event into a QR check-in with a form you design, live attendance counts,<br/>
  and a tidy CSV export. No account for attendees.</b></p>

  <a href="https://github.com/nekonaru/hadiria/releases"><img src="https://img.shields.io/github/v/release/nekonaru/hadiria?style=flat-square&color=blue" alt="Release" /></a>
  <a href="https://github.com/nekonaru/hadiria/actions/workflows/ci.yml"><img src="https://github.com/nekonaru/hadiria/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Next.js_16-TypeScript-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js and TypeScript" />
  <img src="https://img.shields.io/badge/Platform-Web-0F2A43?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License" />
  <img src="https://img.shields.io/badge/Status-Active-brightgreen?style=flat-square" alt="Status" />
</div>

<br />

**English** | [Bahasa Indonesia](README.id.md)

> [!NOTE]
> Hadiria runs locally with zero configuration: no database service and no account. When Supabase environment variables are set, it switches to Supabase Postgres automatically.

---

## Table of Contents

- [About](#about)
- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [Usage](#usage)
- [Configuration](#configuration)
- [Project Structure](#project-structure)
- [Development](#development)
- [Testing](#testing)
- [Security](#security)
- [Continuous Integration](#continuous-integration)
- [FAQ](#faq)
- [Author](#author)
- [License](#license)

---

## About

**Hadiria** replaces the paper attendance book and guest book at campus events. An organizer creates an event, designs the form (starting from an attendance or guest book template), and shows a QR code on a projector. Attendees scan it with their phone camera, fill the form once, and are done: no account, no install. Every entry lands in the database with a timestamp, the organizer watches the count live, reviews flagged rows, and exports everything as CSV.

> _"One QR, one short form, and the paper book is gone."_

---

## Features

### Attendance

| Feature | Description |
|---------|-------------|
| **QR check-in** | Attendees scan with the phone camera and fill a mobile-first form |
| **Static or dynamic QR** | Static keeps one code for the event; dynamic rotates every 30 seconds so a shared photo expires |
| **Duplicate guard** | A chosen identity field (NIM, email) can only check in once per event, enforced by a unique index in the database |
| **Time window** | Check-in only works between the open and close time |
| **Manual check-in** | Organizers mark someone present by hand, recorded with the organizer name |
| **Sessions** | Split one event into named sessions (days or waves) with their own windows, counts and export column |
| **Capacity and waitlist** | Cap present check-ins per session or event; overflow joins a waitlist instead of failing |
| **Late marker** | Rows after a set time show a late badge in the list and export |
| **Co-organizers** | Invite other organizers to manage one event with you, removable any time |
| **Audit trail** | Create, edit, delete, restore and flag actions are recorded per row |
| **Offline queue** | A participant form filled offline is stored on the device and sent automatically when back online, protected by an idempotency key |
| **Duplicate friendly** | A repeat check-in lands on a "already recorded" page with the original proof instead of a dead-end error |

### Forms and guest book

| Feature | Description |
|---------|-------------|
| **Form builder** | Add, remove, reorder, duplicate and require fields: text, long text, number, email, phone, dropdown, multiple choice, checkboxes, date, time and URL |
| **Templates** | Six starters: attendance, guest book, seminar, organization meeting, class and competition |
| **Options and help** | Edit each choice option one by one and add a short help text under any field |
| **Live preview** | See the participant form exactly as it will render before the event opens |
| **Configurable identity** | Pick which field must be unique, or none at all for an open guest book (single-value fields only). Uniqueness can be per event or per session for multi-day events |
| **Conditional fields** | Show a field only when another field equals a chosen value; the server validates the same rule |
| **Prefill** | Answers are remembered on the same phone until the check-in succeeds (localStorage, never the server); kiosk devices never prefill |

### Organizer dashboard

| Feature | Description |
|---------|-------------|
| **Event cards** | Status (draft, open, closed), date and attendance count per event |
| **Full-screen QR** | Projector-ready screen with a large QR, event name and a live count |
| **Live refresh** | QR screen and event page update on their own every few seconds |
| **Attendee list** | Latest entries with time, name, method and the submitted data |
| **Device flag** | Rows from a device that submits many different identities are marked for review |
| **Search and filters** | Find an attendee by name or NIM, filter by method, and the exports follow the filter |
| **Row corrections** | Edit or delete a single attendance row |
| **Event editing** | Change details and form after creation, or duplicate an event |
| **Dashboard filters** | Search events by name or location and filter by status |
| **User management** | Admins add, invite, reset the password of, or remove organizer accounts; everyone can change their own password |

### Data and export

| Feature | Description |
|---------|-------------|
| **CSV export** | UTF-8 with BOM (Excel-ready) and formula injection protection |
| **Excel export** | XLSX next to CSV |
| **QR poster** | Printable A4 PDF poster for static QR events |
| **PDF proof** | Attendees download a signed proof of attendance, valid for 24 hours |
| **Two database drivers** | Built-in SQLite for local work, Supabase Postgres in production |

### Access and security

| Feature | Description |
|---------|-------------|
| **Organizer login** | Username and password with a signed httpOnly session cookie |
| **Password hashing** | scrypt with a random salt |
| **Rate limiting** | On login and on the check-in endpoint |
| **Ownership rules** | Organizers only see and manage their own events; admins see all |

### Web app

| Feature | Description |
|---------|-------------|
| **Installable (PWA)** | Add to home screen, standalone window, app icons and a manifest |
| **Offline page** | A cached page explains that check-in needs internet |
| **Native feel** | Safe areas, 44 px touch targets, visible focus rings, reduced motion support, loading and error states |
| **Dark mode** | Follows the system theme, or switch manually and the choice is remembered |
| **Subtle motion** | Page, row, toast and success animations that respect reduced motion |
| **Install prompt** | Install button on the participant page when the browser supports it |
| **Projector mode** | The QR screen keeps the display awake and can go fullscreen |
| **Connection status** | The QR screen shows when it reconnects, and the participant page warns when offline |
| **Privacy page** | What is stored, why, and how to ask for removal |
| **Accessible pages** | Main landmarks, labelled inputs, live counters and clear error messages |

---

## Requirements

| Dependency | Minimum Version | Notes |
|------------|-----------------|-------|
| **Node.js** | 24 | Required to run from source. Local development uses the built-in SQLite driver |
| **npm** | 11 | Ships with Node.js |
| **Supabase project** | - | Optional, only for production deployment |
| **Modern browser** | - | Chrome, Edge, Firefox or Safari. Attendees only need the phone camera and a browser |

> [!TIP]
> If you only want to try it on your own machine, you do not need Supabase or any database service. The app creates a local SQLite file on first run.

### Never used a terminal? Start here

<details>
<summary><b>How to open a terminal</b></summary>

**Windows**

1. Press the **Windows** key, type `PowerShell`, then press **Enter**
2. A blue window opens. That is where you type commands

**macOS**

1. Press **Cmd + Space**, type `Terminal`, then press **Enter**

**Linux**

1. Open the application menu and search for `Terminal`

Every `npm ...` or `git ...` command in this guide is typed in that window, followed by **Enter**.

</details>

---

## Installation

### Option A: Run locally (easiest)

1. Clone the repository

```bash
git clone https://github.com/nekonaru/hadiria.git
cd hadiria
```

2. Install dependencies

```bash
npm install
```

3. Create the organizer account

```bash
npm run seed
```

4. Start the app

```bash
npm run dev
```

5. Open http://localhost:3000 and log in with `admin` / `admin12345`

> [!IMPORTANT]
> The seed creates `admin` with password `admin12345`. Set `ADMIN_PASSWORD` before seeding to choose another password, and change it before a real event.

### Option B: Build and deploy (for production)

#### 1. Check the production build

```bash
npm run build
npm start
```

#### 2. Deploy to Vercel

Import the repository on [Vercel](https://vercel.com) and deploy. Set the environment variables from [Configuration](#configuration) in the project settings.

#### 3. Use Supabase as the production database

1. Create a free project on [Supabase](https://supabase.com)
2. Open the SQL editor and run every file in `supabase/migrations` in order (`0001_init.sql`, `0002_input_by_set_null.sql`, `0003_wave2.sql`), or run `npm run db:migrate` with `DATABASE_URL` set
3. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel
4. Create the first organizer with `npm run seed` while those variables are set

> [!IMPORTANT]
> `APP_SECRET` is required in production. The app refuses to sign sessions without it. Generate one with `openssl rand -hex 32` or any long random string.

---

## Usage

### First launch

1. Log in as the organizer
2. Press **Buat event**, choose a template (attendance or guest book), adjust the fields
3. Press **Buat event** again to save, then open **Layar QR** on the projector
4. Attendees scan the QR and fill the form

> [!NOTE]
> Dynamic QR mode rotates the code every 30 seconds. A scanned page stays usable for 30 minutes while the attendee types.

### Everyday use

- Watch the count on the QR screen or the event page; both refresh on their own
- Use **Absen manual** when a phone cannot scan
- Review rows marked **Cek** (one device, many identities)
- Close attendance when the event ends, then press **Export CSV**
- The PDF proof is offered to each attendee right after check-in

---

## Configuration

| Variable | Required | Purpose |
|----------|----------|---------|
| **APP_SECRET** | Production | Signs session cookies, QR tickets and proof links. Use a long random string |
| **SUPABASE_URL** | Optional | Switches the data layer to Supabase Postgres |
| **SUPABASE_SERVICE_ROLE_KEY** | Optional | Server-only key for Supabase. Never expose it to the browser |
| **DATABASE_FILE** | Optional | SQLite file path, defaults to `data/hadiria.db`. Setting it forces SQLite even when Supabase is configured |
| **NEXT_PUBLIC_APP_URL** | Optional | Absolute base URL inside QR codes. Falls back to the request host |
| **UPSTASH_REDIS_REST_URL** | Optional | Shared rate limit store for multi-instance deployments |
| **UPSTASH_REDIS_REST_TOKEN** | Optional | Shared rate limit store for multi-instance deployments |
| **ADMIN_USERNAME** | Optional | Seed values for `npm run seed` |
| **ADMIN_PASSWORD** | Optional | Seed values for `npm run seed` |
| **ADMIN_NAME** | Optional | Seed values for `npm run seed` |

---

## Project Structure

```
hadiria/
├── src/
│   ├── app/
│   │   ├── (panel)/                  # organizer pages (logged in)
│   │   │   ├── account/             # change password
│   │   │   ├── dashboard/
│   │   │   ├── events/[id]/          # detail, edit, manual form, export, poster
│   │   │   ├── events/new/           # event + form builder
│   │   │   ├── users/                # admin account management
│   │   │   └── layout.tsx
│   │   ├── a/[id]/                   # participant form, success page, PDF proof
│   │   ├── api/events/[id]/          # QR token, health
│   │   ├── events/[id]/screen/       # full-screen QR for the projector
│   │   ├── login/
│   │   ├── offline/                 # PWA offline page
│   │   ├── privasi/                 # privacy and data page
│   │   ├── globals.css              # design system
│   │   ├── icon.svg
│   │   └── layout.tsx
│   ├── components/                  # shared client components
│   ├── lib/
│   │   ├── actions/                 # server actions: auth, events, users, attend
│   │   ├── auth/                    # password hashing, session, current user
│   │   ├── db/                      # types, errors, SQLite driver, Supabase driver
│   │   ├── events/                  # form schema, templates, filters
│   │   ├── proof/                   # signed proof token and PDF builder
│   │   ├── qr/                      # HMAC QR tokens, tickets, SVG rendering
│   │   ├── shared/                  # CSV, WIB formatting, rate limit
│   │   └── env.ts                   # validated environment
│   └── proxy.ts                     # CSP nonce per request
├── assets/                          # logo used by this README
├── docs/                            # architecture, load test, feature specs
├── e2e/                             # Playwright end-to-end tests
├── public/                          # logo, icons, service worker
├── scripts/                         # seed, migrate, load test, secret scan
├── supabase/migrations/             # Postgres schema for production
├── tests/                           # unit and store contract tests
├── .github/workflows/               # ci.yml, uptime.yml
├── .env.example
├── AGENTS.md
├── CHANGELOG.md                     # changelog (English)
├── CHANGELOG.id.md                  # changelog (Bahasa Indonesia)
├── LICENSE
├── README.md                        # documentation (English)
├── README.id.md                     # documentation (Bahasa Indonesia)
├── next.config.ts
├── package.json
├── playwright.config.ts
└── vitest.config.mts
```

---

## Development

### Adding a new form field type

1. Add the type to `FieldType` in `src/lib/db/types.ts`
2. Add it to `formFieldSchema` and `validateAnswers` in `src/lib/events/schema.ts`
3. Render it in `src/app/a/[id]/attend-form.tsx` and `src/app/(panel)/events/[id]/manual-form.tsx`
4. Add a test in `tests/validate.test.ts`

### Switching between the local and Supabase database

- Without `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, the app uses `data/hadiria.db`
- With both variables set, every query goes to Supabase instead
- Both drivers implement the same `Store` interface in `src/lib/db/types.ts`, so a new query is added in two places, `sqlite.ts` and `supabase.ts`

> [!WARNING]
> `data/hadiria.db` is local data and is never committed. Do not delete it while an event is running.

---

## Testing

Verification before every push, all must be clean:

```bash
npm run lint
npm run test
npm run test:coverage
npm run build
npm run e2e
npm run loadtest -- "http://localhost:3000/a/<event-id>" 300 50
```

| Check | Requirement |
|-------|-------------|
| `npm run lint` | Zero errors, zero warnings |
| `npm run test` | The full suite passes |
| `npm run test:coverage` | Coverage thresholds met: 85% lines, 85% statements, 80% functions, 75% branches |
| `npm run build` | Production build succeeds |
| `npm run e2e` | Playwright end-to-end suite passes (needs a build and a seeded database) |
| `npm run loadtest -- <url>` | Prints latency percentiles for the participant page |

The Supabase contract suite also runs when `SUPABASE_URL` and a service key are set. Load test numbers from this machine are recorded in [`docs/load-test.md`](docs/load-test.md).

Lints are enforced through `eslint.config.mjs` with the Next.js core web vitals and TypeScript rules.

---

## Security

Sessions are signed httpOnly cookies, passwords are hashed with scrypt, every input is validated on the server, QR tokens are HMAC signed per event and rotate over time, proof links are signed and expire, and dependencies are audited in CI.

> [!NOTE]
> Found a vulnerability? Report it privately through [SECURITY.md](SECURITY.md), not in a public issue.

---

## Continuous Integration

| Workflow | Purpose |
|----------|---------|
| `ci.yml` | Lint, secret scan, dependency audit, tests with coverage, production build, and Playwright end-to-end tests on every push and pull request |
| `uptime.yml` | Checks the production health endpoint every 15 minutes |

---

## FAQ

<details>
<summary><b>Do attendees need an account or an app?</b></summary>

No. They scan the QR with the phone camera and fill the form in the browser. Nothing to install.

</details>

<details>
<summary><b>What stops someone from sending the QR photo to a friend?</b></summary>

In dynamic mode the QR changes every 30 seconds and an old token is rejected after one slot. The form page then issues a short-lived ticket, so a slow typist is not punished, while a stale photo is. One device submitting many identities is also flagged for the organizer.

</details>

<details>
<summary><b>Can I use it without Supabase?</b></summary>

Yes, locally. For production you need a database that persists, and Supabase is the supported free option. Vercel's filesystem is ephemeral, so a local SQLite file would lose data there.

</details>

<details>
<summary><b>Where is attendee data stored?</b></summary>

Only in your own database (SQLite or your Supabase project). There is no analytics or third-party tracking in the app.

</details>

<details>
<summary><b>How do I change the organizer password?</b></summary>

There is an account page for profile and password changes, plus "sign out everywhere" to revoke every session. Set `ADMIN_PASSWORD` before running `npm run seed` on a fresh database.

</details>

<details>
<summary><b>Can one event have multiple sessions or days?</b></summary>

Yes. An event can be split into named sessions (for example one per day or per wave), each with its own open and close window. The active session is chosen from the clock, attendance records its session, and exports include a session column. Without sessions, check-in follows the event window.

</details>

---

## Author

<div align="center">

| [![Nicolas Dwi Dharma](https://github.com/nekonaru.png?size=100)](https://github.com/nekonaru) |
|:---:|
| **Nicolas Dwi Dharma** |
| [github.com/nekonaru](https://github.com/nekonaru) |

</div>

---

## License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more information.
