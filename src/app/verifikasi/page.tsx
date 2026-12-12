import type { Metadata } from 'next'
import Link from 'next/link'
import { getStore } from '@/lib/db'
import { formatDate, formatDateTime } from '@/lib/shared/format'
import { verifyProofToken } from '@/lib/proof/token'

export const metadata: Metadata = {
  title: 'Verifikasi bukti',
  robots: { index: false, follow: false },
}

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string | string[] }>
}) {
  const query = await searchParams
  const token = typeof query.p === 'string' ? query.p : ''
  const proof = verifyProofToken(token)
  const event = proof ? await getStore().getEvent(proof.eventId) : null
  const valid = proof && event ? { proof, event } : null

  return (
    <main className="center-page">
      <div className="participant-card card confirm-screen">
        {valid ? (
          <>
            <div className="confirm-icon" aria-hidden="true">
              ✓
            </div>
            <h1>Bukti asli</h1>
            <p>
              <strong>{valid.proof.name}</strong>
              {valid.proof.identity ? ` (${valid.proof.identity})` : ''}
            </p>
            <p className="muted">Tercatat hadir pada {formatDateTime(valid.proof.checkedInAt)}.</p>
            <p className="small muted mb-0">
              Event: {valid.event.title}, {formatDate(valid.event.eventDate)}
            </p>
          </>
        ) : (
          <>
            <div className="confirm-icon" style={{ background: 'var(--danger-bg)', color: 'var(--danger-text)' }} aria-hidden="true">
              !
            </div>
            <h1>Bukti tidak valid</h1>
            <p className="muted">
              Tautan ini tidak sah, sudah kedaluwarsa, atau bukan bukti dari Hadiria.
            </p>
          </>
        )}
      </div>
      <Link className="muted small" href="/">
        Hadiria
      </Link>
    </main>
  )
}
