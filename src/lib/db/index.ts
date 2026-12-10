import { supabaseConfig } from '@/lib/env'
import { sqliteStore } from './sqlite'
import { createSupabaseStore } from './supabase'
import type { Store } from './types'

let cached: Store | null = null

export function getStore(): Store {
  if (cached) return cached
  const config = supabaseConfig()
  cached = config ? createSupabaseStore(config.url, config.key) : sqliteStore
  return cached
}
