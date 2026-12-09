# Spec: Hadiria MVP

## Goal

Replace paper attendance books and guest books at events with a QR-driven form.
An organizer creates an event, configures the form fields, shows a QR code, and
attendees scan, fill and submit. Records land in a database with timestamps and
can be monitored live and exported.

## Personas

- **Organizer (panitia).** Has an account. Creates events, opens and closes
  attendance, monitors entries, exports data.
- **Attendee or guest.** Has no account. Scans a QR code, fills one short form,
  is done.

## Inputs

- Event details: title, description, location, date, open and close time.
- Form schema: ordered field list with label, type, required flag, options
  (for select fields) and a pattern (for validation).
- Identity field: the field checked for uniqueness per event (for example
  `nim` or `email`). Optional.
- QR mode: `static` or `dynamic`.
- Attendee answers.

## Outputs

- Attendance records with timestamp, method (`qr` or `manual`), device id and
  a flag for suspicious input patterns.
- CSV export: fixed columns (time, name, method, input by) plus one column per
  form field.
- Live counters for the organizer screen.

## Functional requirements

- **FR1 Auth.** Organizer logs in with username and password. Sessions use a
  signed, `httpOnly` cookie. Protected pages redirect to `/login`.
- **FR2 Events.** Create, list, open, close and edit events. An event belongs
  to the organizer who created it. Admins can see all events.
- **FR3 Form builder.** Add, remove, reorder fields. Types: text, number,
  email, phone, select. Required toggle. Default templates: attendance
  (Nama, NIM, Prodi) and guest book (Nama, Instansi, Jabatan, Email, No HP).
- **FR4 QR screen.** Full-screen page with a large QR code, event title and
  live attendee count. In dynamic mode the token rotates every 30 seconds.
- **FR5 Attend.** The participant page shows event info plus the form. Prefill
  previous answers from localStorage. Submitting shows a green confirmation
  with name and time, plus a signed PDF proof of attendance that stays
  downloadable for 24 hours.
- **FR6 Duplicate guard.** When an identity field is set, a second submission
  with the same value is rejected with a friendly message. Enforced by a
  unique index in the database, not only in code.
- **FR7 Time window.** Submissions outside the open and close time are
  rejected with a message that says when attendance opens.
- **FR8 Manual attendance.** Organizer can add a record by hand. It is marked
  as `manual` with the organizer name.
- **FR9 Export.** CSV download for the event owner, UTF-8 with BOM and
  formula-injection escaping.
- **FR10 Live count.** The QR screen and event page poll for updates every
  few seconds.

## Non-functional requirements

- Runs natively on Windows with Node.js LTS, no Docker, no external service
  for local development (SQLite driver).
- Production driver: Supabase (Postgres). Selected by environment variables.
- Participant page is mobile-first, lightweight and readable on old phones.
- UI copy is Indonesian.
- No em dash or en dash anywhere in the repository.
- MIT license.

## Security constraints

- All input validated on the server.
- Passwords hashed with scrypt.
- Rate limit on login and on the attend endpoint.
- Dynamic QR tokens are HMAC signed per event and per time slot, with one
  slot of tolerance. Attend tickets are short-lived signed tokens.
- Secrets only in environment variables.

## Done criteria (machine-checkable)

- `npm run lint` exits 0.
- `npm run test` passes the full suite.
- `npm run build` succeeds.
- A duplicate identity submission is rejected and the database keeps one row.
- A submission with an expired QR token is rejected.
- A submission outside the time window is rejected.
- A protected page redirects to `/login` without a session.
- The CSV export starts with a UTF-8 BOM and neutralizes cells starting with
  `=`, `+`, `-`, `@`.
- The dev server starts with `npm run dev` and the participant page renders.
