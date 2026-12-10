import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Offline',
}

export default function OfflinePage() {
  return (
    <main className="center-page">
      <div className="auth-brand">
        <Image src="/logo-mark.svg" alt="Logo Hadiria" width={72} height={72} />
        <h1>Kamu sedang offline</h1>
      </div>
      <div className="card auth-card center">
        <p className="muted">
          Halaman absen butuh internet untuk memeriksa QR dan menyimpan kehadiran. Sambungkan
          kembali lalu coba lagi.
        </p>
        <Link className="btn btn-primary" href="/">
          Coba lagi
        </Link>
      </div>
    </main>
  )
}
