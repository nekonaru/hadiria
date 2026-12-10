'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/events/new', label: 'Buat Event' },
  { href: '/account', label: 'Akun' },
  { href: '/users', label: 'Pengguna', adminOnly: true },
]

export function NavLinks({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname()

  return (
    <>
      {LINKS.filter((link) => !link.adminOnly || isAdmin).map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
        return (
          <Link key={link.href} href={link.href} aria-current={active ? 'page' : undefined}>
            {link.label}
          </Link>
        )
      })}
    </>
  )
}
