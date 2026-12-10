import { getEnv, supabaseConfig } from '@/lib/env'
import { sqliteStore } from './sqlite'
import { createSupabaseStore } from './supabase'
import type { Store } from './types'

let cached: Store | null = null

export function getStore(): Store {
  if (cached) return cached
  const config = supabaseConfig()
  // An explicit DATABASE_FILE always means local SQLite (tests, demos, offline work).
  cached = config && !getEnv().DATABASE_FILE ? createSupabaseStore(config.url, config.key) : sqliteStore
  return cached
}
