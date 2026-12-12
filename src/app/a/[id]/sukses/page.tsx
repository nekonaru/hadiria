import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { InstallPrompt } from '@/components/install-prompt'
import { ShareProof } from '@/components/share-proof'
import { SuccessHaptic } from '@/components/success-haptic'
import { getStore } from '@/lib/db'
import { formatTime } from '@/lib/shared/format'
import { verifyProofToken } from '@/lib/proof/token'

export const metadata: Metadata = {
  title: 'Absen berhasil',
  robots: { index: false, follow: false },
}

export default async function SuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{
    p?: string | string[]
    sudah?: string | string[]
    antre?: string | string[]
    pos?: string | string[]
  }>
}) {
  const { id } = await params
  const query = await searchParams
  const event = await getStore().getEvent(id)
  if (!event) notFound()

  const token = typeof query.p === 'string' ? query.p : ''
  const proof = verifyProofToken(token)
  const validProof = proof && proof.eventId === id ? proof : null
  const alreadyRecorded = query.sudah === '1'
  const waitlisted = query.antre === '1'
  const waitlistPosition = Number(typeof query.pos === 'string' ? query.pos : '')
  const showPosition = Number.isInteger(waitlistPosition) && waitlistPosition > 0

  return (
    <main className="center-page">
      <SuccessHaptic eventId={id} />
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
        <h1>{waitlisted ? 'Daftar tunggu' : alreadyRecorded ? 'Sudah tercatat' : 'Berhasil!'}</h1>
        {waitlisted ? (
          <>
            <p className="muted">
              Kuota kehadiran sudah penuh, jadi kamu masuk daftar tunggu. Panitia akan
              menghubungimu bila ada kursi yang kosong.
            </p>
            {showPosition ? (
              <p className="muted small mb-0">Posisi antrean kamu saat ini: {waitlistPosition}.</p>
            ) : null}
          </>
        ) : validProof ? (
          <>
            <p>
              Halo, <strong>{validProof.name}</strong>.
            </p>
            <p className="muted">Kamu tercatat hadir pukul {formatTime(validProof.checkedInAt)}.</p>
            <a
              className="btn btn-primary mt-2"
              href={`/a/${id}/bukti?p=${encodeURIComponent(token)}`}
            >
              Download bukti kehadiran (PDF)
            </a>
            <ShareProof
              title="Bukti kehadiran Hadiria"
              text={`${validProof.name} tercatat hadir di ${event.title} pukul ${formatTime(validProof.checkedInAt)}.`}
              url={`/a/${id}/bukti?p=${encodeURIComponent(token)}`}
            />
          </>
        ) : (
          <p>Absen kamu sudah tercatat.</p>
        )}
        <p className="small muted mb-0 mt-2">Tunjukkan layar ini ke panitia bila diminta.</p>
      </div>
      <p className="muted small center">{event.title}</p>
      <div className="center">
        <InstallPrompt />
      </div>
    </main>
  )
}
