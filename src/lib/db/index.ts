import { sqliteStore } from './sqlite'
import { createSupabaseStore } from './supabase'
import type { Store } from './types'

let cached: Store | null = null

export function getStore(): Store {
  if (cached) return cached
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY
  cached = url && key ? createSupabaseStore(url, key) : sqliteStore
  return cached
}
