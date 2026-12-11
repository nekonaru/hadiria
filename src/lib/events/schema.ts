import { z } from 'zod'
import type { FieldType, FormField } from '@/lib/db/types'

export const DEFAULT_NIM_PATTERN = '^\\d{8,12}$'

export const FIELD_TYPES: FieldType[] = [
  'text',
  'textarea',
  'number',
  'email',
  'phone',
  'select',
  'radio',
  'checkbox',
  'date',
  'section',
]

export const CHOICE_TYPES: FieldType[] = ['select', 'radio', 'checkbox']

export const SINGLE_VALUE_TYPES: FieldType[] = [
  'text',
  'textarea',
  'number',
  'email',
  'phone',
  'select',
  'radio',
  'date',
  'time',
  'url',
]

export const formFieldSchema = z.object({
  key: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z][a-z0-9_]*$/, 'key must be a lowercase slug'),
  label: z.string().min(1).max(60),
  type: z.enum([
    'text',
    'textarea',
    'number',
    'email',
    'phone',
    'select',
    'radio',
    'checkbox',
    'date',
    'time',
    'url',
    'section',
  ]),
  required: z.boolean(),
  options: z.array(z.string().min(1).max(60)).max(20).optional(),
  pattern: z.string().max(200).optional(),
  placeholder: z.string().max(80).optional(),
  help: z.string().max(120).optional(),
  maxLength: z.number().int().min(1).max(2000).optional(),
  allowOther: z.boolean().optional(),
  showIf: z
    .object({ key: z.string().min(1).max(40), equals: z.string().max(200) })
    .optional(),
})

export function isRealCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  )
}

export function isValidLocalDateTime(value: string): boolean {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) return false
  const hour = Number(value.slice(11, 13))
  const minute = Number(value.slice(14, 16))
  return isRealCalendarDate(match[1]) && hour <= 23 && minute <= 59
}

export function isValidClockTime(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match) return false
  return Number(match[1]) <= 23 && Number(match[2]) <= 59
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export const eventInputSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().max(500),
  location: z.string().max(200),
  eventDate: z.string().refine(isRealCalendarDate, 'Tanggal tidak valid.'),
  openAtLocal: z.string().refine(isValidLocalDateTime, 'Waktu buka tidak valid.'),
  closeAtLocal: z.string().refine(isValidLocalDateTime, 'Waktu tutup tidak valid.'),
  qrMode: z.enum(['static', 'dynamic']),
  identityField: z.string().nullable(),
  formSchema: z.array(formFieldSchema).min(1).max(12),
})

export type EventInput = z.infer<typeof eventInputSchema>

export function parseEventFormData(
  formData: FormData,
): { ok: true; value: EventInput } | { ok: false; error: string } {
  let formSchema: unknown
  try {
    formSchema = JSON.parse(String(formData.get('formSchema') ?? '[]'))
  } catch {
    return { ok: false, error: 'Susunan form tidak valid. Coba muat ulang halaman.' }
  }

  const parsed = eventInputSchema.safeParse({
    title: String(formData.get('title') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim(),
    location: String(formData.get('location') ?? '').trim(),
    eventDate: String(formData.get('eventDate') ?? ''),
    openAtLocal: String(formData.get('openAt') ?? ''),
    closeAtLocal: String(formData.get('closeAt') ?? ''),
    qrMode: String(formData.get('qrMode') ?? 'static'),
    identityField: formData.get('identityField') ? String(formData.get('identityField')) : null,
    formSchema,
  })

  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return {
      ok: false,
      error: `Isian belum valid: ${issue?.path.join('.')} ${issue?.message}`.trim(),
    }
  }

  const input = parsed.data
  if (new Date(input.openAtLocal) >= new Date(input.closeAtLocal)) {
    return { ok: false, error: 'Jam tutup harus setelah jam buka.' }
  }
  if (input.identityField && !input.formSchema.some((field) => field.key === input.identityField)) {
    return { ok: false, error: 'Field identitas harus salah satu field di form.' }
  }
  return { ok: true, value: input }
}

export function slugifyKey(label: string, existing: string[]): string {
  const base =
    label
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 30) || 'field'
  let key = base
  let counter = 2
  while (existing.includes(key)) {
    key = `${base}_${counter}`
    counter += 1
  }
  return key
}

export function isMultiValue(type: FieldType): boolean {
  return type === 'checkbox'
}

export function editorErrors(fields: FormField[]): string[] {
  const errors: string[] = []
  if (fields.length > 12) errors.push('Form maksimal 12 field.')
  fields.forEach((field, index) => {
    const position = `Field ${index + 1}`
    if (!field.label.trim()) errors.push(`${position}: label tidak boleh kosong.`)
    if (field.showIf) {
      const triggerExists = fields.some(
        (candidate) =>
          candidate.key === field.showIf!.key &&
          candidate.key !== field.key &&
          candidate.type !== 'section',
      )
      if (!triggerExists) {
        errors.push(`${position}: field pemicu "Tampil jika" tidak ditemukan.`)
      }
    }
    if (field.type === 'section') return
    if (CHOICE_TYPES.includes(field.type)) {
      const options = (field.options ?? []).filter((option) => option.trim())
      if (options.length < 2) errors.push(`${position} ("${field.label || 'tanpa label'}"): minimal 2 opsi.`)
      if (new Set(options).size !== options.length) errors.push(`${position}: ada opsi yang duplikat.`)
    }
    if (field.pattern) {
      try {
        new RegExp(field.pattern)
      } catch {
        errors.push(`${position}: pola validasi bukan regex yang valid.`)
      }
    }
  })
  return errors
}

export function joinMultiValue(values: string[]): string {
  return values
    .map((value) => value.replace(/\\/g, '\\\\').replace(/,/g, '\\,'))
    .join(', ')
}

export function splitMultiValue(value: string): string[] {
  const parts: string[] = []
  let current = ''
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]
    if (char === '\\' && index + 1 < value.length) {
      current += value[index + 1]
      index += 1
    } else if (char === ',') {
      parts.push(current)
      current = ''
    } else {
      current += char
    }
  }
  parts.push(current)
  return parts.map((part) => part.trim()).filter(Boolean)
}

export function fieldVisible(field: FormField, values: Record<string, string>): boolean {
  if (!field.showIf) return true
  const actual = (values[field.showIf.key] ?? '').trim()
  return actual === field.showIf.equals.trim()
}

export function readAnswers(
  fields: FormField[],
  formData: FormData,
  prefix = '',
): Record<string, string> {
  const raw: Record<string, string> = {}
  for (const field of fields) {
    if (field.type === 'section') continue
    const name = `${prefix}${field.key}`
    if (isMultiValue(field.type)) {
      const values = formData
        .getAll(name)
        .map(String)
        .filter(Boolean)
      const other = String(formData.get(`${name}__other`) ?? '').trim()
      if (other) values.push(other)
      raw[field.key] = joinMultiValue(values)
    } else {
      const other = String(formData.get(`${name}__other`) ?? '').trim()
      raw[field.key] = other || String(formData.get(name) ?? '')
    }
  }
  return raw
}

export function validateAnswers(
  fields: FormField[],
  raw: Record<string, string>,
): { ok: true; data: Record<string, string> } | { ok: false; error: string } {
  const data: Record<string, string> = {}
  for (const field of fields) {
    if (field.type === 'section') continue
    if (!fieldVisible(field, raw)) continue
    const value = (raw[field.key] ?? '').trim()
    if (field.required && !value) {
      return { ok: false, error: `Field "${field.label}" wajib diisi.` }
    }
    if (!value) continue

    if (field.type === 'checkbox') {
      const values = splitMultiValue(value)
      if (field.options) {
        for (const item of values) {
          if (!field.options.includes(item) && !field.allowOther) {
            return { ok: false, error: `Pilihan "${field.label}" tidak valid.` }
          }
        }
      }
      const joined = joinMultiValue(values)
      const maxLength = field.maxLength ?? 1000
      if (joined.length > maxLength) {
        return { ok: false, error: `Field "${field.label}" terlalu panjang (maks ${maxLength}).` }
      }
      data[field.key] = joined
      continue
    }

    const maxLength = field.maxLength ?? (field.type === 'textarea' ? 1000 : 200)
    if (value.length > maxLength) {
      return { ok: false, error: `Field "${field.label}" terlalu panjang (maks ${maxLength}).` }
    }
    if (field.type === 'number' && !/^\d+$/.test(value)) {
      return { ok: false, error: `Field "${field.label}" harus berupa angka.` }
    }
    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return { ok: false, error: `Field "${field.label}" harus berupa email yang valid.` }
    }
    if (field.type === 'phone' && !/^[+0-9][0-9\s-]{7,}$/.test(value)) {
      return { ok: false, error: `Field "${field.label}" harus berupa nomor HP yang valid.` }
    }
    if (field.type === 'date' && !isRealCalendarDate(value)) {
      return { ok: false, error: `Field "${field.label}" harus berupa tanggal yang valid.` }
    }
    if (field.type === 'time' && !isValidClockTime(value)) {
      return { ok: false, error: `Field "${field.label}" harus berupa jam (HH:MM) yang valid.` }
    }
    if (field.type === 'url' && !isHttpUrl(value)) {
      return { ok: false, error: `Field "${field.label}" harus berupa tautan http(s) yang valid.` }
    }
    if ((field.type === 'select' || field.type === 'radio') && field.options) {
      if (!field.options.includes(value) && !field.allowOther) {
        return { ok: false, error: `Pilihan "${field.label}" tidak valid.` }
      }
    }
    if (field.pattern) {
      let regex: RegExp
      try {
        regex = new RegExp(field.pattern)
      } catch {
        return { ok: false, error: `Format "${field.label}" tidak valid.` }
      }
      if (!regex.test(value)) {
        return { ok: false, error: `Format "${field.label}" tidak sesuai.` }
      }
    }
    data[field.key] = value
  }
  return { ok: true, data }
}

export function displayNameFor(fields: FormField[], data: Record<string, string>): string {
  const preferred =
    fields.find((field) => field.key === 'nama') ??
    fields.find((field) => field.type !== 'section' && /nama/i.test(field.label))
  const value = preferred ? data[preferred.key] : Object.values(data)[0]
  return value || 'Peserta'
}

export function answerForDisplay(field: FormField, value: string | undefined): string {
  if (!value) return ''
  return field.type === 'checkbox' ? splitMultiValue(value).join(', ') : value
}
