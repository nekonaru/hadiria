import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { deleteUserAction } from '@/lib/actions/users'
import { ConfirmButton } from '@/components/confirm-button'
import { requireUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { formatDate } from '@/lib/shared/format'
import { UserForm } from './user-form'
import { InviteForm } from './invite-form'
import { RoleForm } from './role-form'
import { ResetPasswordForm } from './reset-password-form'

export const metadata: Metadata = {
  title: 'Pengguna',
}

export default async function UsersPage() {
  const current = await requireUser()
  if (current.role !== 'admin') notFound()
  const users = await getStore().listUsers()

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pengguna</h1>
          <p className="sub">Akun panitia yang bisa mengelola event.</p>
        </div>
      </div>

      <div className="card mb-2">
        <h2>Tambah panitia</h2>
        <UserForm />
      </div>

      <div className="card mb-2">
        <h2>Undang panitia</h2>
        <InviteForm />
      </div>

      <div className="card">
        <h2>Daftar akun</h2>
        <div className="table-wrap">
          <table className="table">
            <caption>Daftar akun panitia dan admin Hadiria</caption>
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col">Username</th>
                <th scope="col">Peran</th>
                <th scope="col">Dibuat</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td className="mono">{user.username}</td>
                  <td>{user.role === 'admin' ? 'Admin' : 'Panitia'}</td>
                  <td className="nowrap">{formatDate(user.createdAt)}</td>
                  <td>
                    {user.id === current.id ? (
                      <span className="muted small">Akun kamu</span>
                    ) : (
                      <div className="row" style={{ gap: 8 }}>
                        <RoleForm userId={user.id} username={user.username} role={user.role} />
                        <form action={deleteUserAction}>
                          <input type="hidden" name="userId" value={user.id} />
                          <ConfirmButton
                            className="btn btn-danger btn-sm"
                            message={`Hapus pengguna ${user.username} beserta semua event miliknya dan data kehadirannya?`}
                          >
                            Hapus
                          </ConfirmButton>
                        </form>
                        <details>
                          <summary className="btn btn-ghost btn-sm" style={{ listStyle: 'none' }}>
                            Password
                          </summary>
                          <ResetPasswordForm userId={user.id} username={user.username} />
                        </details>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small mt-1 mb-0">
          Menghapus pengguna juga menghapus event miliknya beserta data kehadirannya.
        </p>
      </div>
    </>
  )
}
