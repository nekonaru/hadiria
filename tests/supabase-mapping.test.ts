import { describe, expect, it } from 'vitest'
import { toEventPatch, toEventRow, toUserRow } from '@/lib/db/supabase-mapping'

describe('supabase row mapping', () => {
  it('maps a user to snake_case columns', () => {
    expect(
      toUserRow({ name: 'Panitia', username: 'panitia', passwordHash: 'hash', role: 'admin' }),
    ).toEqual({ name: 'Panitia', username: 'panitia', password_hash: 'hash', role: 'admin', session_version: 0 })
  })

  it('maps an event to snake_case columns', () => {
    const row = toEventRow({
      title: 'Seminar',
      description: 'd',
      location: 'Aula',
      eventDate: '2026-12-09',
      openAt: '2026-12-09T01:00:00.000Z',
      closeAt: '2026-12-09T07:00:00.000Z',
      qrMode: 'dynamic',
      qrSecret: 'secret',
      status: 'open',
      formSchema: [{ key: 'nama', label: 'Nama', type: 'text', required: true }],
      identityField: 'nama',
      createdBy: 'user-1',
    })
    expect(row).toMatchObject({
      event_date: '2026-12-09',
      open_at: '2026-12-09T01:00:00.000Z',
      qr_mode: 'dynamic',
      identity_field: 'nama',
      created_by: 'user-1',
    })
    expect(row.eventDate).toBeUndefined()
    expect(row.createdBy).toBeUndefined()
  })

  it('maps an event patch and drops undefined values', () => {
    expect(
      toEventPatch({ eventDate: '2026-01-01', status: 'open', title: undefined }),
    ).toEqual({ event_date: '2026-01-01', status: 'open' })
  })
})
