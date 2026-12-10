import { describe, expect, it } from 'vitest'
import { parsePinnedCookie } from '@/lib/shared/pinned'

describe('parsePinnedCookie', () => {
  it('returns an empty list for missing or invalid values', () => {
    expect(parsePinnedCookie(undefined)).toEqual([])
    expect(parsePinnedCookie('')).toEqual([])
    expect(parsePinnedCookie('bukan-json')).toEqual([])
    expect(parsePinnedCookie('{"a":1}')).toEqual([])
  })

  it('keeps only string ids and caps the list', () => {
    expect(parsePinnedCookie('["a", 1, "b", null]')).toEqual(['a', 'b'])
    const many = JSON.stringify(Array.from({ length: 60 }, (_, i) => `id-${i}`))
    expect(parsePinnedCookie(many)).toHaveLength(50)
  })
})
