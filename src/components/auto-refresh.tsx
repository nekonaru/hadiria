'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export function AutoRefresh({ seconds = 10, enabled = true }: { seconds?: number; enabled?: boolean }) {
  const router = useRouter()

  useEffect(() => {
    if (!enabled) return
    const timer = setInterval(() => {
      if (document.hidden) return
      router.refresh()
    }, seconds * 1000)
    const onVisible = () => {
      if (!document.hidden) router.refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [router, seconds, enabled])

  return null
}
