import { describe, expect, it } from 'vitest'
import type { FormField } from '@/lib/db/types'
import { displayNameFor, slugifyKey, validateAnswers } from '@/lib/events/schema'

const FIELDS: FormField[] = [
  { key: 'nama', label: 'Nama', type: 'text', required: true },
  { key: 'nim', label: 'NIM', type: 'number', required: true, pattern: '^\\d{8,12}$' },
  { key: 'email', label: 'Email', type: 'email', required: false },
  { key: 'prodi', label: 'Prodi', type: 'select', required: false, options: ['IF', 'SI'] },
]

describe('validateAnswers', () => {
  it('accepts valid input and trims values', () => {
    const result = validateAnswers(FIELDS, {
      nama: '  Sari  ',
      nim: '2210512034',
      email: '',
      prodi: 'IF',
    })
    expect(result).toEqual({ ok: true, data: { nama: 'Sari', nim: '2210512034', prodi: 'IF' } })
  })

  it('rejects a missing required field', () => {
    const result = validateAnswers(FIELDS, { nim: '2210512034' })
    expect(result.ok).toBe(false)
  })

  it('rejects a NIM that does not match the pattern', () => {
    const result = validateAnswers(FIELDS, { nama: 'Sari', nim: '12ab' })
    expect(result.ok).toBe(false)
  })

  it('rejects a non numeric value for a number field', () => {
    const result = validateAnswers(FIELDS, { nama: 'Sari', nim: '12345678x' })
    expect(result.ok).toBe(false)
  })

  it('rejects an invalid email', () => {
    const result = validateAnswers(FIELDS, { nama: 'Sari', nim: '2210512034', email: 'bukan-email' })
    expect(result.ok).toBe(false)
  })

  it('rejects a select value outside the options', () => {
    const result = validateAnswers(FIELDS, { nama: 'Sari', nim: '2210512034', prodi: 'Lain' })
    expect(result.ok).toBe(false)
  })
})

describe('helpers', () => {
  it('slugifies field keys and avoids collisions', () => {
    expect(slugifyKey('Nama Lengkap', [])).toBe('nama_lengkap')
    expect(slugifyKey('Nama Lengkap', ['nama_lengkap'])).toBe('nama_lengkap_2')
    expect(slugifyKey('???', [])).toBe('field')
  })

  it('picks the name field for the display name', () => {
    expect(displayNameFor(FIELDS, { nama: 'Sari', nim: '2210512034' })).toBe('Sari')
    expect(
      displayNameFor([{ key: 'x', label: 'X', type: 'text', required: false }], { x: 'Nilai' }),
    ).toBe('Nilai')
  })
})
