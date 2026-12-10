import type { Metadata } from 'next'
import Link from 'next/link'
import { closeAllEventsAction, deleteClosedEventsAction } from '@/lib/actions/events'
import { requireUser } from '@/lib/auth/dal'
import { ConfirmButton } from '@/components/confirm-button'
import { getStore } from '@/lib/db'
import { formatDate } from '@/lib/shared/format'

export const metadata: Metadata = {
  title: 'Dashboard',
}

const STATUS_LABEL = { draft: 'Draft', open: 'Dibuka', closed: 'Ditutup' } as const

type Status = keyof typeof STATUS_LABEL

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>
}) {
  const user = await requireUser()
  const query = await searchParams
  const search = typeof query.q === 'string' ? query.q.trim().toLowerCase() : ''
  const status: Status | undefined =
    query.status === 'open' || query.status === 'closed' || query.status === 'draft'
      ? query.status
      : undefined

  const store = getStore()
  const events = await store.listEvents(user.role === 'admin' ? null : user.id)
  const filtered = events.filter(
    (event) =>
      (!status || event.status === status) &&
      (!search ||
        event.title.toLowerCase().includes(search) ||
        event.location.toLowerCase().includes(search)),
  )
  const rows = await Promise.all(
    filtered.map(async (event) => ({ event, count: await store.countAttendances(event.id) })),
  )

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{status === 'closed' ? 'Arsip event' : 'Dashboard'}</h1>
          <p className="sub">Halo, {user.name}. Kelola event dan pantau kehadiran.</p>
        </div>
        <Link className="btn btn-primary" href="/events/new">
          + Buat event
        </Link>
      </div>

      {events.length > 0 ? (
        <>
          <div className="chip-row">
            {[
              { label: 'Semua', value: undefined },
              { label: 'Dibuka', value: 'open' as const },
              { label: 'Draft', value: 'draft' as const },
              { label: 'Ditutup', value: 'closed' as const },
            ].map((chip) => {
              const params = new URLSearchParams()
              if (search) params.set('q', search)
              if (chip.value) params.set('status', chip.value)
              const href = params.toString() ? `/dashboard?${params.toString()}` : '/dashboard'
              return (
                <Link
                  key={chip.label}
                  className={`chip ${status === chip.value ? 'chip-active' : ''}`}
                  href={href}
                >
                  {chip.label}
                </Link>
              )
            })}
          </div>
          <form method="get" className="row mb-2">
            <input
              className="input"
              style={{ maxWidth: 260 }}
              name="q"
              defaultValue={search}
              placeholder="Cari nama atau lokasi event"
              aria-label="Cari event"
            />
            {status ? <input type="hidden" name="status" value={status} /> : null}
            <button className="btn btn-navy btn-sm" type="submit">
              Cari
            </button>
            {search || status ? (
              <Link className="btn btn-ghost btn-sm" href="/dashboard">
                Reset
              </Link>
            ) : null}
          </form>
          <div className="row mb-2">
            <form action={closeAllEventsAction}>
              <ConfirmButton
                className="btn btn-ghost btn-sm"
                message="Tutup semua event yang sedang dibuka?"
              >
                Tutup semua event
              </ConfirmButton>
            </form>
            <form action={deleteClosedEventsAction}>
              <ConfirmButton
                className="btn btn-danger btn-sm"
                message="Hapus semua event milikmu yang sudah ditutup beserta datanya?"
              >
                Hapus event yang ditutup
              </ConfirmButton>
            </form>
          </div>
        </>
      ) : null}

      {events.length === 0 ? (
        <div className="card empty">
          <p>Belum ada event.</p>
          <Link className="btn btn-primary" href="/events/new">
            Buat event pertama
          </Link>
        </div>
      ) : rows.length === 0 ? (
        <div className="card empty">
          <p>Tidak ada event yang cocok dengan filter.</p>
          <Link className="btn btn-ghost btn-sm" href="/dashboard">
            Reset filter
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
