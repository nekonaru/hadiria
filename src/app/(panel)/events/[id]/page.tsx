import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { AutoRefresh } from '@/components/auto-refresh'
import { ConfirmButton } from '@/components/confirm-button'
import { ShareProof } from '@/components/share-proof'
import { deleteEventAction, duplicateEventAction, setEventStatusAction } from '@/lib/actions/events'
import { requireUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { getEventCached } from '@/lib/db/cached'
import type { EventRecord } from '@/lib/db/types'
import { appUrl } from '@/lib/env'
import { formatDate, formatTime, toWibInputValue } from '@/lib/shared/format'
import { AttendanceLive } from './attendance-live'
import { EventTabs, type EventTabId } from './event-tabs'

export const metadata: Metadata = {
  title: 'Detail Event',
}

const STATUS_LABEL = { draft: 'Draft', open: 'Dibuka', closed: 'Ditutup' } as const

const hourFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  timeZone: 'Asia/Jakarta',
})

function EventBodySkeleton() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Memuat detail event...</span>
      <div className="grid grid-cards mb-2">
        {[0, 1, 2, 3].map((index) => (
          <div className="card card-tight skeleton-card" key={index}>
            <div className="skeleton skeleton-line skeleton-line-short" />
            <div className="skeleton skeleton-line" />
          </div>
        ))}
      </div>
      <div className="card skeleton-card">
        <div className="skeleton skeleton-line skeleton-line-short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line skeleton-line-short" />
      </div>
    </div>
  )
}

async function EventBody({
  event,
  publicUrl,
  search,
  method,
  cols,
  limit,
  initialTab,
}: {
  event: EventRecord
  publicUrl: string
  search: string
  method?: 'qr' | 'manual'
  cols: string[]
  limit: number
  initialTab: EventTabId
}) {
  const store = getStore()
  const filterParams = new URLSearchParams()
  if (search) filterParams.set('q', search)
  if (method) filterParams.set('method', method)
  if (cols.length > 0) filterParams.set('cols', cols.join(','))

  const moreParams = new URLSearchParams(filterParams)
  moreParams.set('tab', 'daftar')
  moreParams.set('limit', String(Math.min(500, limit * 2)))

  const [attendances, total, statsRows] = await Promise.all([
    store.listAttendances(event.id, {
      limit,
      search: search || undefined,
      method,
    }),
    store.countAttendances(event.id),
    store.listAttendances(event.id, { limit: 1000 }),
  ])
  const flagged = statsRows.filter((attendance) => attendance.flagged).length
  const perHour = new Map<string, number>()
  for (const attendance of statsRows) {
    const hour = hourFormatter.format(new Date(attendance.checkedInAt))
    perHour.set(hour, (perHour.get(hour) ?? 0) + 1)
  }
  const hours = [...perHour.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  const maxHour = Math.max(1, ...hours.map(([, count]) => count))
  const peakHour = hours.length > 0 ? hours.reduce((best, row) => (row[1] > best[1] ? row : best))[0] : null
  const arrivalMinutes = statsRows.map((attendance) => {
    const wib = new Date(new Date(attendance.checkedInAt).getTime() + 7 * 60 * 60 * 1000)
    return wib.getUTCHours() * 60 + wib.getUTCMinutes()
  })
  const averageArrival =
    arrivalMinutes.length > 0
      ? Math.round(arrivalMinutes.reduce((sum, value) => sum + value, 0) / arrivalMinutes.length)
      : null
  const averageLabel =
    averageArrival === null
      ? null
      : `${String(Math.floor(averageArrival / 60)).padStart(2, '0')}:${String(averageArrival % 60).padStart(2, '0')}`

  const perDay = new Map<string, number>()
  for (const attendance of statsRows) {
    const key = toWibInputValue(attendance.checkedInAt).slice(0, 10)
    perDay.set(key, (perDay.get(key) ?? 0) + 1)
  }
  const days = [...perDay.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  const maxDay = Math.max(1, ...days.map(([, count]) => count))
  const dayFormatter = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeZone: 'Asia/Jakarta',
  })

  const moreHref =
    attendances.length >= limit && limit < 500
      ? `/events/${event.id}?${moreParams.toString()}`
      : null

  const summary = (
    <>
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
            <ShareProof
              title={`Absen ${event.title}`}
              text={`Absen di ${event.title} lewat tautan ini.`}
              url={publicUrl}
              shareLabel="Bagikan tautan"
              copyLabel="Salin tautan"
            />
          </div>
        </div>
      </div>

      {hours.length > 0 ? (
        <div className="card mb-2">
          <h2>Kehadiran per jam</h2>
          <div className="bar-chart">
            {hours.map(([hour, count]) => (
              <div className="bar-row" key={hour}>
                <span className="bar-label">{hour}</span>
                <span className="bar-track">
                  <span className="bar-fill" style={{ width: `${(count / maxHour) * 100}%` }} />
                </span>
                <span className="bar-count">{count}</span>
              </div>
            ))}
          </div>
          {days.length > 1 ? (
            <>
              <h2 className="mt-2">Kehadiran per hari</h2>
              <div className="bar-chart">
                {days.map(([day, count]) => (
                  <div className="bar-row" key={day}>
                    <span className="bar-label">
                      {dayFormatter.format(new Date(`${day}T00:00:00+07:00`))}
                    </span>
                    <span className="bar-track">
                      <span className="bar-fill" style={{ width: `${(count / maxDay) * 100}%` }} />
                    </span>
                    <span className="bar-count">{count}</span>
                  </div>
                ))}
              </div>
            </>
          ) : null}
          {averageLabel ? (
            <p className="muted small mt-1 mb-0">
              Rata-rata hadir pukul {averageLabel}
              {peakHour ? `, paling ramai pukul ${peakHour}` : ''}.
            </p>
          ) : null}
          {total > statsRows.length ? (
            <p className="muted small mt-1 mb-0">
              Grafik memakai {statsRows.length.toLocaleString('id-ID')} absen terbaru dari{' '}
              {total.toLocaleString('id-ID')} total.
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  )

  const attendance = (
    <AttendanceLive
      eventId={event.id}
      fields={event.formSchema}
      identityField={event.identityField}
      initialAttendances={attendances}
      total={total}
      search={search}
      method={method}
      cols={cols}
      limit={limit}
      moreHref={moreHref}
    />
  )

  const settings = (
    <div className="card mb-2">
      <div className="row row-between">
        <div>
          <h2 className="mb-0">Kontrol event</h2>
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
          <form action={duplicateEventAction}>
            <input type="hidden" name="eventId" value={event.id} />
            <button className="btn btn-ghost btn-sm" type="submit">
              Duplikat
            </button>
          </form>
          <details>
            <summary className="btn btn-ghost btn-sm" style={{ listStyle: 'none' }}>
              Duplikat
            </summary>
            <form action={duplicateEventAction} className="mt-1">
              <input type="hidden" name="eventId" value={event.id} />
              <label className="checkbox-row">
                <input type="checkbox" name="copyForm" value="1" defaultChecked /> Form absen
              </label>
              <label className="checkbox-row">
                <input type="checkbox" name="copyInfo" value="1" defaultChecked /> Info acara
              </label>
              <button className="btn btn-navy btn-sm mt-1" type="submit">
                Buat salinan
              </button>
            </form>
          </details>
          <form action={deleteEventAction}>
            <input type="hidden" name="eventId" value={event.id} />
            <ConfirmButton
              className="btn btn-danger btn-sm"
              message="Hapus event ini beserta semua data kehadirannya?"
            >
              Hapus event
            </ConfirmButton>
          </form>
        </div>
      </div>
    </div>
  )

  return (
    <EventTabs summary={summary} attendance={attendance} settings={settings} initialTab={initialTab} />
  )
}

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ q?: string; method?: string; limit?: string; cols?: string | string[]; tab?: string }>
}) {
  const { id } = await params
  const query = await searchParams
  const user = await requireUser()
  const event = await getEventCached(id)
  if (!event || (event.createdBy !== user.id && user.role !== 'admin')) notFound()

  const search = typeof query.q === 'string' ? query.q.trim() : ''
  const method = query.method === 'qr' || query.method === 'manual' ? query.method : undefined
  const cols = Array.isArray(query.cols)
    ? query.cols
    : typeof query.cols === 'string'
      ? query.cols.split(',').filter(Boolean)
      : []
  const filterParams = new URLSearchParams()
  if (search) filterParams.set('q', search)
  if (method) filterParams.set('method', method)
  if (cols.length > 0) filterParams.set('cols', cols.join(','))
  const filterSuffix = filterParams.toString() ? `?${filterParams}` : ''
  const limit = Math.min(500, Math.max(100, Number(query.limit) || 100))
  const initialTab: EventTabId =
    query.tab === 'daftar' ? 'attendance' : query.tab === 'pengaturan' ? 'settings' : 'summary'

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
          <Link className="btn btn-ghost" href={`/events/${event.id}/edit`}>
            Edit
          </Link>
          <Link className="btn btn-ghost" href={`/events/${event.id}/kiosk`}>
            Kiosk
          </Link>
          {event.qrMode === 'static' ? (
            <a className="btn btn-ghost" href={`/events/${event.id}/poster`}>
              Poster QR
            </a>
          ) : null}
          <a className="btn btn-ghost" href={`/events/${event.id}/export.csv${filterSuffix}`}>
            Export CSV
          </a>
          <a className="btn btn-ghost" href={`/events/${event.id}/export.xlsx${filterSuffix}`}>
            Excel
          </a>
          <a className="btn btn-ghost" href={`/events/${event.id}/proofs`}>
            Bukti semua
          </a>
          <a className="btn btn-ghost" href={`/events/${event.id}/report`}>
            Rekap PDF
          </a>
        </div>
      </div>

      <Suspense fallback={<EventBodySkeleton />}>
        <EventBody
          event={event}
          publicUrl={publicUrl}
          search={search}
          method={method}
          cols={cols}
          limit={limit}
          initialTab={initialTab}
        />
      </Suspense>
    </>
  )
}
