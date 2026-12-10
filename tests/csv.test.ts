import { describe, expect, it } from 'vitest'
import { toCsv } from '@/lib/shared/csv'

describe('CSV export', () => {
  it('starts with a UTF-8 BOM so Excel reads Indonesian text correctly', () => {
    expect(toCsv(['Nama'], [['Budi']])).toBe('\uFEFFNama\r\nBudi\r\n')
  })

  it('quotes cells with commas, quotes and newlines', () => {
    const csv = toCsv(['A'], [['satu, dua'], ['kata "kutip"'], ['baris\nbaru']])
    expect(csv).toContain('"satu, dua"')
    expect(csv).toContain('"kata ""kutip"""')
    expect(csv).toContain('"baris\nbaru"')
  })

  it('neutralizes formula injection', () => {
    const csv = toCsv(['A', 'B', 'C', 'D'], [['=1+1', '+1', '-1', '@SUM(A1)']])
    expect(csv).toContain("'=1+1")
    expect(csv).toContain("'+1")
    expect(csv).toContain("'-1")
    expect(csv).toContain("'@SUM(A1)")
  })

  it('keeps plain values untouched', () => {
    const csv = toCsv(['Nama', 'NIM'], [['Sari', '2210512034']])
    expect(csv).toContain('Sari,2210512034')
  })
})
