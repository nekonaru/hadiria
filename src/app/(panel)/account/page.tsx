import type { Metadata } from 'next'
import { requireUser } from '@/lib/auth/dal'
import { revokeAllSessionsAction } from '@/lib/actions/users'
import { ConfirmButton } from '@/components/confirm-button'
import { PasswordForm } from './password-form'
import { ProfileForm } from './profile-form'

export const metadata: Metadata = {
  title: 'Akun',
}

export default async function AccountPage() {
  const user = await requireUser()

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Akun</h1>
          <p className="sub">
            Masuk sebagai <strong>{user.name}</strong> ({user.username}, {user.role}).
          </p>
        </div>
      </div>
      <div className="grid grid-cards">
        <div className="card">
          <h2>Profil</h2>
          <ProfileForm name={user.name} username={user.username} />
        </div>
        <div className="card">
          <h2>Ganti password</h2>
          <PasswordForm />
        </div>
        <div className="card">
          <h2>Sesi masuk</h2>
          <p className="muted small">
            Cabut semua sesi akan mengeluarkan akun ini dari semua perangkat, termasuk perangkat
            ini.
          </p>
          <form action={revokeAllSessionsAction}>
            <ConfirmButton
              className="btn btn-danger btn-sm"
              message="Keluar dari semua perangkat di akun ini?"
            >
              Keluar dari semua perangkat
            </ConfirmButton>
          </form>
        </div>
      </div>
    </>
  )
}
