import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { closeAllEventsAction, deleteClosedEventsAction, togglePinnedEventAction } from '@/lib/actions/events'
import { requireUser } from '@/lib/auth/dal'
import { parsePinnedCookie, PINNED_COOKIE } from '@/lib/shared/pinned'
import { ConfirmButton } from '@/components/confirm-button'
import { EmptyState } from '@/components/empty-state'
import { getStore } from '@/lib/db'
import { formatDate } from '@/lib/shared/format'

export const metadata: Metadata = {
  title: 'Dashboard',
}

const STATUS_LABEL = { draft: 'Draft', open: 'Dibuka', closed: 'Ditutup' } as const

type Status = keyof typeof STATUS_LABEL

type SortMode = 'newest' | 'upcoming' | 'name'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; sort?: string }>
}) {
  const user = await requireUser()
  const query = await searchParams
  const rawSearch = typeof query.q === 'string' ? query.q.trim() : ''
  const search = rawSearch.toLowerCase()
  const status: Status | undefined =
    query.status === 'open' || query.status === 'closed' || query.status === 'draft'
      ? query.status
      : undefined
  const sort: SortMode =
    query.sort === 'upcoming' || query.sort === 'name' ? query.sort : 'newest'
  const pinned = new Set(parsePinnedCookie((await cookies()).get(PINNED_COOKIE)?.value))

  const store = getStore()
  const events = await store.listEvents(user.role === 'admin' ? null : user.id)
  const filtered = events.filter(
    (event) =>
      (!status || event.status === status) &&
      (!search ||
        event.title.toLowerCase().includes(search) ||
        event.location.toLowerCase().includes(search)),
  )
  const counts = await store.countAttendancesByEvent(filtered.map((event) => event.id))
  const rows = filtered.map((event) => ({ event, count: counts[event.id] ?? 0 }))
  const sortedRows = [...rows].sort((a, b) => {
    const pinDiff = Number(pinned.has(b.event.id)) - Number(pinned.has(a.event.id))
    if (pinDiff !== 0) return pinDiff
    if (sort === 'name') return a.event.title.localeCompare(b.event.title, 'id')
    if (sort === 'upcoming') {
      const byDate = a.event.eventDate.localeCompare(b.event.eventDate)
      if (byDate !== 0) return byDate
    }
    return b.event.createdAt.localeCompare(a.event.createdAt)
  })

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
              if (sort !== 'newest') params.set('sort', sort)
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
              defaultValue={rawSearch}
              placeholder="Cari nama atau lokasi event"
              aria-label="Cari event"
            />
            {status ? <input type="hidden" name="status" value={status} /> : null}
            <select className="select" style={{ maxWidth: 180 }} name="sort" defaultValue={sort} aria-label="Urutkan event">
              <option value="newest">Terbaru dibuat</option>
              <option value="upcoming">Tanggal terdekat</option>
              <option value="name">Nama A-Z</option>
            </select>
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
        <div className="card">
          <EmptyState
            variant="events"
            title="Belum ada event"
            description="Buat event pertama untuk mulai membagikan QR absensi ke peserta. Kamu bisa memilih template form yang siap pakai."
          >
            <Link className="btn btn-primary" href="/events/new">
              Buat event pertama
            </Link>
          </EmptyState>
        </div>
      ) : rows.length === 0 ? (
        <div className="card">
          <EmptyState
            variant="search"
            title="Tidak ada yang cocok"
            description="Tidak ada event yang cocok dengan kata kunci atau status ini. Coba filter lain."
          >
            <Link className="btn btn-ghost btn-sm" href="/dashboard">
              Reset filter
            </Link>
          </EmptyState>
        </div>
      ) : (
        <div className="grid grid-cards">
          {sortedRows.map(({ event, count }) => {
            const isPinned = pinned.has(event.id)
            return (
              <article className="card" key={event.id}>
                <div className="row row-between">
                  <span className={`pill pill-${event.status}`}>{STATUS_LABEL[event.status]}</span>
                  <span className="row" style={{ gap: 6 }}>
                    <span className="muted small">{formatDate(event.eventDate)}</span>
                    <form action={togglePinnedEventAction}>
                      <input type="hidden" name="eventId" value={event.id} />
                      <button
                        type="submit"
                        className="btn btn-ghost btn-sm pin-btn"
                        aria-pressed={isPinned}
                        aria-label={isPinned ? `Lepas pin ${event.title}` : `Sematkan ${event.title}`}
                      >
                        {isPinned ? '★ Terpin' : '☆ Sematkan'}
                      </button>
                    </form>
                  </span>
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
            )
          })}
        </div>
      )}
    </>
  )
}
