import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Client } from 'pg'

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Use the Supabase connection string.')
  }
  const client = new Client({ connectionString, ssl: { rejectUnauthorized: false } })
  await client.connect()
  const files = readdirSync('supabase/migrations')
    .filter((file) => file.endsWith('.sql'))
    .sort()
  for (const file of files) {
    await client.query(readFileSync(join('supabase/migrations', file), 'utf8'))
    console.log(`Applied ${file}.`)
  }
  await client.end()
  console.log('Migration applied.')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
