import { describe, expect, it } from 'vitest'
import { makeProofToken, verifyProofToken } from '@/lib/proof/token'

const DATA = {
  eventId: 'event-1',
  name: 'Sari Wulandari',
  identity: '2210512034',
  checkedInAt: '2026-12-09T15:00:00.000Z',
}
const NOW = 1_800_000_000_000
const DAY = 24 * 60 * 60 * 1000

describe('proof token', () => {
  it('round trips the attendance data', () => {
    expect(verifyProofToken(makeProofToken(DATA, NOW), NOW)).toEqual(DATA)
  })

  it('stays valid just before 24 hours and expires after', () => {
    const token = makeProofToken(DATA, NOW)
    expect(verifyProofToken(token, NOW + DAY - 1)).toEqual(DATA)
    expect(verifyProofToken(token, NOW + DAY + 1)).toBeNull()
  })

  it('rejects a swapped payload', () => {
    const [, signature] = makeProofToken(DATA, NOW).split('.')
    const otherPayload = Buffer.from(JSON.stringify({ ...DATA, name: 'Orang lain', exp: NOW + DAY })).toString('base64url')
    expect(verifyProofToken(`${otherPayload}.${signature}`, NOW)).toBeNull()
  })

  it('rejects malformed input', () => {
    expect(verifyProofToken('', NOW)).toBeNull()
    expect(verifyProofToken('abc', NOW)).toBeNull()
    expect(verifyProofToken('abc.def', NOW)).toBeNull()
  })
})
