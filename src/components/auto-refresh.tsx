'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export function AutoRefresh({ seconds = 10, enabled = true }: { seconds?: number; enabled?: boolean }) {
  const router = useRouter()

  useEffect(() => {
    if (!enabled) return
    const timer = setInterval(() => router.refresh(), seconds * 1000)
    return () => clearInterval(timer)
  }, [router, seconds, enabled])

  return null
}
