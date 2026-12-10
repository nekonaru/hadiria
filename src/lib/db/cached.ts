import { cache } from 'react'
import { getStore } from '@/lib/db'

// Per-request cache: several components can ask for the same event without extra queries.
export const getEventCached = cache(async (id: string) => getStore().getEvent(id))
