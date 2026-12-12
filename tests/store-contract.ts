import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { DuplicateIdentityError } from '@/lib/db/errors'
import type { NewEvent, Store } from '@/lib/db/types'

const BASE_EVENT: Omit<NewEvent, 'createdBy'> = {
  title: 'Contract Event',
  description: 'Contract description',
  location: 'Aula Kampus',
  eventDate: '2026-12-09',
  openAt: '2026-12-09T01:00:00.000Z',
  closeAt: '2026-12-09T07:00:00.000Z',
  qrMode: 'dynamic',
  qrSecret: 'contract-secret',
  status: 'open',
  formSchema: [
    { key: 'nama', label: 'Nama', type: 'text', required: true },
    { key: 'nim', label: 'NIM', type: 'number', required: true },
  ],
  identityField: 'nim',
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function runStoreContract(name: string, store: Store): void {
  describe(`Store contract: ${name}`, () => {
    const createdEvents: string[] = []
    let userId = ''

    async function makeEvent(overrides: Partial<NewEvent> = {}) {
      const event = await store.createEvent({
        ...BASE_EVENT,
        createdBy: userId,
        ...overrides,
      })
      createdEvents.push(event.id)
      return event
    }

    beforeAll(async () => {
      const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
      const user = await store.createUser({
        name: 'Contract Panitia',
        username: `contract-${suffix}`,
        passwordHash: 'scrypt:00:00',
        role: 'admin',
      })
      userId = user.id
    })

    afterAll(async () => {
      for (const id of createdEvents) {
        await store.deleteEvent(id)
      }
      if (userId) await store.deleteUser(userId)
    })

    it('creates and finds users', async () => {
      const user = await store.findUserById(userId)
      expect(user?.name).toBe('Contract Panitia')
      expect(await store.countUsers()).toBeGreaterThanOrEqual(1)
      expect(await store.findUserByUsername('tidak-ada-xyz')).toBeNull()
    })

    it('creates, reads, updates and lists events', async () => {
      const event = await makeEvent()
      expect((await store.getEvent(event.id))?.title).toBe(BASE_EVENT.title)

      const updated = await store.updateEvent(event.id, { status: 'closed', title: 'Contract Updated' })
      expect(updated).toMatchObject({ status: 'closed', title: 'Contract Updated' })
      expect(updated?.formSchema).toHaveLength(2)

      const own = await store.listEvents(userId)
      expect(own.some((row) => row.id === event.id)).toBe(true)
      expect(await store.listEvents('00000000-0000-0000-0000-000000000000')).toHaveLength(0)
    })

    it('records attendance and rejects a duplicate identity', async () => {
      const event = await makeEvent()
      const first = await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Sari', nim: '2210512034' },
        displayName: 'Sari',
        identityValue: '2210512034',
        method: 'qr',
        deviceId: 'contract-device',
      })
      expect(first.flagged).toBe(false)

      await expect(
        store.createAttendance({
          eventId: event.id,
          data: { nama: 'Sari Lain', nim: '2210512034' },
          displayName: 'Sari Lain',
          identityValue: '2210512034',
          method: 'qr',
          deviceId: 'contract-device-2',
        }),
      ).rejects.toBeInstanceOf(DuplicateIdentityError)

      expect(await store.countAttendances(event.id)).toBe(1)
      const listed = await store.listAttendances(event.id)
      expect(listed[0].data.nama).toBe('Sari')
    })

    it('flags a device that submits many different identities', async () => {
      const event = await makeEvent()
      for (const [index, nim] of ['11111111', '22222222', '33333333'].entries()) {
        await store.createAttendance({
          eventId: event.id,
          data: { nama: `Orang ${index}`, nim },
          displayName: `Orang ${index}`,
          identityValue: nim,
          method: 'qr',
          deviceId: 'contract-same-device',
        })
      }
      const listed = await store.listAttendances(event.id)
      expect(listed.some((attendance) => attendance.flagged)).toBe(true)
    })

    it('allows guest book rows without an identity field', async () => {
      const event = await makeEvent({ identityField: null })
      for (let index = 0; index < 2; index += 1) {
        await store.createAttendance({
          eventId: event.id,
          data: { nama: 'Tamu' },
          displayName: 'Tamu',
          identityValue: null,
          method: 'manual',
        })
      }
      expect(await store.countAttendances(event.id)).toBe(2)
    })

    it('paginates attendances with a cursor', async () => {
      const event = await makeEvent()
      for (const index of [1, 2, 3]) {
        await store.createAttendance({
          eventId: event.id,
          data: { nama: `Orang ${index}`, nim: `1000000${index}` },
          displayName: `Orang ${index}`,
          identityValue: `1000000${index}`,
          method: 'qr',
        })
        await pause(5)
      }
      const page1 = await store.listAttendances(event.id, { limit: 2 })
      expect(page1).toHaveLength(2)
      const page2 = await store.listAttendances(event.id, {
        limit: 2,
        before: page1[1].checkedInAt,
      })
      expect(page2).toHaveLength(1)
      const ids = new Set([...page1, ...page2].map((row) => row.id))
      expect(ids.size).toBe(3)
    })

    it('lists users and updates a password hash', async () => {
      const users = await store.listUsers()
      expect(users.some((user) => user.id === userId)).toBe(true)
      await store.updateUserPassword(userId, 'scrypt:aa:bb')
      expect((await store.findUserById(userId))?.passwordHash).toBe('scrypt:aa:bb')
    })

    it('filters attendances by method and search', async () => {
      const event = await makeEvent()
      await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Alpha', nim: '55500001' },
        displayName: 'Alpha',
        identityValue: '55500001',
        method: 'qr',
      })
      await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Beta', nim: '55500002' },
        displayName: 'Beta',
        identityValue: '55500002',
        method: 'manual',
      })
      await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Gamma', nim: '55500003', prodi: 'Teknik Elektro' },
        displayName: 'Gamma',
        identityValue: '55500003',
        method: 'qr',
      })
      await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Zoë Prasasti', nim: '55500004' },
        displayName: 'Zoë Prasasti',
        identityValue: '55500004',
        method: 'qr',
      })
      const manual = await store.listAttendances(event.id, { method: 'manual' })
      expect(manual.map((row) => row.displayName)).toEqual(['Beta'])
      const byName = await store.listAttendances(event.id, { search: 'Alpha' })
      expect(byName.map((row) => row.displayName)).toEqual(['Alpha'])
      const byIdentity = await store.listAttendances(event.id, { search: '55500002' })
      expect(byIdentity).toHaveLength(1)
      const byAnswerData = await store.listAttendances(event.id, { search: 'elektro' })
      expect(byAnswerData.map((row) => row.displayName)).toEqual(['Gamma'])
      const byWildcard = await store.listAttendances(event.id, { search: '%' })
      expect(byWildcard).toEqual([])
      const byJsonKey = await store.listAttendances(event.id, { search: 'nama' })
      expect(byJsonKey).toEqual([])
      const byUnicode = await store.listAttendances(event.id, { search: 'zoë' })
      expect(byUnicode.map((row) => row.displayName)).toEqual(['Zoë Prasasti'])
    })

    it('updates and deletes a single attendance', async () => {
      const event = await makeEvent()
      const row = await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Lama', nim: '44400001' },
        displayName: 'Lama',
        identityValue: '44400001',
        method: 'qr',
      })
      const updated = await store.updateAttendance(row.id, {
        data: { nama: 'Baru', nim: '44400002' },
        displayName: 'Baru',
        identityValue: '44400002',
      })
      expect(updated?.displayName).toBe('Baru')
      expect(updated?.identityValue).toBe('44400002')
      const other = await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Lain', nim: '44400009' },
        displayName: 'Lain',
        identityValue: '44400009',
        method: 'qr',
      })
      await expect(
        store.updateAttendance(other.id, {
          data: { nama: 'Tabrakan', nim: '44400002' },
          displayName: 'Tabrakan',
          identityValue: '44400002',
        }),
      ).rejects.toBeInstanceOf(DuplicateIdentityError)
      await store.deleteAttendance(row.id)
      expect(await store.countAttendances(event.id)).toBe(1)
      expect((await store.getAttendance(other.id))?.displayName).toBe('Lain')
    })

    it('restores a deleted attendance', async () => {
      const event = await makeEvent()
      const row = await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Undo', nim: '77700001' },
        displayName: 'Undo',
        identityValue: '77700001',
        method: 'qr',
      })
      const deleted = await store.deleteAttendance(row.id)
      expect(deleted?.displayName).toBe('Undo')
      expect(await store.countAttendances(event.id)).toBe(0)
      expect(await store.deleteAttendance('00000000-0000-0000-0000-000000000000')).toBeNull()

      const restored = await store.restoreAttendance({
        eventId: event.id,
        data: row.data,
        displayName: row.displayName,
        identityValue: row.identityValue,
        method: 'qr',
        checkedInAt: row.checkedInAt,
        flagged: true,
      })
      expect(restored.displayName).toBe('Undo')
      expect(restored.checkedInAt).toBe(row.checkedInAt)
      expect(restored.flagged).toBe(true)
      expect(await store.countAttendances(event.id)).toBe(1)
    })

    it('counts flagged rows, batches counts and clears input_by', async () => {
      const event = await makeEvent()
      const first = await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Satu', nim: '11100001' },
        displayName: 'Satu',
        identityValue: '11100001',
        method: 'manual',
        inputBy: userId,
        deviceId: 'contract-device-a',
      })
      const second = await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Dua', nim: '11100002' },
        displayName: 'Dua',
        identityValue: '11100002',
        method: 'qr',
        deviceId: 'contract-device-a',
      })
      expect((await store.getAttendance(second.id))?.flagged).toBe(true)
      expect(await store.getAttendance('00000000-0000-0000-0000-000000000000')).toBeNull()
      expect(await store.countFlaggedAttendances(event.id)).toBe(1)
      expect(await store.countAttendancesAfter(event.id, '2000-01-01T00:00:00.000Z')).toBe(2)
      expect(await store.countAttendancesAfter(event.id, '2999-01-01T00:00:00.000Z')).toBe(0)
      const counts = await store.countAttendancesByEvent([
        event.id,
        '00000000-0000-0000-0000-000000000000',
      ])
      expect(counts[event.id]).toBe(2)
      expect(counts['00000000-0000-0000-0000-000000000000']).toBe(0)
      await store.clearAttendanceInputBy(userId)
      expect((await store.getAttendance(first.id))?.inputBy).toBeNull()
    })

    it('updates the user role and profile', async () => {
      await store.setUserRole(userId, 'panitia')
      expect((await store.findUserById(userId))?.role).toBe('panitia')
      await store.setUserRole(userId, 'admin')
      expect((await store.findUserById(userId))?.role).toBe('admin')

      const username = `contract-updated-${Date.now()}`
      const updated = await store.updateUserProfile(userId, { name: 'Nama Baru', username })
      expect(updated?.name).toBe('Nama Baru')
      expect(updated?.username).toBe(username)
    })

    it('deletes an event with its attendances', async () => {
      const event = await makeEvent()
      await store.createAttendance({
        eventId: event.id,
        data: { nama: 'A', nim: '99999999' },
        displayName: 'A',
        identityValue: '99999999',
        method: 'qr',
      })
      await store.deleteEvent(event.id)
      expect(await store.getEvent(event.id)).toBeNull()
      expect(await store.countAttendances(event.id)).toBe(0)
    })

    it('allows the same identity in different sessions when keys differ', async () => {
      const event = await makeEvent()
      const first = await store.createSession({
        eventId: event.id,
        name: 'Hari 1',
        openAt: '2026-12-09T01:00:00.000Z',
        closeAt: '2026-12-09T04:00:00.000Z',
      })
      const second = await store.createSession({
        eventId: event.id,
        name: 'Hari 2',
        openAt: '2026-12-10T01:00:00.000Z',
        closeAt: '2026-12-10T04:00:00.000Z',
      })
      const day1 = await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Multi Hari', nim: '33300001' },
        displayName: 'Multi Hari',
        identityValue: '33300001',
        identityKey: `33300001::${first.id}`,
        sessionId: first.id,
        method: 'qr',
      })
      const day2 = await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Multi Hari', nim: '33300001' },
        displayName: 'Multi Hari',
        identityValue: '33300001',
        identityKey: `33300001::${second.id}`,
        sessionId: second.id,
        method: 'qr',
      })
      expect(day1.id).not.toBe(day2.id)
      expect((await store.getAttendanceByIdentity(event.id, '33300001', second.id))?.id).toBe(day2.id)
      await expect(
        store.createAttendance({
          eventId: event.id,
          data: { nama: 'Multi Hari', nim: '33300001' },
          displayName: 'Multi Hari',
          identityValue: '33300001',
          identityKey: `33300001::${first.id}`,
          sessionId: first.id,
          method: 'qr',
        }),
      ).rejects.toBeInstanceOf(DuplicateIdentityError)
    })

    it('supports sessions, members, audit, templates, invites and idempotency', async () => {
      const event = await makeEvent()
      const session = await store.createSession({
        eventId: event.id,
        name: 'Hari 1',
        openAt: '2026-12-09T01:00:00.000Z',
        closeAt: '2026-12-09T04:00:00.000Z',
      })
      expect((await store.listSessions(event.id)).map((s) => s.name)).toEqual(['Hari 1'])

      const extra = await store.createUser({
        name: 'Anggota',
        username: `member-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
        passwordHash: 'scrypt:00:00',
        role: 'panitia',
      })
      await store.addEventMember(event.id, extra.id)
      expect((await store.listEventMembers(event.id)).map((m) => m.userId)).toContain(extra.id)
      const accessible = await store.listAccessibleEvents(extra.id)
      expect(accessible.some((e) => e.id === event.id)).toBe(true)

      const present = await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Idem', nim: '12100001' },
        displayName: 'Idem',
        identityValue: '12100001',
        method: 'qr',
        clientUuid: 'contract-client-1',
        sessionId: session.id,
      })
      expect((await store.getAttendanceByIdentity(event.id, '12100001'))?.id).toBe(present.id)
      expect((await store.getAttendanceByClientUuid(event.id, 'contract-client-1'))?.id).toBe(
        present.id,
      )
      await expect(
        store.createAttendance({
          eventId: event.id,
          data: { nama: 'Idem Lagi', nim: '12100002' },
          displayName: 'Idem Lagi',
          identityValue: '12100002',
          method: 'qr',
          clientUuid: 'contract-client-1',
        }),
      ).rejects.toBeInstanceOf(DuplicateIdentityError)

      await store.createAttendance({
        eventId: event.id,
        data: { nama: 'Antre', nim: '12100003' },
        displayName: 'Antre',
        identityValue: '12100003',
        method: 'qr',
        status: 'waitlist',
      })
      expect(await store.countAttendances(event.id)).toBe(1)
      expect(await store.countAttendances(event.id, { status: 'waitlist' })).toBe(1)
      expect(await store.countAttendances(event.id, { sessionId: session.id })).toBe(1)
      const offsetPage = await store.listAttendances(event.id, { limit: 1, offset: 1 })
      expect(offsetPage).toHaveLength(1)

      await store.recordAudit({
        eventId: event.id,
        attendanceId: present.id,
        actorId: userId,
        action: 'updated',
        detail: 'Idem',
      })
      const audit = await store.listAudit(present.id)
      expect(audit[0]?.action).toBe('updated')
      expect((await store.listAuditForAttendances([present.id, '00000000-0000-0000-0000-000000000000'])).map((a) => a.id)).toEqual(audit.map((a) => a.id))

      const template = await store.createTemplate({
        ownerId: userId,
        name: 'Template Kontrak',
        formSchema: [{ key: 'nama', label: 'Nama', type: 'text', required: true }],
        identityField: 'nama',
      })
      expect((await store.listTemplates(userId)).some((t) => t.id === template.id)).toBe(true)
      await store.deleteTemplate(template.id)
      expect((await store.listTemplates(userId)).some((t) => t.id === template.id)).toBe(false)

      const invite = await store.createInvite({
        tokenHash: `hash-${Date.now()}`,
        createdBy: userId,
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      })
      expect((await store.getInviteByHash(invite.tokenHash))?.id).toBe(invite.id)
      expect(await store.markInviteUsed(invite.id)).toBe(true)
      expect(await store.markInviteUsed(invite.id)).toBe(false)
      expect((await store.getInviteByHash(invite.tokenHash))?.usedAt).not.toBeNull()

      const before = (await store.findUserById(userId))?.sessionVersion ?? 0
      await store.bumpSessionVersion(userId)
      expect((await store.findUserById(userId))?.sessionVersion).toBe(before + 1)

      await store.deleteSession(session.id)
      expect(await store.listSessions(event.id)).toEqual([])
      expect((await store.getAttendance(present.id))?.sessionId).toBeNull()

      await store.removeEventMember(event.id, extra.id)
      expect((await store.listEventMembers(event.id)).map((m) => m.userId)).not.toContain(extra.id)
      await store.deleteUser(extra.id)
    })
  })
}
