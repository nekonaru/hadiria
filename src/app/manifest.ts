import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Hadiria - Absensi QR Kegiatan Kampus',
    short_name: 'Hadiria',
    id: '/',
    scope: '/',
    description: 'Absensi QR dan buku tamu untuk kegiatan kampus.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f7f9',
    theme_color: '#0f2a43',
    lang: 'id',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Buat event', url: '/events/new' },
      { name: 'Dashboard', url: '/dashboard' },
    ],
  }
}
