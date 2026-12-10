import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AutoRefresh } from '@/components/auto-refresh'
import { deleteEventAction, setEventStatusAction } from '@/lib/actions/events'
import { requireUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { appUrl } from '@/lib/env'
import { formatDate, formatDateTime, formatTime } from '@/lib/shared/format'
import { ManualForm } from './manual-form'

export const metadata: Metadata = {
  title: 'Detail Event',
}

const STATUS_LABEL = { draft: 'Draft', open: 'Dibuka', closed: 'Ditutup' } as const

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || (event.createdBy !== user.id && user.role !== 'admin')) notFound()

  const attendances = await store.listAttendances(id, { limit: 100 })
  const total = await store.countAttendances(id)
  const flagged = attendances.filter((attendance) => attendance.flagged).length
  const headerStore = await headers()
  const origin =
    appUrl() ?? `${headerStore.get('x-forwarded-proto') ?? 'http'}://${headerStore.get('host')}`
  const publicUrl = `${origin}/a/${event.id}`

  return (
    <>
      <AutoRefresh seconds={10} enabled={event.status === 'open'} />
      <div className="page-head">
        <div>
          <div className="row">
            <h1 className="mb-0">{event.title}</h1>
            <span className={`pill pill-${event.status}`}>{STATUS_LABEL[event.status]}</span>
          </div>
          <p className="sub">
            {formatDate(event.eventDate)} · {formatTime(event.openAt)} sampai{' '}
            {formatTime(event.closeAt)} · {event.location || 'Tanpa lokasi'}
          </p>
        </div>
        <div className="row">
          <Link className="btn btn-navy" href={`/events/${event.id}/screen`}>
            Layar QR
          </Link>
          <a className="btn btn-ghost" href={`/events/${event.id}/export.csv`}>
            Export CSV
          </a>
        </div>
      </div>

      <div className="grid grid-cards mb-2">
        <div className="card card-tight">
          <div className="stat">
            <span className="stat-value">{total}</span>
            <span className="stat-label">Hadir</span>
          </div>
        </div>
        <div className="card card-tight">
          <div className="stat">
            <span className="stat-value">{flagged}</span>
            <span className="stat-label">Ditandai mencurigakan</span>
          </div>
        </div>
        <div className="card card-tight">
          <div className="stat">
            <span className="stat-value">{event.formSchema.length}</span>
            <span className="stat-label">Field form</span>
          </div>
        </div>
        <div className="card card-tight">
          <div className="stat">
            <span className="stat-value" style={{ fontSize: '1.1rem', wordBreak: 'break-all' }}>
              {publicUrl}
            </span>
            <span className="stat-label">Tautan peserta (tanpa token)</span>
          </div>
        </div>
      </div>

      <div className="card mb-2">
        <div className="row row-between">
          <div>
            <h3 className="mb-0">Kontrol event</h3>
            <p className="muted small mb-0">
              {event.qrMode === 'dynamic'
                ? 'QR dinamis: token berganti tiap 30 detik.'
                : 'QR statis: satu QR sepanjang acara.'}
            </p>
          </div>
          <div className="row">
            <form action={setEventStatusAction}>
              <input type="hidden" name="eventId" value={event.id} />
              <input
                type="hidden"
                name="status"
                value={event.status === 'open' ? 'closed' : 'open'}
              />
              <button className="btn btn-ghost btn-sm" type="submit">
                {event.status === 'open' ? 'Tutup absen' : 'Buka absen'}
              </button>
            </form>
            <details>
              <summary className="btn btn-danger btn-sm" style={{ listStyle: 'none' }}>
                Hapus event
              </summary>
              <form action={deleteEventAction} className="mt-1">
                <input type="hidden" name="eventId" value={event.id} />
                <p className="small muted mb-1">
                  Semua data kehadiran event ini ikut terhapus. Yakin?
                </p>
                <button className="btn btn-danger btn-sm" type="submit">
                  Ya, hapus permanen
                </button>
              </form>
            </details>
          </div>
        </div>
      </div>

      <div className="card mb-2">
        <h3>Absen manual</h3>
        <p className="muted small">
          Untuk peserta yang tidak bisa scan atau HP-nya bermasalah. Tercatat sebagai input
          panitia.
        </p>
        <ManualForm eventId={event.id} fields={event.formSchema} />
      </div>

      <div className="card">
        <h3>Daftar hadir terbaru</h3>
        {attendances.length === 0 ? (
          <p className="empty">Belum ada yang absen.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Nama</th>
                  <th>Metode</th>
                  <th>Data</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendances.map((attendance) => (
                  <tr key={attendance.id}>
                    <td className="nowrap">{formatDateTime(attendance.checkedInAt)}</td>
                    <td>{attendance.displayName}</td>
                    <td>{attendance.method === 'manual' ? 'Manual' : 'QR'}</td>
                    <td className="small muted">
                      {event.formSchema
                        .map((field) => attendance.data[field.key])
                        .filter(Boolean)
                        .join(' · ')}
                    </td>
                    <td>
                      {attendance.flagged ? (
                        <span className="pill pill-flag">Cek</span>
                      ) : (
                        <span className="muted small">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
