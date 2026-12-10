import type { Metadata } from 'next'
import Image from 'next/image'
import { getStore } from '@/lib/db'
import { hashInviteToken } from '@/lib/auth/invite'
import { AcceptInviteForm } from './accept-invite-form'

export const metadata: Metadata = {
  title: 'Undangan panitia',
  robots: { index: false, follow: false },
}

function isInviteCurrentlyValid(invite: { usedAt: string | null; expiresAt: string } | null): boolean {
  return Boolean(invite && !invite.usedAt && new Date(invite.expiresAt).getTime() >= Date.now())
}

export default async function InvitePage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string | string[] }>
}) {
  const query = await searchParams
  const token = typeof query.p === 'string' ? query.p : ''
  const invite = token ? await getStore().getInviteByHash(hashInviteToken(token)) : null
  const valid = isInviteCurrentlyValid(invite)

  return (
    <main className="center-page">
      <div className="auth-brand">
        <Image src="/logo-mark.svg" alt="Logo Hadiria" width={72} height={72} priority />
        <h1>Hadiria</h1>
        <p className="muted small">Absensi QR dan buku tamu kegiatan kampus</p>
      </div>
      <div className="card auth-card">
        {valid ? (
          <>
            <h2 className="mt-0">Buat akun panitia</h2>
            <p className="muted small">Kamu diundang menjadi panitia. Isi data di bawah untuk masuk.</p>
            <AcceptInviteForm token={token} />
          </>
        ) : (
          <>
            <h2 className="mt-0">Undangan tidak valid</h2>
            <p className="muted small mb-0">
              Tautan ini tidak sah, sudah dipakai, atau sudah kedaluwarsa. Minta tautan baru ke
              admin.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
