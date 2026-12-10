import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatDateTime,
  formatTime,
  fromWibInputValue,
  toWibInputValue,
  todayWib,
} from '@/lib/shared/format'

describe('WIB time helpers', () => {
  it('interprets datetime-local values as Asia/Jakarta (UTC+7)', () => {
    expect(fromWibInputValue('2026-12-09T08:30')).toBe('2026-12-09T01:30:00.000Z')
  })

  it('renders UTC timestamps back as WIB wall time', () => {
    expect(toWibInputValue('2026-12-09T01:30:00.000Z')).toBe('2026-12-09T08:30')
  })

  it('round trips', () => {
    const value = '2026-12-31T23:59'
    expect(toWibInputValue(fromWibInputValue(value))).toBe(value)
  })

  it('formats times for display in WIB', () => {
    expect(formatTime('2026-12-09T01:30:00.000Z')).toBe('08.30')
    expect(formatDateTime('2026-12-09T01:30:00.000Z')).toMatch(/Des/)
  })

  it('returns today as a WIB date string', () => {
    expect(todayWib()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('does not throw on invalid dates', () => {
    expect(formatDate('bukan-tanggal')).toBe('bukan-tanggal')
    expect(formatTime('bukan-tanggal')).toBe('bukan-tanggal')
    expect(formatDateTime('')).toBe('')
    expect(toWibInputValue('abc')).toBe('')
  })
})
