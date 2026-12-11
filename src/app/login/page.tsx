import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ThemeToggle } from '@/components/theme-toggle'
import { LoginForm } from './login-form'

export const metadata: Metadata = {
  title: 'Masuk',
}

export default function LoginPage() {
  return (
    <main className="center-page">
      <div className="auth-brand">
        <Image src="/logo-mark.svg" alt="Logo Hadiria" width={72} height={72} priority />
        <h1>Hadiria</h1>
        <p className="muted small">Absensi QR dan buku tamu kegiatan kampus</p>
      </div>
      <div className="card auth-card">
        <LoginForm />
      </div>
      <div className="center">
        <ThemeToggle />
      </div>
      <p className="muted small">
        Panitia masuk untuk mengelola event. Peserta cukup scan QR. Data peserta disimpan di
        database penyelenggara acara, lihat <Link href="/privasi">privasi dan data</Link>.
      </p>
    </main>
  )
}
