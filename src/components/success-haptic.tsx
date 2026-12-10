'use client'

import { useEffect } from 'react'

export function SuccessHaptic({ eventId }: { eventId?: string }) {
  useEffect(() => {
    try {
      navigator.vibrate?.(25)
    } catch {
      // Vibration is a progressive enhancement.
    }
    if (eventId) {
      try {
        localStorage.removeItem(`hadiria:${eventId}`)
      } catch {
        // Storage can be disabled.
      }
    }
  }, [eventId])

  return null
}
