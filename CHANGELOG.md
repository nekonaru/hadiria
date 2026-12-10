# Changelog

All notable changes to this project are documented in this file.

## v1.2.0

Installable PWA, a tidier architecture and cached QR rendering.

### New features

- **Installable app.** Manifest, icons and a service worker with an offline page.
- **Native-feeling UI.** Safe areas, touch targets, focus rings, reduced motion, loading, error and not-found states, and a toast for manual check-in.
- **Accessibility.** Main landmarks on every page and better input hints.

### Improvements

- **Validated environment.** One module for every environment variable with a clear failure message.
- **Shared driver contract.** One test suite runs against SQLite and Supabase, so the drivers cannot drift.
- **Cursor pagination.** Attendance lists page by time instead of loading everything.
- **QR render cache.** Repeated renders for the same slot reuse the generated SVG.
- **Architecture docs.** `docs/architecture.md` explains the layers.

### Usage

Same as before: `npm install`, `npm run seed`, `npm run dev`.

## v1.1.0

Richer forms: more field types, six templates and a friendlier editor.

### New features

- **More field types.** Long text, multiple choice, checkboxes and date, next to text, number, email, phone and dropdown.
- **Six templates.** Attendance, guest book, seminar, organization meeting, class and competition.
- **Options editor.** Edit each choice option in its own input, add or remove options.
- **Duplicate field.** Clone a field with a new key in one click.
- **Help text.** Add a short hint under any field, shown to the participant.
- **Live preview.** See the participant form as it will render before opening the event.
- **Editor validation.** The save button stays disabled while labels or options are invalid.

### Improvements

- **Shared field renderer.** The participant form and the manual check-in form now use the same component.

### Usage

Same as before: `npm install`, `npm run seed`, `npm run dev`.

## v1.0.0

Hadiria v1.0.0 brings QR attendance and a configurable guest book to campus events.

### New features

- **Event dashboard.** Create events with a title, date, location and an open and close window for attendance.
- **Configurable form.** Start from an attendance or guest book template, then add, reorder, require or remove fields.
- **Static or dynamic QR.** Dynamic mode rotates the QR every 30 seconds and rejects old photos.
- **Participant page.** Scan, fill and submit with no account and no install, and the fields are remembered on the next visit.
- **Duplicate guard.** One NIM or email can only check in once per event, enforced by a database unique index.
- **Manual check-in.** Mark someone present by hand when a phone fails, recorded with the organizer name.
- **Attendance proof.** After check-in, the participant can download a signed PDF proof of attendance, valid for 24 hours.
- **Live count.** The projector screen and the event page refresh attendance on their own.
- **CSV export.** One click, Excel-ready, with formula injection protection.
- **Device flag.** Rows from one device submitting many identities are marked for review.

### Improvements

- **Indonesian UI.** Mobile-first pages with plain language and clear error messages.
- **Zero-setup local development.** The app runs on the SQLite driver built into Node.js, and switches to Supabase when its environment variables are set.

### Usage

Run `npm install`, `npm run seed` and `npm run dev`, then open http://localhost:3000 and log in with the seeded organizer account.
