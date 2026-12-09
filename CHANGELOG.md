# Changelog

All notable changes to this project are documented in this file.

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
