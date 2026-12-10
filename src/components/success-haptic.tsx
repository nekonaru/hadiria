'use client'

import { useEffect } from 'react'

export function SuccessHaptic() {
  useEffect(() => {
    try {
      navigator.vibrate?.(25)
    } catch {
      // Vibration is a progressive enhancement.
    }
  }, [])

  return null
}
