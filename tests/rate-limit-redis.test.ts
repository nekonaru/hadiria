import { afterEach, describe, expect, it, vi } from 'vitest'

const { incr, pexpire } = vi.hoisted(() => ({ incr: vi.fn(), pexpire: vi.fn() }))

vi.mock('@upstash/redis', () => ({
  Redis: class {
    incr = incr
    pexpire = pexpire
  },
}))

function configureRedis(): void {
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://example.upstash.io')
  vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'token')
}

describe('rate limit (redis)', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
    incr.mockReset()
    pexpire.mockReset()
  })

  it('uses redis when configured and sets an expiry on the first hit', async () => {
    configureRedis()
    vi.resetModules()
    incr.mockResolvedValueOnce(1)
    const { rateLimit } = await import('@/lib/shared/rate-limit')
    expect(await rateLimit('redis-key', 2, 60_000)).toEqual({ ok: true, retryAfter: 0 })
    expect(pexpire).toHaveBeenCalledTimes(1)
  })

  it('blocks when the redis counter passes the limit', async () => {
    configureRedis()
    vi.resetModules()
    incr.mockResolvedValueOnce(3)
    const { rateLimit } = await import('@/lib/shared/rate-limit')
    const result = await rateLimit('redis-key', 2, 60_000)
    expect(result.ok).toBe(false)
    expect(result.retryAfter).toBeGreaterThan(0)
  })

  it('falls back to memory when redis fails', async () => {
    configureRedis()
    vi.resetModules()
    incr.mockRejectedValue(new Error('redis down'))
    const { rateLimit, resetRateLimits } = await import('@/lib/shared/rate-limit')
    resetRateLimits()
    expect((await rateLimit('fallback-key', 1, 60_000)).ok).toBe(true)
    expect((await rateLimit('fallback-key', 1, 60_000)).ok).toBe(false)
  })
})
