import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AttendForm } from '@/app/a/[id]/attend-form'
import { AutoRedirect } from '@/components/auto-redirect'
import { requireUser } from '@/lib/auth/dal'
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
  searchParams: Promise<{ done?: string }>
}) {
  const { id } = await params
  const query = await searchParams
  const user = await requireUser()
  const event = await getStore().getEvent(id)
  if (!event || (event.createdBy !== user.id && user.role !== 'admin')) notFound()

  if (query.done === '1') {
    const proof = event.formSchema.map((field) => field.label).join(', ')
    return (
      <main className="center-page">
        <AutoRedirect href={`/events/${event.id}/kiosk`} seconds={8} />
        <div className="participant-card card confirm-screen">
          <div className="confirm-icon" aria-hidden="true">
            ✓
          </div>
          <h1>Terima kasih!</h1>
          <p className="muted">Kehadiran tercatat. Halaman kembali ke form dalam 8 detik.</p>
          <p className="small muted">{proof}</p>
          <Link className="btn btn-primary" href={`/events/${event.id}/kiosk`}>
            Peserta berikutnya
          </Link>
        </div>
      </main>
    )
  }

  const now = new Date()
  const open =
    event.status === 'open' &&
    now >= new Date(event.openAt) &&
    now <= new Date(event.closeAt)

  return (
    <main className="center-page">
      <div className="participant-card">
        <div className="event-banner">
          <h1>{event.title}</h1>
          <p>
            Mode kiosk · {formatTime(event.openAt)} sampai {formatTime(event.closeAt)}
          </p>
        </div>
        <div className="card">
          {open ? (
            <AttendForm
              eventId={event.id}
              fields={event.formSchema}
              ticket={makeTicket(event.id, event.qrSecret)}
              kiosk
            />
          ) : (
            <div className="alert alert-warning mb-0">
              Absen sedang tidak dibuka. Buka absen dari halaman event.
            </div>
          )}
        </div>
        <p className="muted small center mt-2">
          Perangkat ini dipakai bergantian. Jangan tinggalkan dalam keadaan login tanpa pengawasan.
        </p>
      </div>
    </main>
  )
}
