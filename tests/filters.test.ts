import { describe, expect, it } from 'vitest'
import { filtersToQuery, parseAttendanceFilters } from '@/lib/events/filters'

describe('attendance filters', () => {
  it('parses search and method', () => {
    const filters = parseAttendanceFilters(new URLSearchParams('q=%20Sari%20&method=manual'))
    expect(filters).toEqual({ search: 'Sari', method: 'manual' })
  })

  it('ignores an unknown method and an empty query', () => {
    expect(parseAttendanceFilters(new URLSearchParams('q=&method=lain'))).toEqual({
      search: undefined,
      method: undefined,
    })
  })

  it('builds a query string only from real values', () => {
    expect(filtersToQuery({})).toBe('')
    expect(filtersToQuery({ search: 'Budi', method: 'qr' })).toBe('?q=Budi&method=qr')
  })
})
