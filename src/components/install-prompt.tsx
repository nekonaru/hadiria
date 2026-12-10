'use client'

import { useEffect, useState } from 'react'

interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null)

  useEffect(() => {
    const handler = (raw: Event) => {
      raw.preventDefault()
      setInstallEvent(raw as InstallEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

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
