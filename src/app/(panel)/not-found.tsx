import Link from 'next/link'

export default function PanelNotFound() {
  return (
    <div className="center-page">
      <div className="card auth-card center">
        <h1>Halaman tidak ditemukan</h1>
        <p className="muted">Tautannya mungkin salah, atau event-nya sudah dihapus.</p>
        <Link className="btn btn-primary" href="/dashboard">
          Ke dashboard
        </Link>
      </div>
    </div>
  )
}
