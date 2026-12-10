'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

export interface QrPayload {
  svg: string
  url: string
  count: number
  secondsLeft: number
  dynamic: boolean
}

interface Props {
  eventId: string
  eventTitle: string
  initial: QrPayload
}

interface WakeLockLike {
  release: () => Promise<void>
}

type WakeLockNavigator = Navigator & {
  wakeLock?: { request: (type: 'screen') => Promise<WakeLockLike> }
}

export function QrScreen({ eventId, eventTitle, initial }: Props) {
  const [data, setData] = useState<QrPayload>(initial)
  const [seconds, setSeconds] = useState(initial.secondsLeft)
  const [stale, setStale] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    if (!data.dynamic) return
    const tick = setInterval(() => {
      setSeconds((current) => (current <= 1 ? 30 : current - 1))
    }, 1000)
    return () => clearInterval(tick)
  }, [data.dynamic])

  useEffect(() => {
    const poll = setInterval(async () => {
      if (document.hidden) return
      try {
        const response = await fetch(`/api/events/${eventId}/token`, { cache: 'no-store' })
        if (!response.ok) {
          setStale(true)
          return
        }
        const payload = (await response.json()) as QrPayload
        setData(payload)
        setSeconds(payload.secondsLeft)
        setStale(false)
      } catch {
        setStale(true)
      }
    }, 5000)
    return () => clearInterval(poll)
  }, [eventId])

  useEffect(() => {
    let lock: WakeLockLike | null = null
    const nav = navigator as WakeLockNavigator

    const acquire = async () => {
      try {
        lock = (await nav.wakeLock?.request('screen')) ?? null
      } catch {
        // Wake lock is a progressive enhancement.
      }
    }
    acquire()

    const onVisibility = () => {
      if (document.visibilityState === 'visible') acquire()
    }
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('fullscreenchange', onFullscreen)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('fullscreenchange', onFullscreen)
      lock?.release().catch(() => {})
    }
  }, [])

  async function toggleFullscreen(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      // Browsers without fullscreen support simply stay as they are.
    }
  }

  const shortUrl = data.url.split('?')[0].replace(/^https?:\/\//, '')

  return (
    <div className="qr-screen">
      <h1>{eventTitle}</h1>
      <p className="meta">Scan QR ini untuk absen</p>
      <div className="qr-box" dangerouslySetInnerHTML={{ __html: data.svg }} />
      <p className="qr-count" aria-live="polite">
        Hadir: {data.count} orang
      </p>
      {data.dynamic ? (
        <p className="qr-timer">QR berganti dalam {seconds} detik</p>
      ) : (
        <p className="qr-hint">QR statis untuk seluruh acara</p>
      )}
      {stale ? (
        <p className="qr-timer" role="status">
          Koneksi terputus, mencoba menyambung ulang...
        </p>
      ) : null}
      <p className="qr-hint">
        Tidak bisa scan? Buka <strong>{shortUrl}</strong>
      </p>
      <div className="qr-controls no-print">
        <button className="btn btn-on-dark btn-sm" type="button" onClick={toggleFullscreen}>
          {fullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
        </button>
        <Link className="btn btn-on-dark btn-sm" href={`/events/${eventId}`}>
          Kembali
        </Link>
      </div>
    </div>
  )
}
