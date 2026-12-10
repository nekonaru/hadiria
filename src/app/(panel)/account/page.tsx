import type { Metadata } from 'next'
import { requireUser } from '@/lib/auth/dal'
import { PasswordForm } from './password-form'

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
            Masuk sebagai <strong>{user.name}</strong> ({user.username}).
          </p>
        </div>
      </div>
      <div className="card" style={{ maxWidth: 520 }}>
        <h3>Ganti password</h3>
        <PasswordForm />
      </div>
    </>
  )
}
