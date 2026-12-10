import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privasi',
}

export default function PrivacyPage() {
  return (
    <main className="center-page">
      <div className="card" style={{ maxWidth: 680 }}>
        <h1>Privasi dan data</h1>
        <p className="muted">
          Hadiria mengumpulkan data seperlunya untuk mencatat kehadiran peserta acara.
        </p>

        <h2>Data yang disimpan</h2>
        <ul>
          <li>Jawaban yang kamu isi di form acara: nama, NIM, prodi, instansi, kontak, atau field lain yang dibuat panitia.</li>
          <li>Waktu absen, metode (QR atau manual), dan penanda perangkat acak (cookie) untuk mendeteksi penyalahgunaan.</li>
        </ul>

        <h2>Tujuan</h2>
        <p>Hanya untuk keperluan kehadiran acara, rekap panitia, dan penerbitan bukti kehadiran.</p>

        <h2>Penyimpanan</h2>
        <ul>
          <li>Data tersimpan di database milik penyelenggara acara (Supabase Postgres atau SQLite).</li>
          <li>Panitia dapat mengekspor (CSV/Excel) dan menghapus seluruh data sebuah event kapan saja dari halaman event.</li>
          <li>Tidak ada analitik atau pelacak pihak ketiga di aplikasi ini.</li>
        </ul>

        <h2>Akses</h2>
        <p>
          Panitia pemilik event dapat melihat data acaranya. Kunci database hanya ada di server.
        </p>

        <h2>Hakmu</h2>
        <p>
          Hubungi panitia acaramu untuk koreksi atau penghapusan data. Bila kamu menemukan masalah
          keamanan, laporkan lewat halaman{' '}
          <a href="https://github.com/nekonaru/hadiria/blob/main/SECURITY.md">SECURITY.md</a>.
        </p>

        <Link className="btn btn-ghost mt-2" href="/">
          Kembali
        </Link>
      </div>
    </main>
  )
}
