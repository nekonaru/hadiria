import { describe, expect, it } from 'vitest'
import { identityKeyFor } from '@/lib/events/identity'

describe('identity keys', () => {
  it('is event-wide by default', () => {
    expect(identityKeyFor({ identityScope: 'event' }, 'session-1', '2210512034')).toBe('2210512034')
    expect(identityKeyFor({}, 'session-1', '2210512034')).toBe('2210512034')
  })

  it('includes the session when scoped per session', () => {
    expect(identityKeyFor({ identityScope: 'session' }, 'session-1', '2210512034')).toBe(
      '2210512034::session-1',
    )
    expect(identityKeyFor({ identityScope: 'session' }, 'session-2', '2210512034')).toBe(
      '2210512034::session-2',
    )
  })

  it('falls back to the event key without a session or identity', () => {
    expect(identityKeyFor({ identityScope: 'session' }, null, '2210512034')).toBe('2210512034')
    expect(identityKeyFor({ identityScope: 'session' }, 'session-1', null)).toBeNull()
  })
})
