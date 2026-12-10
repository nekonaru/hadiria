import Image from 'next/image'
import Link from 'next/link'
import { requireUser } from '@/lib/auth/dal'
import { logoutAction } from '@/lib/actions/auth'
import { NavLinks } from '@/components/nav-links'
import { ThemeToggle } from '@/components/theme-toggle'
import { KeyboardShortcuts } from '@/components/keyboard-shortcuts'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()

  return (
    <>
      <KeyboardShortcuts />
      <header className="app-header">
        <div className="container">
          <a className="skip-link" href="#main">
            Lewati ke konten
          </a>
          <Link className="brand" href="/dashboard">
            <Image src="/logo-mark.svg" alt="" width={30} height={30} />
            Hadiria
          </Link>
          <nav className="app-nav" aria-label="Navigasi utama">
            <NavLinks isAdmin={user.role === 'admin'} />
          </nav>
          <div className="header-user">
            <ThemeToggle />
            <span>{user.name}</span>
            <form action={logoutAction}>
              <button type="submit">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main className="page" id="main">
        <div className="container">{children}</div>
      </main>
    </>
  )
}
