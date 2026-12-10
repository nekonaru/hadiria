import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEYS = [
  'APP_SECRET',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_SECRET_KEY',
  'NEXT_PUBLIC_APP_URL',
  'NODE_ENV',
]

describe('environment', () => {
  const original: Record<string, string | undefined> = {}

  beforeEach(() => {
    for (const key of KEYS) original[key] = process.env[key]
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    for (const key of KEYS) {
      if (original[key] === undefined) delete process.env[key]
      else process.env[key] = original[key]
    }
  })

  it('falls back to a dev secret outside production', async () => {
    delete process.env.APP_SECRET
    vi.stubEnv('NODE_ENV', 'development')
    const { appSecret } = await import('@/lib/env')
    expect(appSecret()).toBe('hadiria-dev-secret')
  })

  it('refuses a missing secret in production', async () => {
    delete process.env.APP_SECRET
    vi.stubEnv('NODE_ENV', 'production')
    const { appSecret } = await import('@/lib/env')
    expect(() => appSecret()).toThrow(/APP_SECRET/)
  })

  it('uses the configured secret', async () => {
    process.env.APP_SECRET = 'x'.repeat(32)
    vi.stubEnv('NODE_ENV', 'production')
    const { appSecret } = await import('@/lib/env')
    expect(appSecret()).toBe('x'.repeat(32))
  })

  it('returns supabase config only when the url and a key exist', async () => {
    delete process.env.SUPABASE_URL
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    delete process.env.SUPABASE_SECRET_KEY
    let mod = await import('@/lib/env')
    expect(mod.supabaseConfig()).toBeNull()

    vi.resetModules()
    process.env.SUPABASE_URL = 'https://example.supabase.co'
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_test'
    mod = await import('@/lib/env')
    expect(mod.supabaseConfig()).toEqual({
      url: 'https://example.supabase.co',
      key: 'sb_secret_test',
    })
  })

  it('prefers the service role key name over the secret key name', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
    process.env.SUPABASE_SECRET_KEY = 'secret-key'
    const { supabaseConfig } = await import('@/lib/env')
    expect(supabaseConfig()?.key).toBe('service-key')
  })

  it('exposes the public app URL when set', async () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://hadiria.example'
    const { appUrl } = await import('@/lib/env')
    expect(appUrl()).toBe('https://hadiria.example')
  })
})
