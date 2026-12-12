import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { AutoRefresh } from '@/components/auto-refresh'
import { ConfirmButton } from '@/components/confirm-button'
import { ShareProof } from '@/components/share-proof'
import {
  deleteEventAction,
  deleteSessionAction,
  duplicateEventAction,
  removeEventMemberAction,
  setEventStatusAction,
} from '@/lib/actions/events'
import { requireUser } from '@/lib/auth/dal'
import {
  canAccessEvent,
  effectiveEventStatus,
  isEventOwnerOrAdmin,
  isPastClose,
} from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { getEventCached } from '@/lib/db/cached'
import type { AuditEntry, EventRecord, User } from '@/lib/db/types'
import { appUrl } from '@/lib/env'
import { formatDate, formatDateTime, formatTime, toWibInputValue } from '@/lib/shared/format'
import { AttendanceLive } from './attendance-live'
import { EventTabs, type EventTabId } from './event-tabs'
import { EventSettingsForm, MemberAddForm, SessionCreateForm } from './settings-forms'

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
  user,
  publicUrl,
  search,
  method,
  flaggedOnly,
  sessionFilter,
  statusFilter,
  cols,
  limit,
  initialTab,
}: {
  event: EventRecord
  user: User
  publicUrl: string
  search: string
  method?: 'qr' | 'manual'
  flaggedOnly: boolean
  sessionFilter: string
  statusFilter?: 'present' | 'waitlist'
  cols: string[] | null
  limit: number
  initialTab: EventTabId
}) {
  const store = getStore()
  const filterParams = new URLSearchParams()
  if (search) filterParams.set('q', search)
  if (method) filterParams.set('method', method)
  if (flaggedOnly) filterParams.set('flagged', '1')
  if (sessionFilter) filterParams.set('session', sessionFilter)
  if (statusFilter) filterParams.set('status', statusFilter)
  if (cols !== null) filterParams.set('cols', cols.join(','))

  const moreParams = new URLSearchParams(filterParams)
  moreParams.set('tab', 'daftar')
  moreParams.set('limit', String(Math.min(500, limit * 2)))

  const [attendances, total, statsRows, flagged, sessions, members, allUsers, waitlistTotal] =
    await Promise.all([
      store.listAttendances(event.id, {
        limit,
        search: search || undefined,
        method,
        flagged: flaggedOnly || undefined,
        sessionId: sessionFilter || undefined,
        status: statusFilter,
      }),
      store.countAttendances(event.id),
      store.listAttendances(event.id, { limit: 1000, status: 'present' }),
      store.countFlaggedAttendances(event.id),
      store.listSessions(event.id),
      store.listEventMembers(event.id),
      store.listUsers(),
      store.countAttendances(event.id, { status: 'waitlist' }),
    ])
  const sessionCounts = await Promise.all(
    sessions.map(async (session) => ({
      session,
      count: await store.countAttendances(event.id, { sessionId: session.id }),
    })),
  )
  const auditEntries = await store.listAuditForAttendances(
    attendances.slice(0, 100).map((attendance) => attendance.id),
  )
  const auditByAttendance: Record<string, AuditEntry[]> = {}
  for (const entry of auditEntries) {
    const list = (auditByAttendance[entry.attendanceId] ??= [])
    if (list.length < 5) list.push(entry)
  }
  const lateTotal = event.lateAfter
    ? await store.countAttendancesAfter(event.id, event.lateAfter)
    : null
  const userNames = new Map(allUsers.map((entry) => [entry.id, entry.username]))
  const canManage = await isEventOwnerOrAdmin(user, event)
  const effectiveStatus = effectiveEventStatus(event)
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
            {event.capacity != null ? (
              <span className="muted small">
                {total} dari {event.capacity} kursi
              </span>
            ) : null}
          </div>
        </div>
        {lateTotal !== null ? (
          <div className="card card-tight">
            <div className="stat">
              <span className="stat-value">{lateTotal}</span>
              <span className="stat-label">Terlambat</span>
            </div>
          </div>
        ) : null}
        {waitlistTotal > 0 ? (
          <div className="card card-tight">
            <div className="stat">
              <span className="stat-value">{waitlistTotal}</span>
              <span className="stat-label">Daftar tunggu</span>
            </div>
          </div>
        ) : null}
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

      {sessions.length > 0 ? (
        <div className="card mb-2">
          <h2>Kehadiran per sesi</h2>
          <div className="bar-chart">
            {sessionCounts.map(({ session, count }) => (
              <div className="bar-row" key={session.id}>
                <span className="bar-label">{session.name}</span>
                <span className="bar-track">
                  <span
                    className="bar-fill"
                    style={{ width: `${Math.min(100, (count / Math.max(1, total)) * 100)}%` }}
                  />
                </span>
                <span className="bar-count">{count}</span>
              </div>
            ))}
          </div>
          {waitlistTotal > 0 ? (
            <p className="muted small mt-1 mb-0">{waitlistTotal} peserta di daftar tunggu.</p>
          ) : null}
        </div>
      ) : null}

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
      total={statusFilter === 'waitlist' ? waitlistTotal : statusFilter === 'present' ? total : total + waitlistTotal}
      search={search}
      method={method}
      flaggedOnly={flaggedOnly}
      sessionFilter={sessionFilter}
      statusFilter={statusFilter}
      sessions={sessions.map((session) => ({ id: session.id, name: session.name }))}
      lateAfter={event.lateAfter ?? null}
      auditByAttendance={auditByAttendance}
      cols={cols}
      limit={limit}
      moreHref={moreHref}
    />
  )

  const settings = (
    <>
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
              value={effectiveStatus === 'open' ? 'closed' : 'open'}
            />
            <button className="btn btn-ghost btn-sm" type="submit">
              {effectiveStatus === 'open' ? 'Tutup absen' : 'Buka absen'}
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

    <div className="card mb-2">
      <h2>Unduhan</h2>
      <p className="muted small">
        Rekap dan bukti mencakup seluruh kehadiran event, bukan hanya filter yang sedang aktif.
      </p>
      {total > 0 ? (
        <>
          <div className="row">
            <a className="btn btn-ghost btn-sm" href={`/events/${event.id}/report`}>
              Rekap PDF
            </a>
            {Array.from({ length: Math.min(Math.ceil(total / 500), 10) }, (_, index) => (
              <a
                key={index}
                className="btn btn-ghost btn-sm"
                href={`/events/${event.id}/proofs?chunk=${index + 1}`}
              >
                Bukti bagian {index + 1}
              </a>
            ))}
          </div>
          {Math.ceil(total / 500) > 10 ? (
            <p className="muted small mb-0 mt-1">
              Lebih dari 10 bagian. Ganti angka `chunk` di URL bukti untuk bagian berikutnya.
            </p>
          ) : null}
        </>
      ) : (
        <p className="muted small mb-0">Belum ada kehadiran untuk diunduh.</p>
      )}
    </div>

    <div className="card mb-2">
      <h2>Sesi acara</h2>
      <p className="muted small">
        Sesi membagi kehadiran per hari atau gelombang. QR tetap satu, sesi aktif mengikuti
        jamnya.
      </p>
      {sessions.length === 0 ? (
        <p className="muted small">Belum ada sesi. Absen tercatat tanpa sesi.</p>
      ) : (
        <ul className="plain-list mb-1">
          {sessions.map((session) => (
            <li key={session.id}>
              <strong>{session.name}</strong> · {formatDateTime(session.openAt)} sampai{' '}
              {formatDateTime(session.closeAt)}
              {canManage ? (
                <form action={deleteSessionAction} style={{ display: 'inline', marginLeft: 8 }}>
                  <input type="hidden" name="eventId" value={event.id} />
                  <input type="hidden" name="sessionId" value={session.id} />
                  <button className="btn btn-ghost btn-sm" type="submit">
                    Hapus sesi
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {canManage ? <SessionCreateForm eventId={event.id} /> : null}
    </div>

    <div className="card mb-2">
      <h2>Kapasitas dan keterlambatan</h2>
      {canManage ? (
        <EventSettingsForm
          eventId={event.id}
          capacity={event.capacity ?? null}
          waitlistEnabled={Boolean(event.waitlistEnabled)}
          lateAfterLocal={event.lateAfter ? toWibInputValue(event.lateAfter) : ''}
          identityScope={event.identityScope ?? 'event'}
        />
      ) : (
        <p className="muted small mb-0">Hanya pemilik atau admin yang bisa mengubah ini.</p>
      )}
    </div>

    <div className="card mb-2">
      <h2>Panitia event</h2>
      <p className="muted small">
        Pemilik: {userNames.get(event.createdBy) ?? 'pemilik'}
        {members.length > 0 ? ` · Anggota: ${members.map((m) => userNames.get(m.userId) ?? m.userId).join(', ')}` : ''}
      </p>
      {canManage ? (
        <>
          <MemberAddForm eventId={event.id} />
          {members.length > 0 ? (
            <ul className="plain-list mt-1">
              {members.map((member) => (
                <li key={member.userId}>
                  {userNames.get(member.userId) ?? member.userId}
                  <form action={removeEventMemberAction} style={{ display: 'inline', marginLeft: 8 }}>
                    <input type="hidden" name="eventId" value={event.id} />
                    <input type="hidden" name="userId" value={member.userId} />
                    <button className="btn btn-ghost btn-sm" type="submit">
                      Lepas akses
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <p className="muted small mb-0">Hanya pemilik atau admin yang bisa mengelola anggota.</p>
      )}
    </div>
    </>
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
  searchParams: Promise<{
    q?: string
    method?: string
    flagged?: string
    session?: string
    status?: string
    limit?: string
    cols?: string | string[]
    tab?: string
  }>
}) {
  const { id } = await params
  const query = await searchParams
  const user = await requireUser()
  const event = await getEventCached(id)
  if (!event || !(await canAccessEvent(user, event))) notFound()

  const search = typeof query.q === 'string' ? query.q.trim() : ''
  const method = query.method === 'qr' || query.method === 'manual' ? query.method : undefined
  const flaggedOnly = query.flagged === '1'
  const sessionFilter = typeof query.session === 'string' ? query.session : ''
  const statusFilter: 'present' | 'waitlist' | undefined =
    query.status === 'present' || query.status === 'waitlist' ? query.status : undefined
  const cols: string[] | null =
    query.cols === undefined
      ? null
      : (Array.isArray(query.cols) ? query.cols : query.cols.split(',')).filter(Boolean)
  const filterParams = new URLSearchParams()
  if (search) filterParams.set('q', search)
  if (method) filterParams.set('method', method)
  if (flaggedOnly) filterParams.set('flagged', '1')
  if (sessionFilter) filterParams.set('session', sessionFilter)
  if (statusFilter) filterParams.set('status', statusFilter)
  if (cols !== null) filterParams.set('cols', cols.join(','))
  const filterSuffix = filterParams.toString() ? `?${filterParams}` : ''
  const limit = Math.min(500, Math.max(100, Number(query.limit) || 100))
  const initialTab: EventTabId =
    query.tab === 'daftar' ? 'attendance' : query.tab === 'pengaturan' ? 'settings' : 'summary'

  const headerStore = await headers()
  const origin =
    appUrl() ?? `${headerStore.get('x-forwarded-proto') ?? 'http'}://${headerStore.get('host')}`
  const publicUrl = `${origin}/a/${event.id}`
  const effectiveStatus = effectiveEventStatus(event)
  const statusLabel = isPastClose(event) ? 'Lewat waktu' : STATUS_LABEL[effectiveStatus]

  return (
    <>
      <AutoRefresh seconds={10} enabled={effectiveStatus === 'open'} />
      <div className="page-head">
        <div>
          <div className="row">
            <h1 className="mb-0">{event.title}</h1>
            <span className={`pill pill-${effectiveStatus}`}>{statusLabel}</span>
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
          user={user}
          publicUrl={publicUrl}
          search={search}
          method={method}
          flaggedOnly={flaggedOnly}
          sessionFilter={sessionFilter}
          statusFilter={statusFilter}
          cols={cols}
          limit={limit}
          initialTab={initialTab}
        />
      </Suspense>
    </>
  )
}
