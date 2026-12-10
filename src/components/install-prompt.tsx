'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISSED_KEY = 'hadiria:install-dismissed'

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIosSafari(): boolean {
  const ua = window.navigator.userAgent
  const ios = /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && 'ontouchend' in window)
  const safari = /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua)
  return ios && safari
}

function getIosHintSnapshot(): boolean {
  if (isStandalone() || !isIosSafari()) return false
  try {
    return localStorage.getItem(DISMISSED_KEY) !== '1'
  } catch {
    return true
  }
}

function subscribeNoop(): () => void {
  return () => {}
}

function getAndroidHintSnapshot(): boolean {
  if (isStandalone()) return false
  const ua = window.navigator.userAgent
  const androidChrome = /android/i.test(ua) && /chrome\//i.test(ua)
  if (!androidChrome) return false
  try {
    return localStorage.getItem(DISMISSED_KEY) !== '1'
  } catch {
    return true
  }
}

export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null)
  const [dismissedUi, setDismissedUi] = useState(false)
  const iosHintAvailable = useSyncExternalStore(subscribeNoop, getIosHintSnapshot, () => false)
  const androidHintAvailable = useSyncExternalStore(
    subscribeNoop,
    getAndroidHintSnapshot,
    () => false,
  )
  const showIosHint = iosHintAvailable && !dismissedUi
  const showAndroidHint = androidHintAvailable && !dismissedUi && !installEvent

  useEffect(() => {
    const handler = (raw: Event) => {
      raw.preventDefault()
      setInstallEvent(raw as InstallEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  function dismissHint(): void {
    setDismissedUi(true)
    try {
      localStorage.setItem(DISMISSED_KEY, '1')
    } catch {
      // Storage can be disabled.
    }
  }

  if (showIosHint) {
    return (
      <div className="card-tight card install-hint" role="note">
        <p className="small mb-1">
          <strong>Pasang di layar utama:</strong> ketuk tombol Bagikan di Safari, lalu pilih
          Tambah ke Layar Utama.
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={dismissHint}>
          Mengerti
        </button>
      </div>
    )
  }

  if (showAndroidHint) {
    return (
      <div className="card-tight card install-hint" role="note">
        <p className="small mb-1">
          <strong>Pasang di layar utama:</strong> buka menu titik tiga Chrome, lalu pilih
          Tambahkan ke layar Utama.
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={dismissHint}>
          Mengerti
        </button>
      </div>
    )
  }

  if (!installEvent) return null

  return (
    <button
      className="btn btn-ghost btn-sm"
      type="button"
      onClick={async () => {
        await installEvent.prompt()
        setInstallEvent(null)
      }}
    >
      Install aplikasi
    </button>
  )
}
