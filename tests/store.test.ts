import { describe, expect, it } from 'vitest'
import { sqliteStore } from '@/lib/db/sqlite'
import { runStoreContract } from './store-contract'
import { hashPassword } from '@/lib/auth/password'

process.env.DATABASE_FILE = ':memory:'

runStoreContract('sqlite', sqliteStore)

describe('sqlite list window beyond 1000 rows', () => {
  it('returns more than 1000 attendances when asked', async () => {
    const suffix = `${Date.now()}`
    const user = await sqliteStore.createUser({
      name: 'Paging Panitia',
      username: `paging-${suffix}`,
      passwordHash: await hashPassword('password-paging'),
      role: 'panitia',
    })
    const event = await sqliteStore.createEvent({
      title: 'Event Paging',
      description: '',
      location: '',
      eventDate: '2026-12-10',
      openAt: '2026-12-10T01:00:00.000Z',
      closeAt: '2026-12-10T07:00:00.000Z',
      qrMode: 'static',
      qrSecret: 'paging-secret',
      status: 'open',
      formSchema: [{ key: 'nama', label: 'Nama', type: 'text', required: true }],
      identityField: null,
      createdBy: user.id,
    })
    for (let index = 0; index < 1005; index += 1) {
      await sqliteStore.createAttendance({
        eventId: event.id,
        data: { nama: `Peserta ${index}` },
        displayName: `Peserta ${index}`,
        identityValue: null,
        method: 'qr',
      })
    }
    const page = await sqliteStore.listAttendances(event.id, { limit: 1005 })
    expect(page).toHaveLength(1005)
    const found = await sqliteStore.listAttendances(event.id, { search: 'Peserta 0' })
    expect(found.length).toBeGreaterThan(0)
    await sqliteStore.deleteEvent(event.id)
    await sqliteStore.deleteUser(user.id)
  })
})
