import { Redis } from '@upstash/redis'
import { getEnv } from '@/lib/env'

export interface RateLimitResult {
  ok: boolean
  retryAfter: number
}

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()
let lastSweep = 0
let redisClient: Redis | null | undefined

function sweep(now: number): void {
  if (now - lastSweep < 60_000) return
  lastSweep = now
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
}

function memoryRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  sweep(now)
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, retryAfter: 0 }
  }
  bucket.count += 1
  if (bucket.count > limit) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) }
  }
  return { ok: true, retryAfter: 0 }
}

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient
  const env = getEnv()
  redisClient =
    env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
      ? new Redis({ url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN })
      : null
  return redisClient
}

export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const redis = getRedis()
  if (!redis) return memoryRateLimit(key, limit, windowMs)
  try {
    const window = Math.floor(Date.now() / windowMs)
    const redisKey = `hadiria:rl:${key}:${window}`
    const count = await redis.incr(redisKey)
    if (count === 1) await redis.pexpire(redisKey, windowMs)
    if (count > limit) {
      return { ok: false, retryAfter: Math.ceil((windowMs - (Date.now() % windowMs)) / 1000) }
    }
    return { ok: true, retryAfter: 0 }
  } catch {
    return memoryRateLimit(key, limit, windowMs)
  }
}

export function resetRateLimits(): void {
  buckets.clear()
}
