import { beforeAll, describe, expect, it } from 'vitest'
import { DuplicateIdentityError, type NewEvent } from '@/lib/db/types'

process.env.DATABASE_FILE = ':memory:'

const { sqliteStore } = await import('@/lib/db/sqlite')

const EVENT: NewEvent = {
  title: 'Seminar Keamanan',
  description: 'Seminar contoh',
  location: 'Aula Kampus',
  eventDate: '2026-12-09',
  openAt: '2026-12-09T01:00:00.000Z',
  closeAt: '2026-12-09T07:00:00.000Z',
  qrMode: 'dynamic',
  qrSecret: 'secret',
  status: 'open',
  formSchema: [
    { key: 'nama', label: 'Nama', type: 'text', required: true },
    { key: 'nim', label: 'NIM', type: 'number', required: true },
  ],
  identityField: 'nim',
  createdBy: 'user-1',
}

describe('SQLite store', () => {
  beforeAll(async () => {
    await sqliteStore.createUser({
      name: 'Panitia',
      username: 'panitia',
      passwordHash: 'scrypt:00:00',
      role: 'admin',
    })
  })

  it('creates and finds users', async () => {
    const user = await sqliteStore.findUserByUsername('panitia')
    expect(user?.name).toBe('Panitia')
    expect(await sqliteStore.findUserById(user!.id)).toMatchObject({ username: 'panitia' })
    expect(await sqliteStore.findUserByUsername('tidak-ada')).toBeNull()
    expect(await sqliteStore.countUsers()).toBe(1)
  })

  it('creates, reads, updates and lists events', async () => {
    const event = await sqliteStore.createEvent(EVENT)
    expect(event.id).toBeTruthy()
    expect((await sqliteStore.getEvent(event.id))?.title).toBe('Seminar Keamanan')

    const updated = await sqliteStore.updateEvent(event.id, { status: 'closed', title: 'Baru' })
    expect(updated?.status).toBe('closed')
    expect(updated?.title).toBe('Baru')
    expect(updated?.formSchema).toHaveLength(2)

    expect(await sqliteStore.listEvents('user-1')).toHaveLength(1)
    expect(await sqliteStore.listEvents('user-lain')).toHaveLength(0)
    expect(await sqliteStore.listEvents(null)).toHaveLength(1)
  })

  it('records attendance and rejects a duplicate identity', async () => {
    const event = await sqliteStore.createEvent(EVENT)
    const first = await sqliteStore.createAttendance({
      eventId: event.id,
      data: { nama: 'Sari', nim: '2210512034' },
      displayName: 'Sari',
      identityValue: '2210512034',
      method: 'qr',
      deviceId: 'device-1',
    })
    expect(first.flagged).toBe(false)

    await expect(
      sqliteStore.createAttendance({
        eventId: event.id,
        data: { nama: 'Sari Lain', nim: '2210512034' },
        displayName: 'Sari Lain',
        identityValue: '2210512034',
        method: 'qr',
        deviceId: 'device-2',
      }),
    ).rejects.toBeInstanceOf(DuplicateIdentityError)

    expect(await sqliteStore.countAttendances(event.id)).toBe(1)
    const listed = await sqliteStore.listAttendances(event.id)
    expect(listed[0].data.nama).toBe('Sari')
  })

  it('flags a device that submits many different identities', async () => {
    const event = await sqliteStore.createEvent(EVENT)
    for (const [index, nim] of ['11111111', '22222222', '33333333'].entries()) {
      await sqliteStore.createAttendance({
        eventId: event.id,
        data: { nama: `Orang ${index}`, nim },
        displayName: `Orang ${index}`,
        identityValue: nim,
        method: 'qr',
        deviceId: 'device-same',
      })
    }
    const listed = await sqliteStore.listAttendances(event.id)
    expect(listed.some((attendance) => attendance.flagged)).toBe(true)
  })

  it('allows guest book entries without an identity field', async () => {
    const event = await sqliteStore.createEvent({ ...EVENT, identityField: null })
    await sqliteStore.createAttendance({
      eventId: event.id,
      data: { nama: 'Tamu' },
      displayName: 'Tamu',
      identityValue: null,
      method: 'manual',
    })
    await sqliteStore.createAttendance({
      eventId: event.id,
      data: { nama: 'Tamu' },
      displayName: 'Tamu',
      identityValue: null,
      method: 'manual',
    })
    expect(await sqliteStore.countAttendances(event.id)).toBe(2)
  })

  it('deletes an event with its attendances', async () => {
    const event = await sqliteStore.createEvent(EVENT)
    await sqliteStore.createAttendance({
      eventId: event.id,
      data: { nama: 'A', nim: '99999999' },
      displayName: 'A',
      identityValue: '99999999',
      method: 'qr',
    })
    await sqliteStore.deleteEvent(event.id)
    expect(await sqliteStore.getEvent(event.id)).toBeNull()
    expect(await sqliteStore.countAttendances(event.id)).toBe(0)
  })
})
