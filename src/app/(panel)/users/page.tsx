import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { deleteUserAction } from '@/lib/actions/users'
import { requireUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { formatDate } from '@/lib/shared/format'
import { UserForm } from './user-form'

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
        <h3>Tambah panitia</h3>
        <UserForm />
      </div>

      <div className="card">
        <h3>Daftar akun</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Username</th>
                <th>Peran</th>
                <th>Dibuat</th>
                <th>Aksi</th>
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
                      <form action={deleteUserAction}>
                        <input type="hidden" name="userId" value={user.id} />
                        <button className="btn btn-danger btn-sm" type="submit">
                          Hapus
                        </button>
                      </form>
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
