'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

export interface QrPayload {
  svg: string
  url: string
  count: number
  secondsLeft: number
  dynamic: boolean
  sessionName?: string | null
  capacity?: number | null
  lastName: string | null
  recent: string[]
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

type Mode = 'ringkas' | 'poster' | 'daftar'

const RADIUS = 11
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function QrScreen({ eventId, eventTitle, initial }: Props) {
  const [data, setData] = useState<QrPayload>(initial)
  const [endsAt, setEndsAt] = useState(() => Date.now() + initial.secondsLeft * 1000)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [stale, setStale] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [mode, setMode] = useState<Mode>('ringkas')
  const [sound, setSound] = useState(true)
  const previousCount = useRef(initial.count)
  const audioRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    const unlock = () => {
      try {
        audioRef.current ??= new AudioContext()
        void audioRef.current.resume()
      } catch {
        // Audio stays a progressive enhancement.
      }
    }
    window.addEventListener('pointerdown', unlock)
    return () => window.removeEventListener('pointerdown', unlock)
  }, [])

  useEffect(() => {
    if (!data.dynamic) return
    const tick = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [data.dynamic])

  useEffect(() => {
    if (data.count <= previousCount.current || !sound) {
      previousCount.current = data.count
      return
    }
    previousCount.current = data.count
    const context = audioRef.current
    if (!context) return
    try {
      if (context.state === 'suspended') void context.resume()
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.frequency.value = 880
      gain.gain.value = 0.04
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start()
      oscillator.stop(context.currentTime + 0.12)
    } catch {
      // Audio is blocked until the page gets a user gesture.
    }
  }, [data.count, sound])

  useEffect(() => {
    let cancelled = false
    let timer: number | undefined
    let delay = 5000
    async function pollOnce(): Promise<void> {
      if (document.hidden) {
        if (!cancelled) timer = window.setTimeout(pollOnce, delay)
        return
      }
      try {
        const response = await fetch(`/api/events/${eventId}/token`, { cache: 'no-store' })
        if (!response.ok) {
          setStale(true)
          delay = Math.min(delay * 2, 30_000)
        } else {
          const payload = (await response.json()) as QrPayload
          setData(payload)
          setEndsAt(Date.now() + payload.secondsLeft * 1000)
          setStale(false)
          delay = 5000
        }
      } catch {
        setStale(true)
        delay = Math.min(delay * 2, 30_000)
      }
      if (!cancelled) timer = window.setTimeout(pollOnce, delay)
    }
    timer = window.setTimeout(pollOnce, delay)
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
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
  const seconds = Math.max(0, Math.min(30, Math.ceil((endsAt - nowMs) / 1000)))
  const fraction = Math.min(1, Math.max(0, seconds / 30))

  return (
    <div className="qr-screen">
      <h1>{eventTitle}</h1>
      <p className="meta">Scan QR ini untuk absen</p>
      {data.sessionName ? <p className="qr-hint">Sesi {data.sessionName}</p> : null}
      <div
        className={`qr-box${mode === 'poster' ? ' qr-box-poster' : ''}`}
        dangerouslySetInnerHTML={{ __html: data.svg }}
      />
      <p className="qr-count" aria-live="polite">
        Hadir:{' '}
        <span key={data.count} className="count-pop">
          {data.count}
        </span>{' '}
        orang
        {data.capacity != null ? <span className="qr-hint"> dari {data.capacity} kursi</span> : null}
      </p>
      {data.dynamic ? (
        <div className="qr-progress">
          <svg viewBox="0 0 28 28" aria-hidden="true">
            <circle className="track" cx="14" cy="14" r={RADIUS} />
            <circle
              className="value"
              cx="14"
              cy="14"
              r={RADIUS}
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
            />
          </svg>
          <p className="qr-timer">QR berganti dalam {seconds} detik</p>
        </div>
      ) : (
        <p className="qr-hint">QR statis untuk seluruh acara</p>
      )}
      {stale ? (
        <p className="qr-timer" role="status">
          Koneksi terputus, mencoba menyambung ulang...
        </p>
      ) : null}
      {mode === 'daftar' ? (
        data.recent.length > 0 ? (
          <ul className="qr-list">
            {data.recent.map((name, index) => (
              <li key={`${name}-${index}`}>{name}</li>
            ))}
          </ul>
        ) : (
          <p className="qr-last">Menunggu peserta pertama...</p>
        )
      ) : (
        <p className="qr-last">
          {data.lastName ? `Terakhir masuk: ${data.lastName}` : 'Menunggu peserta pertama...'}
        </p>
      )}
      <p className="qr-hint">
        Tidak bisa scan? Buka <strong>{shortUrl}</strong>
      </p>
      <div className="qr-controls no-print">
        <button className="btn btn-on-dark btn-sm" type="button" onClick={toggleFullscreen}>
          {fullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
        </button>
        {(['ringkas', 'poster', 'daftar'] as Mode[]).map((item) => (
          <button
            key={item}
            className="btn btn-on-dark btn-sm"
            style={{ opacity: mode === item ? 1 : 0.55 }}
            aria-pressed={mode === item}
            type="button"
            onClick={() => setMode(item)}
          >
            {item === 'ringkas' ? 'Ringkas' : item === 'poster' ? 'Poster' : 'Daftar'}
          </button>
        ))}
        <button
          className="btn btn-on-dark btn-sm"
          type="button"
          onClick={() => setSound((current) => !current)}
        >
          {sound ? 'Suara: nyala' : 'Suara: mati'}
        </button>
        <Link className="btn btn-on-dark btn-sm" href={`/events/${eventId}`}>
          Kembali
        </Link>
      </div>
    </div>
  )
}
