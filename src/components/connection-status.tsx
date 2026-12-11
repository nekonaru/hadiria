'use client'

import { useSyncExternalStore } from 'react'

function subscribe(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

export function ConnectionStatus() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  )

  if (online) return null

  return (
    <div className="alert alert-warning" role="status">
      <p className="mb-1">Kamu sedang offline. Form absen butuh internet untuk dikirim.</p>
      <button className="btn btn-ghost btn-sm" type="button" onClick={() => window.location.reload()}>
        Coba lagi
      </button>
    </div>
  )
}
