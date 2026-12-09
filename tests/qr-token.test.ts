import { describe, expect, it } from 'vitest'
import { SLOT_MS, currentSlot, makeQrToken, verifyQrToken } from '@/lib/qr/token'

const EVENT = 'event-1'
const SECRET = 'secret-1'
const NOW = 1_800_000_000_000

describe('QR token', () => {
  it('accepts a token from the current slot', () => {
    const token = makeQrToken(EVENT, SECRET, NOW)
    expect(verifyQrToken(EVENT, SECRET, token, NOW)).toBe(true)
  })

  it('accepts a token from the previous slot as tolerance', () => {
    const token = makeQrToken(EVENT, SECRET, NOW)
    expect(verifyQrToken(EVENT, SECRET, token, NOW + SLOT_MS)).toBe(true)
  })

  it('rejects a token older than one slot', () => {
    const token = makeQrToken(EVENT, SECRET, NOW)
    expect(verifyQrToken(EVENT, SECRET, token, NOW + SLOT_MS * 2)).toBe(false)
  })

  it('rejects a token from the future', () => {
    const token = makeQrToken(EVENT, SECRET, NOW + SLOT_MS * 2)
    expect(verifyQrToken(EVENT, SECRET, token, NOW)).toBe(false)
  })

  it('rejects a token for another event', () => {
    const token = makeQrToken(EVENT, SECRET, NOW)
    expect(verifyQrToken('event-2', SECRET, token, NOW)).toBe(false)
  })

  it('rejects a tampered signature', () => {
    const token = makeQrToken(EVENT, SECRET, NOW)
    const [slot] = token.split('.')
    expect(verifyQrToken(EVENT, SECRET, `${slot}.abcdefghijklmnopqrstuv`, NOW)).toBe(false)
  })

  it('rejects garbage', () => {
    expect(verifyQrToken(EVENT, SECRET, '', NOW)).toBe(false)
    expect(verifyQrToken(EVENT, SECRET, 'abc', NOW)).toBe(false)
    expect(verifyQrToken(EVENT, SECRET, `${currentSlot(NOW)}.`, NOW)).toBe(false)
  })
})
