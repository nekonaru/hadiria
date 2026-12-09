import { describe, expect, it } from 'vitest'
import { TICKET_TTL_MS, makeTicket, verifyTicket } from '@/lib/qr/ticket'

const EVENT = 'event-1'
const SECRET = 'secret-1'
const NOW = 1_800_000_000_000

describe('attend ticket', () => {
  it('accepts a fresh ticket', () => {
    expect(verifyTicket(EVENT, SECRET, makeTicket(EVENT, SECRET, NOW), NOW)).toBe(true)
  })

  it('accepts a ticket just before expiry', () => {
    const ticket = makeTicket(EVENT, SECRET, NOW)
    expect(verifyTicket(EVENT, SECRET, ticket, NOW + TICKET_TTL_MS - 1)).toBe(true)
  })

  it('rejects an expired ticket', () => {
    const ticket = makeTicket(EVENT, SECRET, NOW)
    expect(verifyTicket(EVENT, SECRET, ticket, NOW + TICKET_TTL_MS + 1)).toBe(false)
  })

  it('rejects a ticket for another event', () => {
    const ticket = makeTicket(EVENT, SECRET, NOW)
    expect(verifyTicket('event-2', SECRET, ticket, NOW)).toBe(false)
  })

  it('rejects a tampered ticket', () => {
    const [eventId, expires] = makeTicket(EVENT, SECRET, NOW).split('.')
    expect(verifyTicket(EVENT, SECRET, `${eventId}.${expires}.abcdefghijklmnopqrstuv`, NOW)).toBe(
      false,
    )
  })

  it('rejects malformed input', () => {
    expect(verifyTicket(EVENT, SECRET, 'nope', NOW)).toBe(false)
    expect(verifyTicket(EVENT, SECRET, '', NOW)).toBe(false)
  })
})
