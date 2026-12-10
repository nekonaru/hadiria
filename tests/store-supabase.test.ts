import { describe, it, vi } from 'vitest'
import { runStoreContract } from './store-contract'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 180_000 })

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY

if (url && key) {
  const { createSupabaseStore } = await import('@/lib/db/supabase')
  runStoreContract('supabase', createSupabaseStore(url, key))
} else {
  describe.skip('Store contract: supabase (needs SUPABASE_URL and a service key)', () => {
    it('skipped without credentials', () => {})
  })
}
