import { describe, expect, it } from 'vitest'
import type { FormField } from '@/lib/db/types'
import { formFieldSchema, readAnswers, validateAnswers } from '@/lib/events/schema'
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
