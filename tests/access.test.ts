import { describe, expect, it } from 'vitest'
import { effectiveEventStatus, isPastClose, pickActiveSession } from '@/lib/events/status'

const EVENT = {
  status: 'open' as const,
  closeAt: '2026-12-10T07:00:00.000Z',
}

describe('effective event status', () => {
  it('keeps open before the close time', () => {
    const now = new Date('2026-12-10T06:00:00.000Z')
    expect(effectiveEventStatus(EVENT, now)).toBe('open')
    expect(isPastClose(EVENT, now)).toBe(false)
  })

  it('reads as closed after the close time without rewriting status', () => {
    const now = new Date('2026-12-10T08:00:00.000Z')
    expect(effectiveEventStatus(EVENT, now)).toBe('closed')
    expect(isPastClose(EVENT, now)).toBe(true)
    expect(EVENT.status).toBe('open')
  })

  it('leaves draft and closed untouched', () => {
    expect(effectiveEventStatus({ ...EVENT, status: 'draft' })).toBe('draft')
    expect(effectiveEventStatus({ ...EVENT, status: 'closed' })).toBe('closed')
    expect(isPastClose({ ...EVENT, status: 'closed' })).toBe(false)
  })
})

describe('pickActiveSession', () => {
  const sessions = [
    { id: 'a', openAt: '2026-12-10T01:00:00.000Z', closeAt: '2026-12-10T03:00:00.000Z' },
    { id: 'b', openAt: '2026-12-10T04:00:00.000Z', closeAt: '2026-12-10T06:00:00.000Z' },
  ]

  it('picks the session covering now', () => {
    expect(pickActiveSession(sessions, new Date('2026-12-10T04:30:00.000Z'))?.id).toBe('b')
    expect(pickActiveSession(sessions, new Date('2026-12-10T03:00:00.000Z'))?.id).toBe('a')
  })

  it('returns null outside every session', () => {
    expect(pickActiveSession(sessions, new Date('2026-12-10T03:30:00.000Z'))).toBeNull()
    expect(pickActiveSession([], new Date())).toBeNull()
  })
})
