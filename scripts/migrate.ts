import { readFileSync } from 'node:fs'
import { Client } from 'pg'

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Use the Supabase connection string.')
  }
  const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } })
  await client.connect()
  const sql = readFileSync('supabase/migrations/0001_init.sql', 'utf8')
  await client.query(sql)
  await client.end()
  console.log('Migration applied.')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
