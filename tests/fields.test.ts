import { describe, expect, it } from 'vitest'
import type { FormField } from '@/lib/db/types'
import {
  answerForDisplay,
  editorErrors,
  eventInputSchema,
  fieldVisible,
  formFieldSchema,
  isValidLocalDateTime,
  joinMultiValue,
  readAnswers,
  splitMultiValue,
  validateAnswers,
} from '@/lib/events/schema'
import { FORM_TEMPLATES, findTemplate } from '@/lib/events/templates'

const FIELDS: FormField[] = [
  { key: 'catatan', label: 'Catatan', type: 'textarea', required: false },
  { key: 'minat', label: 'Minat', type: 'checkbox', required: true, options: ['Musik', 'Olahraga'] },
  { key: 'kategori', label: 'Kategori', type: 'radio', required: true, options: ['A', 'B'] },
  { key: 'lahir', label: 'Tanggal lahir', type: 'date', required: false },
]

describe('new field types', () => {
  it('accepts a valid submission with every new type', () => {
    const result = validateAnswers(FIELDS, {
      catatan: 'Baris pertama',
      minat: 'Musik, Olahraga',
      kategori: 'A',
      lahir: '2004-05-01',
    })
    expect(result).toEqual({
      ok: true,
      data: {
        catatan: 'Baris pertama',
        minat: 'Musik, Olahraga',
        kategori: 'A',
        lahir: '2004-05-01',
      },
    })
  })

  it('skips section fields and enforces a custom max length', () => {
    const fields: FormField[] = [
      { key: 'judul', label: 'Bagian', type: 'section', required: false, help: 'Deskripsi' },
      { key: 'kode', label: 'Kode', type: 'text', required: true, maxLength: 4 },
    ]
    expect(validateAnswers(fields, { kode: 'AB12' })).toEqual({ ok: true, data: { kode: 'AB12' } })
    expect(validateAnswers(fields, { kode: 'AB123' }).ok).toBe(false)
  })

  it('accepts an "other" answer when the field allows it', () => {
    const fields: FormField[] = [
      {
        key: 'minat',
        label: 'Minat',
        type: 'radio',
        required: true,
        options: ['A', 'B'],
        allowOther: true,
      },
    ]
    expect(validateAnswers(fields, { minat: 'C' }).ok).toBe(true)
    expect(validateAnswers(fields, { minat: 'C' }).ok).toBe(true)
    const strict: FormField[] = [{ ...fields[0], allowOther: false }]
    expect(validateAnswers(strict, { minat: 'C' }).ok).toBe(false)
  })

  it('rejects an empty required checkbox group', () => {
    const result = validateAnswers(FIELDS, { kategori: 'A', minat: '' })
    expect(result.ok).toBe(false)
  })

  it('rejects a checkbox value outside the options', () => {
    const result = validateAnswers(FIELDS, { kategori: 'A', minat: 'Musik, Menari' })
    expect(result.ok).toBe(false)
  })

  it('rejects an invalid radio option', () => {
    const result = validateAnswers(FIELDS, { kategori: 'C', minat: 'Musik' })
    expect(result.ok).toBe(false)
  })

  it('rejects an invalid date', () => {
    const result = validateAnswers(FIELDS, { kategori: 'A', minat: 'Musik', lahir: 'kemarin' })
    expect(result.ok).toBe(false)
  })

  it('allows a long textarea up to 1000 characters and rejects more', () => {
    const long = 'a'.repeat(1000)
    expect(validateAnswers(FIELDS, { kategori: 'A', minat: 'Musik', catatan: long }).ok).toBe(true)
    expect(validateAnswers(FIELDS, { kategori: 'A', minat: 'Musik', catatan: `${long}a` }).ok).toBe(
      false,
    )
  })
})

describe('readAnswers', () => {
  it('collects every checked checkbox and single values', () => {
    const formData = new FormData()
    formData.append('minat', 'Musik')
    formData.append('minat', 'Olahraga')
    formData.set('kategori', 'A')
    formData.set('catatan', 'Halo')
    expect(readAnswers(FIELDS, formData)).toEqual({
      minat: 'Musik, Olahraga',
      kategori: 'A',
      catatan: 'Halo',
      lahir: '',
    })
  })

  it('supports a name prefix for the manual form', () => {
    const formData = new FormData()
    formData.set('f_kategori', 'B')
    formData.append('f_minat', 'Musik')
    expect(readAnswers(FIELDS, formData, 'f_')).toMatchObject({ minat: 'Musik', kategori: 'B' })
  })

  it('round-trips options that contain commas', () => {
    const joined = joinMultiValue(['A, B', 'C\\D', 'E'])
    expect(splitMultiValue(joined)).toEqual(['A, B', 'C\\D', 'E'])
    const fields: FormField[] = [
      { key: 'pilihan', label: 'Pilihan', type: 'checkbox', required: true, options: ['A, B', 'C\\D', 'E'] },
    ]
    expect(validateAnswers(fields, { pilihan: joined })).toEqual({
      ok: true,
      data: { pilihan: joined },
    })
  })

  it('accepts time and URL fields and rejects malformed ones', () => {
    const fields: FormField[] = [
      { key: 'jam', label: 'Jam', type: 'time', required: true },
      { key: 'tautan', label: 'Tautan', type: 'url', required: true },
    ]
    expect(validateAnswers(fields, { jam: '08:30', tautan: 'https://contoh.id/a' }).ok).toBe(true)
    expect(validateAnswers(fields, { jam: '24:00', tautan: 'https://contoh.id/a' }).ok).toBe(false)
    expect(validateAnswers(fields, { jam: '08:30', tautan: 'bukan tautan' }).ok).toBe(false)
    expect(validateAnswers(fields, { jam: '08:30', tautan: 'javascript:alert(1)' }).ok).toBe(false)
  })

  it('skips fields hidden by showIf and enforces them when visible', () => {
    const fields: FormField[] = [
      { key: 'tipe', label: 'Tipe', type: 'select', required: true, options: ['internal', 'tamu'] },
      {
        key: 'instansi',
        label: 'Instansi',
        type: 'text',
        required: true,
        showIf: { key: 'tipe', equals: 'tamu' },
      },
    ]
    expect(fieldVisible(fields[1], { tipe: 'internal' })).toBe(false)
    expect(fieldVisible(fields[1], { tipe: 'tamu' })).toBe(true)
    expect(validateAnswers(fields, { tipe: 'internal' })).toEqual({
      ok: true,
      data: { tipe: 'internal' },
    })
    expect(validateAnswers(fields, { tipe: 'tamu' }).ok).toBe(false)
    expect(validateAnswers(fields, { tipe: 'tamu', instansi: 'Kampus' }).ok).toBe(true)
  })

  it('displays multi values without escape characters', () => {
    const field: FormField = { key: 'pilihan', label: 'Pilihan', type: 'checkbox', required: false }
    expect(answerForDisplay(field, joinMultiValue(['A, B', 'C']))).toBe('A, B, C')
    expect(answerForDisplay({ ...field, type: 'text' }, 'A, B')).toBe('A, B')
    expect(answerForDisplay(field, undefined)).toBe('')
  })

  it('enforces the joined max length on checkbox answers', () => {
    const fields: FormField[] = [
      { key: 'pilihan', label: 'Pilihan', type: 'checkbox', required: false, maxLength: 5 },
    ]
    expect(validateAnswers(fields, { pilihan: joinMultiValue(['A', 'B']) }).ok).toBe(true)
    expect(validateAnswers(fields, { pilihan: joinMultiValue(['AB', 'CDE']) }).ok).toBe(false)
  })
})

describe('event date validation', () => {
  it('rejects impossible calendar dates and times', () => {
    expect(isValidLocalDateTime('2026-01-01T08:30')).toBe(true)
    expect(isValidLocalDateTime('2026-02-30T08:30')).toBe(false)
    expect(isValidLocalDateTime('2026-01-01T24:00')).toBe(false)
    expect(isValidLocalDateTime('2026-01-01T08:60')).toBe(false)
    const parsed = eventInputSchema.safeParse({
      title: 'Acara Uji',
      description: '',
      location: '',
      eventDate: '2026-13-45',
      openAtLocal: '2026-12-10T08:00',
      closeAtLocal: '2026-12-10T12:00',
      qrMode: 'static',
      identityField: null,
      formSchema: [{ key: 'nama', label: 'Nama', type: 'text', required: true }],
    })
    expect(parsed.success).toBe(false)
  })

  it('flags more than 12 editor fields', () => {
    const fields = Array.from({ length: 13 }, (_, index) => ({
      key: `field_${index}`,
      label: `Field ${index}`,
      type: 'text' as const,
      required: false,
    }))
    expect(editorErrors(fields)).toContain('Form maksimal 12 field.')
  })
})

describe('templates', () => {
  it('has unique template ids', () => {
    const ids = FORM_TEMPLATES.map((template) => template.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('falls back to the first template for an unknown id', () => {
    expect(findTemplate('tidak-ada').id).toBe(FORM_TEMPLATES[0].id)
  })

  it.each(FORM_TEMPLATES)('template $id is valid', (template) => {
    const keys = template.fields.map((field) => field.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const field of template.fields) {
      expect(formFieldSchema.safeParse(field).success).toBe(true)
    }
    if (template.identityField) {
      expect(keys).toContain(template.identityField)
    }
  })
})
