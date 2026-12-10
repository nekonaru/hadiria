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

export function QrScreen({ eventId, eventTitle, initial }: Props) {
  const [data, setData] = useState<QrPayload>(initial)
  const [seconds, setSeconds] = useState(initial.secondsLeft)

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
        if (!response.ok) return
        const payload = (await response.json()) as QrPayload
        setData(payload)
        setSeconds(payload.secondsLeft)
      } catch {
        // Keep showing the last QR when the network hiccups.
      }
    }, 5000)
    return () => clearInterval(poll)
  }, [eventId])

  const shortUrl = data.url.split('?')[0].replace(/^https?:\/\//, '')

  return (
    <div className="qr-screen">
      <h1>{eventTitle}</h1>
      <p className="meta">Scan QR ini untuk absen</p>
      <div className="qr-box" dangerouslySetInnerHTML={{ __html: data.svg }} />
      <p className="qr-count" aria-live="polite">Hadir: {data.count} orang</p>
      {data.dynamic ? (
        <p className="qr-timer">QR berganti dalam {seconds} detik</p>
      ) : (
        <p className="qr-hint">QR statis untuk seluruh acara</p>
      )}
      <p className="qr-hint">
        Tidak bisa scan? Buka <strong>{shortUrl}</strong>
      </p>
      <Link className="back-link" href={`/events/${eventId}`}>
        Kembali ke detail event
      </Link>
    </div>
  )
}
