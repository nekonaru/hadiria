import { describe, expect, it } from 'vitest'
import { rateLimit, resetRateLimits } from '@/lib/shared/rate-limit'

describe('rate limit (memory fallback)', () => {
  it('allows up to the limit then blocks with a retry hint', async () => {
    resetRateLimits()
    for (let index = 0; index < 3; index += 1) {
      expect((await rateLimit('test-key', 3, 60_000)).ok).toBe(true)
    }
    const blocked = await rateLimit('test-key', 3, 60_000)
    expect(blocked.ok).toBe(false)
    expect(blocked.retryAfter).toBeGreaterThan(0)
  })

  it('keeps separate counters per key', async () => {
    resetRateLimits()
    await rateLimit('a', 1, 60_000)
    expect((await rateLimit('a', 1, 60_000)).ok).toBe(false)
    expect((await rateLimit('b', 1, 60_000)).ok).toBe(true)
  })
})
