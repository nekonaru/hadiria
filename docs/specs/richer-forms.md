# Spec: Richer forms (v1.1.0)

## Goal

Make the event form feel like a light Google Form: more field types, more ready-made templates, and a friendlier editor.

## Inputs

- Template choice (six starters).
- Ordered field list with label, type, required, options, help text.
- Optional identity field.

## Outputs

- Stored `form_schema` (unchanged JSON shape, new type values).
- Participant answers per field, with multi-value checkbox answers joined as `A, B`.
- CSV columns in form order.

## Functional requirements

- **Field types.** text, textarea, number, email, phone, select, radio, checkbox, date.
- **Templates.** Absensi Kegiatan, Buku Tamu, Seminar / Talk Show, Rapat Organisasi, Kelas / Praktikum, Lomba / Kompetisi.
- **Options editor.** Each choice option is edited in its own input with add and remove.
- **Duplicate field.** Clone a field with a new unique key.
- **Help text.** Optional short hint under any field, shown to the participant.
- **Preview.** Toggle a read-only preview of the participant form inside the editor.
- **Editor validation.** Submit is disabled while a label is empty, a choice field has fewer than two options, or options are duplicated.
- **Identity field.** Only single-value types can be chosen (not checkbox).
- **Manual form and participant form** render the same field component.

## Non-functional

- No database migration: schema and answers are already JSON.
- Existing events keep working (old types unchanged).

## Done criteria

- `npm run lint`, `npm run test`, `npm run build` pass.
- Every template parses against `formFieldSchema` with unique keys.
- A checkbox answer is stored joined and appears in the CSV.
- A browser run with mixed types (text, number, textarea, radio, checkbox) records a full row with all values.
