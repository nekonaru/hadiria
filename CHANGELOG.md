# Changelog

All notable changes to this project are documented in this file.

## v2.5.2

Conditional fields now behave the same in every form.

### Bug fixes

- **Manual attendance and row editing** also hide conditional fields and disable their inputs. Previously a hidden required field could block native validation even though the server would ignore it.

## v2.5.1

Waitlist position for participants.

### Improvements

- **Waitlist position.** When a check-in lands on the waitlist, the success page and the kiosk screen show the current queue position, counted within the event or session. No schema change.

## v2.5.0

Admin password reset.

### New features

- **Reset a panitia password.** From the users page, an admin generates a temporary password for another account. It is shown once, and every existing session of that account is signed out.

### Improvements

- **Docs.** The admin guide and the README user management row describe the reset flow.

## v2.4.1

Accessibility coverage for the panel 404 page.

### Improvements

- **Axe test for the 404 page.** After the nested-main fix, the accessibility suite now visits a missing event URL and asserts there are no violations, in both the light and dark theme runs.

## v2.4.0

Per-session identity for multi-day events.

### New features

- **Identity scope option.** An event can check its unique identity field once per event (default) or once per session, so the same attendee checks in again on day 2 instead of being rejected as a duplicate.
- **Database-enforced.** Each attendance stores an `identity_key` (`value` or `value::session`), and the unique index guards it, so the guarantee survives concurrent submissions.
- **Session-aware duplicate page.** A repeat check-in shows the proof for that session, not the first one.

### Improvements

- **Backward compatible.** Existing rows backfill `identity_key` from `identity_value`, and the Supabase driver falls back to the legacy shape until migration `0004_identity_scope.sql` is applied.
- **Tests.** Unit tests for the key helper, and the store contract now proves the same identity is allowed across sessions but rejected twice in one session.

### Database

- Supabase deployments should run `supabase/migrations/0004_identity_scope.sql` once. Until then events keep per-event uniqueness.

## v2.3.2

Late-attendance count and small consistency fixes.

### Improvements

- **Late count card.** When a late time is set, the event summary shows how many attendees arrived after it, counted over the whole event through a new contract-tested store method.
- **Kiosk thank-you screen** uses the same animated check as the participant success page.
- **Verification page** formats the event date like the rest of the app.
- **Stable end-to-end suite.** The Playwright expect timeout is 15 seconds, so a busy machine no longer turns slow pages into flakes.

## v2.3.1

Accessibility coverage for dark mode.

### Improvements

- **Dark mode axe test.** The end-to-end accessibility suite now switches to the dark theme and runs axe on the dashboard as well, so both themes stay verified.

## v2.3.0

Conditional fields in the form builder.

### New features

- **Conditional fields.** Any field can be shown only when another field equals a chosen value ("Tampil jika"). The rule is stored in the existing JSON form schema, so no migration is needed.
- **Enforced on both sides.** The participant form and the editor preview hide and disable the field live, while the server skips hidden fields entirely, including their required check.
- **Safe editing.** Removing the trigger field clears the rule from the fields that depended on it, and the editor refuses dangling rules.

### Improvements

- **Unit and end-to-end coverage** for visibility rules: hidden required fields are skipped, visible ones are enforced, and the browser test toggles a conditional field by typing in the trigger.

## v2.2.5

Session coverage and refreshed performance numbers.

### Improvements

- **Session end-to-end test.** Creating a session from the settings tab, seeing it on the participant page and checking in through it are now covered by Playwright.
- **Load test re-run.** `docs/load-test.md` records a second 300-request, 50-concurrency run on a busy machine (zero errors, p95 around 1.0 second) next to the quiet-machine numbers.

## v2.2.4

Final polish: clearer proofs, a kiosk end-to-end test and small UI corrections.

### Improvements

- **Distinct proof filenames.** A per-row proof file now includes the attendee name, so downloads do not overwrite each other.
- **No proof for waitlist rows.** The single-proof route refuses waitlist entries, matching the hidden link.
- **Kiosk end-to-end test.** A kiosk check-in is covered and asserts the next participant form starts empty.
- **Bulk selection clears when the filter changes**, so the count never refers to hidden rows.
- **Proof PDF formatters** are created once per process instead of per proof.
- **Download card** only lists proof chunks when there is attendance to download.
- **Clearer copy:** the attendance table caption covers waitlist rows too, the bulk delete confirmation reads naturally, and the README explains prefill until success.
- **Background poll backs off** on the QR screen when the connection fails, retrying up to every 30 seconds.
- **Manifest scope and id**, an Upstash section in `.env.example`, and the login privacy link uses client navigation.
- **Capacity is visible where it matters:** the projector QR screen shows "dari N kursi", the event summary shows seat usage and a waitlist card, and the kiosk banner lists the capacity.
- **New field types:** time (validated HH:MM) and URL (http or https only) in the form builder.

## v2.2.3

Completion pass: small features finished, docs synced and coverage strengthened.

### New features

- **Per-row proof PDF.** Download one attendee proof from the row menu, even when they lost their original link.
- **Numbered proof downloads.** The settings tab links each 500-proof chunk directly.

### Improvements

- **Clear undo failure.** Restoring a row that clashes with another row explains why instead of hiding it.
- **Reload keeps the QR token** on the blocked participant page.
- **Retry button** in the offline banner.
- **Pure status helpers** (`effectiveEventStatus`, `isPastClose`, `pickActiveSession`) moved to their own module, with tests.
- **More tests** for access helpers, filters, session, status and late export columns, multi-value display and checkbox length.
- **Docs.** README answers and migration steps, the organizer and admin guides, and the architecture notes now describe sessions, capacity, waitlist, co-organizers, offline check-in, invites and session revocation.

## v2.2.2

Audit round 4: fixes from the wave 2 review, plus a QR ticket regression caught in self review.

### Bug fixes

- **Dynamic QR tickets.** An invalid or expired QR token can no longer still receive a fresh attend ticket.
- **Waitlist promotion.** Waitlisted rows have a "Jadikan hadir" action that respects capacity, and a status filter to find them.
- **Password change keeps you signed in.** The current session is reissued with the new hash and a new session version; other devices are signed out.
- **Sessions must be active.** When an event has sessions and none is open, the participant page, kiosk and server action all refuse check-in instead of recording it without a session.
- **Kiosk offline safety.** Kiosk devices never auto-submit a queued submission from a previous participant, and offline kiosk submits are not queued.
- **Invite links are single use** even under concurrent submissions.
- **Old sessions respect revoke-all.** Cookies without a session version count as version 0.
- **Deleted users leave no orphans in SQLite** (memberships, templates, invites are removed like the Supabase cascades).
- **Free-text "other" answers** are restored and remembered correctly.
- **Capacity does not stay over the limit.** A post-insert recount moves the extra row to the waitlist or rejects it.
- **Manual check-in respects the session window.**
- **"Tutup semua event"** includes events you co-organize.

### Improvements

- **Lighter event page.** Tab panels mount on first visit, row editors render only when opened, and audit history is capped at the latest 5 entries.
- **One audit query per event page.**
- **Multi-value answers display readably** (unescaped) in the table and exports.
- **Export notes.** Excel summary says when it follows a filter, and the report PDF notes when it is truncated.
- **Numbered proof chunks** have distinct filenames.
- **Template management.** Saved templates can be deleted from the editor.
- **Invite links are absolute URLs.**
- **Stable accessibility tests.** Playwright runs with reduced motion so axe snapshots are not taken mid-animation.

## v2.2.1

Deep audit of the wave 2 features: fixes found in the new code paths.

### Bug fixes

- **Ticket refresh repeats.** The participant ticket now refreshes every 25 minutes instead of only once.
- **Duplicate lookups are safe.** Idempotency and duplicate-proof lookups no longer crash on databases that predate migration 0003.
- **Free-text answers restore correctly** for select and radio fields with an "other" option.
- **Manual optimistic rows** carry their session, so the session label shows immediately.
- **Attendance totals** count visible waitlist rows correctly instead of showing fewer rows than the total.
- **Session and late-time settings** validate real calendar dates before saving.

### Improvements

- **One audit query per event page** instead of one per row.
- **Active session name** on the projector QR screen.
- **Optimistic role changes** on the users page.
- **Legacy database fallbacks** in the Supabase driver keep check-in, counts and lists working before migration 0003 is applied.

## v2.2.0

Deepening the existing features: sessions, capacity, co-organizers, offline check-in and account controls.

### New features

- **Event sessions.** Split an event into named sessions with their own windows and counts. The active session is picked automatically from the clock on the participant page and kiosk.
- **Capacity and waitlist.** Cap present check-ins per session or event. Overflow joins the waitlist with its own success page instead of an error.
- **Late marker.** Attendance after a set time is badged in the list and marked in exports.
- **Co-organizers.** Owners and admins can invite other organizers to manage an event, and remove them again.
- **Audit trail.** Creates, edits, deletes, restores and flag changes per row are recorded and shown in the row editor.
- **Template library.** Save your own form layouts and reuse them in later events.
- **Offline check-in queue.** Forms filled offline are stored on the device and sent automatically when the connection returns, guarded by an idempotency key so retries never duplicate rows.
- **Friendly duplicate flow.** Checking in twice lands on a "already recorded" page with the original proof.
- **Flagged review tools.** Filter flagged rows, mark them safe one by one or in bulk, and bulk-delete selected rows.
- **Invite links.** Admins can mint single-use 7-day invite links instead of typing a password for a new organizer.
- **Sign out everywhere** revokes every session for the account.

### Improvements

- **Effective status.** Events past their close time read "Lewat waktu" on the dashboard and event page.
- **Exports keep legacy answers.** Renamed or removed fields still appear as extra columns, plus session, status and late columns. Excel exports gain a summary sheet.
- **Batch proof PDF** is generated in parallel batches in numbered chunks of 500.
- **Report PDF** counts only present rows, notes the waitlist, and prints a verification code.
- **Keyboard shortcuts.** `/` focuses search, `g` then `d` or `g` then `n` navigates.
- **Optimistic pinning** on the dashboard, and the saved theme now applies on login and participant pages too.

### Database

- Supabase deployments must run `supabase/migrations/0003_wave2.sql` once (`npm run db:migrate` or the SQL editor). Until then the app keeps working with legacy-shaped writes and reads, but sessions, members, templates and invites stay empty.

## v2.1.3

Critical CSP fix: the production build blocked its own scripts. Plus a second audit pass.

### Bug fixes

- **Content Security Policy.** The previous policy used a nonce with strict-dynamic, but the framework never stamped the nonce, so modern browsers blocked every script and the app ran without JavaScript. The policy now matches what the framework emits, verified by a new end-to-end test that fails on any CSP violation.
- **Supabase paging.** Lists now page past the 1000-row PostgREST cap, so exports, reports and search cover large events in production too.
- **Radio answers** are saved and restored from the checked option, not the first one, including manual optimistic rows.
- **Checkbox options containing commas** round-trip safely through storage, validation and edit forms.
- **Kiosk ticket refresh.** An idle kiosk form reloads itself before the ticket expires.
- **Undo failures are visible.** Restoring a row now reports errors instead of silently discarding the undo bar.
- **Panel 404 landmark.** The panel not-found page no longer nests a second main element.
- **User deletion asks for confirmation** like event deletion does.
- **Export truncation header** now reflects matching rows instead of the raw event total.
- **Export column choice survives filtering** on the attendance tab.
- **Batch proof PDF** generates in parallel batches with a 60 second budget.

### Improvements

- **Dashboard counts** on Supabase use exact head counts instead of transferring every row id.
- **Session fingerprint.** Changing your password signs out other sessions.
- **Login timing** performs the same password work for unknown usernames.
- **Accessibility polish.** Single toast live region, pressed state on QR screen modes, Home and End keys on event tabs.
- **Install hint on Android Chrome** when the native prompt is unavailable.
- **Saved answers are cleared** after a successful check-in on the same device.
- **Removed the unused stats API route** and an outdated health-check note in the admin guide.

## v2.1.2

Bug hunt results: 30 findings fixed across privacy, PDFs, search and navigation.

### Bug fixes

- **Kiosk privacy.** Shared kiosk devices no longer prefill the previous participant answers.
- **Kiosk flagging.** Kiosk check-ins record no device id, so the suspicious count no longer fills with false alarms.
- **PDF text safety.** Names with emoji, CJK or other non-WinAnsi characters no longer fail proof, poster and report PDFs.
- **Attendance ownership.** Deleting or editing a row now verifies the row belongs to the event being managed.
- **User deletion on Supabase.** Manual rows typed by a deleted user keep the row and clear the reference (migration 0002, applied by `npm run db:migrate`).
- **Duplicate identity on edit** now shows the real reason instead of a generic failure.
- **Search parity.** SQLite and Supabase search behave identically, including answer values, JSON keys and non-ASCII names.
- **Dashboard counts** load in one grouped query per store instead of one query per event.
- **Dead duplicate button** removed from event settings.
- **Longer attend ticket** (30 minutes) for long forms.
- **Rate limits** are now per device with a generous per-IP ceiling, so busy campus networks are not blocked.
- **Batch proof PDF** covers up to 500 proofs and states the total when truncated.
- **Flagged statistic** counts the whole event, not only the newest 1,000 rows.
- **Unsaved-change warning** also covers in-app navigation, and saved drafts are cleared reliably on submit.
- **Restore validation.** Restored rows keep their flagged state and reject invalid timestamps.
- **Real calendar validation** for event dates and open/close times.
- **No theme flash** on reload for saved dark or light preferences.
- **Unique edit-form ids** per attendance row, so labels focus the right input.

### Improvements

- **Exact column choice.** Explicitly unchecking every export column now exports no form columns.
- **Editor limits** match the server: 12 fields and 20 options per choice field.
- **QR countdown** follows a server-anchored deadline instead of a free-running timer.
- **Privacy touches.** Verification and success pages are noindex, and the health endpoint reports only status and database type.

## v2.1.1

Deep audit fixes: consistent search everywhere and snappier refresh behavior.

### Bug fixes

- **Search parity.** Looking up attendees by any answer (for example NIM or study program) now returns the same rows on SQLite and Supabase. Search treats `%` and `_` as literal text.
- **Accurate charts.** Event statistics always use the newest 1,000 check-ins, fetched in parallel with the list, and say so when the event has more rows.

### Improvements

- **Share the participant link** from the event summary with the native share sheet or clipboard.
- **Smoother QR screen.** The chime unlocks on the first touch or click and reuses one audio context.
- **Instant refresh on return.** Auto-refresh also fires when the tab becomes visible again.
- **Fresher icons.** The service worker revalidates icons and the logo in the background (cache v2).
- **Success haptic** and install prompt on the check-in success page.

## v2.1.0

A calmer, faster panel: tabbed event pages, instant feedback and fewer dead ends.

### New features

- **Event tabs.** Summary, attendance list and settings on one page, with keyboard support.
- **Dashboard sorting and pinning.** Sort by newest, nearest date or name, and pin important events.
- **Shareable proof.** Share or copy the proof link from the success page.
- **Form drafts.** The event editor warns about unsaved changes and restores drafts from this browser.
- **Optimistic manual check-in.** Manual rows appear at once, then sync with the server.
- **Global toasts.** Success and undo feedback in one accessible toast stack.
- **Remember last username** on the login form.

### Improvements

- **Streaming event page.** The header renders instantly while stats and the list load behind skeletons.
- **Illustrated empty states** and skeleton loading on the dashboard and forms.
- **Uniform button spinners** and focus moved to the result after submit.
- **iOS install hint** with step-by-step Safari instructions.
- **Table captions** and column scopes on the attendance and users tables.
- **Fixed kiosk landmarks.** The kiosk page no longer nests a second main element.

## v2.0.0

The big update: deeper forms, richer operations, verifiable proofs and a more native app.

### New features

- **Deeper form builder.** Sections, per-field max length, editable validation regex, allow-other answers, drag and drop ordering, JSON import and export, and an interactive preview.
- **Event tools.** Duplicate an event with selectable parts, an archive view, and bulk close or delete.
- **Attendance tools.** Undo a deleted row and choose which columns are exported.
- **QR screen modes.** Compact, poster and attendee list, plus an optional chime on new check-ins.
- **Kiosk mode.** A shared-device form for the entrance.
- **Verifiable proofs.** A public verification page linked from a QR on each proof, and a batch proof PDF.
- **Organizer report.** A printable attendance report PDF.
- **Account tools.** Profile editing, role promotion, and invites with a generated password.
- **Stats.** Average arrival time and the busiest hour.

### Improvements

- **Structured logging** of security events without personal data.
- **Request-scoped cache** for repeated event reads.
- **Manifest shortcuts** and PWA polish.
- **E2E coverage** for editing events, plus axe checks.
- **Guides.** Organizer and admin handbooks in `docs/`.

### Usage

Same as before: `npm install`, `npm run seed`, `npm run dev`.

## v1.5.0

A design refresh: design tokens, dark mode, motion and a smoother participant flow.

### New features

- **Automatic dark mode.** Follows the system theme, with a manual toggle that is remembered.
- **Motion system.** Page and row transitions, an animated success check, a counting QR total, a progress ring for the rotating QR, toast and skeleton animations, all respecting reduced motion.
- **Projector polish.** The QR screen shows the last attendee and a countdown ring.
- **Sticky action.** The participant submit button stays reachable on mobile.
- **Better blocked state.** The participant page explains the problem and offers a reload.

### Improvements

- **Design tokens.** Spacing, radius, elevation and status colors are centralized.
- **Fluid typography.** Headings scale with the screen.
- **Accessible contrast.** Dark mode status colors were reworked; Lighthouse accessibility is 1.0 on login and dashboard in both themes.
- **Filter chips.** The dashboard status filter is one tap away.
- **Collapsible manual form.** The event page is shorter.
- **Active navigation.** The current page is marked.
- **Robots file.** Private routes are excluded from indexing.
- **Axe in E2E.** Accessibility violations now fail the test suite.

### Usage

Same as before: `npm install`, `npm run seed`, `npm run dev`.

## v1.4.0

Deeper integration, a smoother native feel, and audit fixes.

### New features

- **Dashboard filters.** Search events by name or location and filter by status.
- **Load more.** The attendee list can grow up to 500 rows without losing the filters.
- **Projector mode.** The QR screen keeps the display awake (Wake Lock) and has a fullscreen toggle.
- **Connection status.** The QR screen shows when it is reconnecting, and the participant page warns when the phone is offline.
- **Password visibility.** Show or hide the password on the login form.
- **Faster entry.** The first field of the participant form is focused automatically.

### Improvements

- **Shared export builder.** CSV and XLSX are built from one tested function.
- **Accurate flagged count.** The counter now covers every loaded row, not just the first page.
- **Cache cap.** The service worker keeps at most 80 static entries.
- **Cleaner manual form.** Fields reset after a successful check-in.

### Bug fixes

- **Organizer name in exports.** The "Diinput oleh" column showed the user id instead of the organizer name.

### Usage

Same as before: `npm install`, `npm run seed`, `npm run dev`.

## v1.3.0

Organizer tools, hardening and a richer participant experience.

### New features

- **User management.** An admin page to add and remove organizer accounts, and every organizer can change their password.
- **Event editing.** Change the title, time, location and form after creation, or duplicate an event.
- **Attendance filters.** Search by name or NIM, filter by method, and the exports follow the filter.
- **Row corrections.** Edit or delete a single attendance row from the event page.
- **QR poster.** A printable A4 PDF poster for static QR events.
- **Excel export.** XLSX next to CSV.
- **Privacy page.** What is stored, why, and how to get it removed.
- **Installable on the phone.** An install button appears when the browser supports it.

### Improvements

- **Configurable rate limit store.** Upstash Redis when configured, in-memory otherwise.
- **CSP with a nonce.** A per-request script nonce via `proxy.ts`.
- **Hardened session cookie.** `__Host-` prefix in production.
- **Accessibility.** Heading order fixed and text contrast raised; Lighthouse accessibility 1.0 on the dashboard and participant pages.
- **End-to-end tests.** Playwright runs the real flows in CI.
- **Load test.** A repeatable script with recorded results.
- **Uptime check.** A scheduled production health check.
- **Daily and hourly stats.** Attendance breakdown on the event page.

### Usage

Same as before: `npm install`, `npm run seed`, `npm run dev`.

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
