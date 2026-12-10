import Image from 'next/image'
import Link from 'next/link'
import { requireUser } from '@/lib/auth/dal'
import { logoutAction } from '@/lib/actions/auth'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()

  return (
    <>
      <header className="app-header">
        <div className="container">
          <Link className="brand" href="/dashboard">
            <Image src="/logo-mark.svg" alt="" width={30} height={30} />
            Hadiria
          </Link>
          <nav className="app-nav">
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/events/new">Buat Event</Link>
            <Link href="/account">Akun</Link>
            {user.role === 'admin' ? <Link href="/users">Pengguna</Link> : null}
          </nav>
          <div className="header-user">
            <span>{user.name}</span>
            <form action={logoutAction}>
              <button type="submit">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main className="page">
        <div className="container">{children}</div>
      </main>
    </>
  )
}
