import type { Metadata } from 'next'
import Link from 'next/link'
import { requireUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { formatDate } from '@/lib/shared/format'

export const metadata: Metadata = {
  title: 'Dashboard',
}

const STATUS_LABEL = { draft: 'Draft', open: 'Dibuka', closed: 'Ditutup' } as const

export default async function DashboardPage() {
  const user = await requireUser()
  const store = getStore()
  const events = await store.listEvents(user.role === 'admin' ? null : user.id)
  const rows = await Promise.all(
    events.map(async (event) => ({ event, count: await store.countAttendances(event.id) })),
  )

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="sub">Halo, {user.name}. Kelola event dan pantau kehadiran.</p>
        </div>
        <Link className="btn btn-primary" href="/events/new">
          + Buat event
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="card empty">
          <p>Belum ada event.</p>
          <Link className="btn btn-primary" href="/events/new">
            Buat event pertama
          </Link>
        </div>
      ) : (
        <div className="grid grid-cards">
          {rows.map(({ event, count }) => (
            <article className="card" key={event.id}>
              <div className="row row-between">
                <span className={`pill pill-${event.status}`}>{STATUS_LABEL[event.status]}</span>
                <span className="muted small">{formatDate(event.eventDate)}</span>
              </div>
              <h2 className="mt-1">{event.title}</h2>
              <p className="muted small mb-1">{event.location || 'Tanpa lokasi'}</p>
              <p className="mb-0">
                <strong>{count}</strong> <span className="muted">kehadiran tercatat</span>
              </p>
              <div className="card-footer">
                <Link className="btn btn-navy btn-sm" href={`/events/${event.id}`}>
                  Detail
                </Link>
                <Link className="btn btn-ghost btn-sm" href={`/events/${event.id}/screen`}>
                  Layar QR
                </Link>
                <a className="btn btn-ghost btn-sm" href={`/events/${event.id}/export.csv`}>
                  Export
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
