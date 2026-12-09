import { hashPassword } from '../src/lib/auth/password'
import { getStore } from '../src/lib/db'

async function main(): Promise<void> {
  const username = process.env.ADMIN_USERNAME ?? 'admin'
  const password = process.env.ADMIN_PASSWORD ?? 'admin12345'
  const name = process.env.ADMIN_NAME ?? 'Panitia Hadiria'

  const store = getStore()
  const existing = await store.findUserByUsername(username)
  if (existing) {
    console.log(`User "${username}" already exists. Nothing to do.`)
    return
  }

  await store.createUser({
    name,
    username,
    passwordHash: await hashPassword(password),
    role: 'admin',
  })
  console.log(`Admin "${username}" created. Change the password after the first login.`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
