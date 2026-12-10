import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { ServiceWorkerRegistration } from '@/components/service-worker-registration'
import { ToastProvider } from '@/components/toast'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Hadiria',
    template: '%s | Hadiria',
  },
  description: 'Absensi QR dan buku tamu untuk kegiatan kampus.',
  applicationName: 'Hadiria',
  icons: {
    icon: '/logo-mark.svg',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Hadiria',
    statusBarStyle: 'default',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0f2a43',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <Script id="theme-init" strategy="beforeInteractive">
        {`try{var t=localStorage.getItem('hadiria-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t}}catch(e){}`}
      </Script>
      <body>
        <ToastProvider>{children}</ToastProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  )
}
