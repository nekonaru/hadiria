import { sqliteStore } from '@/lib/db/sqlite'
import { runStoreContract } from './store-contract'

process.env.DATABASE_FILE = ':memory:'

runStoreContract('sqlite', sqliteStore)
