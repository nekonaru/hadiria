import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from '@/lib/auth/password'

describe('password hashing', () => {
  it('verifies the correct password', async () => {
    const hash = await hashPassword('rahasia-super-aman')
    expect(hash.startsWith('scrypt:')).toBe(true)
    expect(await verifyPassword('rahasia-super-aman', hash)).toBe(true)
  })

  it('rejects the wrong password', async () => {
    const hash = await hashPassword('rahasia-super-aman')
    expect(await verifyPassword('salah', hash)).toBe(false)
  })

  it('uses a different salt every time', async () => {
    const first = await hashPassword('sama')
    const second = await hashPassword('sama')
    expect(first).not.toBe(second)
  })

  it('rejects malformed stored hashes', async () => {
    expect(await verifyPassword('apa saja', '')).toBe(false)
    expect(await verifyPassword('apa saja', 'md5:abc:def')).toBe(false)
  })
})
