'use client'

import Link from 'next/link'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="center-page">
      <div className="card auth-card">
        <h1>Ada masalah</h1>
        <p className="muted">
          Halaman gagal dimuat. Coba lagi, atau kembali ke dashboard.
          {error.digest ? <span className="mono"> ({error.digest})</span> : null}
        </p>
        <div className="row">
          <button className="btn btn-primary" onClick={reset}>
            Coba lagi
          </button>
          <Link className="btn btn-ghost" href="/dashboard">
            Ke dashboard
          </Link>
        </div>
      </div>
    </main>
  )
}
