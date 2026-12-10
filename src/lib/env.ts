import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_SECRET: z.string().min(16).optional(),
  SUPABASE_URL: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_SECRET_KEY: z.string().min(1).optional(),
  DATABASE_FILE: z.string().min(1).optional(),
  NEXT_PUBLIC_APP_URL: z.string().min(1).optional(),
  UPSTASH_REDIS_REST_URL: z.string().min(1).optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
})

export type Env = z.infer<typeof envSchema>

let cached: Env | null = null

export function getEnv(): Env {
  if (cached) return cached
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new Error(`Invalid environment: ${issue?.path.join('.')} ${issue?.message}`)
  }
  cached = parsed.data
  return cached
}

export function isProduction(): boolean {
  return getEnv().NODE_ENV === 'production'
}

export function appSecret(): string {
  const env = getEnv()
  if (env.APP_SECRET) return env.APP_SECRET
  if (env.NODE_ENV === 'production') {
    throw new Error('APP_SECRET must be set in production')
  }
  return 'hadiria-dev-secret'
}

export function supabaseConfig(): { url: string; key: string } | null {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SECRET_KEY
  return env.SUPABASE_URL && key ? { url: env.SUPABASE_URL, key } : null
}

export function appUrl(): string | undefined {
  return getEnv().NEXT_PUBLIC_APP_URL
}
