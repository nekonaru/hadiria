import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AttendForm } from '@/app/a/[id]/attend-form'
import { AutoRedirect } from '@/components/auto-redirect'
import { requireUser } from '@/lib/auth/dal'
import { canAccessEvent, pickActiveSession } from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { formatTime } from '@/lib/shared/format'
import { makeTicket } from '@/lib/qr/ticket'

export const metadata: Metadata = {
  title: 'Mode kiosk',
}

export default async function KioskPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ done?: string; sudah?: string; antre?: string; pos?: string }>
}) {
  const { id } = await params
  const query = await searchParams
  const user = await requireUser()
  const event = await getStore().getEvent(id)
  if (!event || !(await canAccessEvent(user, event))) notFound()

  if (query.done === '1') {
    return (
      <div className="center-page">
          <AutoRedirect href={`/events/${event.id}/kiosk`} seconds={8} />
          <div className="participant-card card confirm-screen">
            <div className="confirm-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <path
                  d="M10 25 L20 34 L38 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h1>{query.antre === '1' ? 'Daftar tunggu' : query.sudah === '1' ? 'Sudah tercatat' : 'Terima kasih!'}</h1>
            <p className="muted">
              {query.antre === '1'
                ? `Kuota penuh, peserta ini masuk daftar tunggu${Number(query.pos) > 0 ? ` (posisi ${query.pos})` : ''}. Halaman kembali ke form dalam 8 detik.`
                : query.sudah === '1'
                  ? 'Peserta ini sudah tercatat sebelumnya. Halaman kembali ke form dalam 8 detik.'
                  : 'Kehadiran tercatat. Halaman kembali ke form dalam 8 detik.'}
            </p>
            <Link className="btn btn-primary" href={`/events/${event.id}/kiosk`}>
              Peserta berikutnya
            </Link>
          </div>
        </div>
      )
  }

  const now = new Date()
  const open =
    event.status === 'open' &&
    now >= new Date(event.openAt) &&
    now <= new Date(event.closeAt)
  const sessions = open ? await getStore().listSessions(event.id) : []
  const activeSession = pickActiveSession(sessions, now)
  const sessionBlocked = open && sessions.length > 0 && !activeSession

  return (
    <div className="center-page">
      <div className="participant-card">
        <div className="event-banner">
          <h1>{event.title}</h1>
          <p>
            Mode kiosk · {formatTime(event.openAt)} sampai {formatTime(event.closeAt)}
            {activeSession ? ` · Sesi ${activeSession.name}` : ''}
            {event.capacity != null ? ` · Kapasitas ${event.capacity}` : ''}
          </p>
        </div>
        <div className="card">
          {open && !sessionBlocked ? (
            <AttendForm
              eventId={event.id}
              fields={event.formSchema}
              ticket={makeTicket(event.id, event.qrSecret)}
              kiosk
              sessionId={activeSession?.id ?? null}
            />
          ) : (
            <div className="alert alert-warning mb-0">
              {sessionBlocked
                ? 'Sesi absen sedang tidak dibuka. Buka sesi dari halaman event.'
                : 'Absen sedang tidak dibuka. Buka absen dari halaman event.'}
            </div>
          )}
        </div>
        <p className="muted small center mt-2">
          Perangkat ini dipakai bergantian. Jangan tinggalkan dalam keadaan login tanpa pengawasan.
        </p>
      </div>
      </div>
    )
}
