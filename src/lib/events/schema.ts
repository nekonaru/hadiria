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
]

export const formFieldSchema = z.object({
  key: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z][a-z0-9_]*$/, 'key must be a lowercase slug'),
  label: z.string().min(1).max(60),
  type: z.enum(['text', 'textarea', 'number', 'email', 'phone', 'select', 'radio', 'checkbox', 'date']),
  required: z.boolean(),
  options: z.array(z.string().min(1).max(60)).max(20).optional(),
  pattern: z.string().max(200).optional(),
  placeholder: z.string().max(80).optional(),
  help: z.string().max(120).optional(),
})

export const eventInputSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().max(500),
  location: z.string().max(200),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  openAtLocal: z.string().min(16).max(16),
  closeAtLocal: z.string().min(16).max(16),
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
  fields.forEach((field, index) => {
    const position = `Field ${index + 1}`
    if (!field.label.trim()) errors.push(`${position}: label tidak boleh kosong.`)
    if (CHOICE_TYPES.includes(field.type)) {
      const options = (field.options ?? []).filter((option) => option.trim())
      if (options.length < 2) errors.push(`${position} ("${field.label || 'tanpa label'}"): minimal 2 opsi.`)
      if (new Set(options).size !== options.length) errors.push(`${position}: ada opsi yang duplikat.`)
    }
  })
  return errors
}

export function readAnswers(
  fields: FormField[],
  formData: FormData,
  prefix = '',
): Record<string, string> {
  const raw: Record<string, string> = {}
  for (const field of fields) {
    const name = `${prefix}${field.key}`
    if (isMultiValue(field.type)) {
      raw[field.key] = formData
        .getAll(name)
        .map(String)
        .filter(Boolean)
        .join(', ')
    } else {
      raw[field.key] = String(formData.get(name) ?? '')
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
    const value = (raw[field.key] ?? '').trim()
    if (field.required && !value) {
      return { ok: false, error: `Field "${field.label}" wajib diisi.` }
    }
    if (!value) continue

    if (field.type === 'checkbox') {
      const values = value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
      if (field.options) {
        for (const item of values) {
          if (!field.options.includes(item)) {
            return { ok: false, error: `Pilihan "${field.label}" tidak valid.` }
          }
        }
      }
      data[field.key] = values.join(', ')
      continue
    }

    const maxLength = field.type === 'textarea' ? 1000 : 200
    if (value.length > maxLength) {
      return { ok: false, error: `Field "${field.label}" terlalu panjang.` }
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
    if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return { ok: false, error: `Field "${field.label}" harus berupa tanggal yang valid.` }
    }
    if ((field.type === 'select' || field.type === 'radio') && field.options) {
      if (!field.options.includes(value)) {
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
    fields.find((field) => /nama/i.test(field.label))
  const value = preferred ? data[preferred.key] : Object.values(data)[0]
  return value || 'Peserta'
}
