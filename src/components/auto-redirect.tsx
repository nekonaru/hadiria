'use client'

import { useEffect } from 'react'

export function AutoRedirect({ href, seconds }: { href: string; seconds: number }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      window.location.href = href
    }, seconds * 1000)
    return () => clearTimeout(timer)
  }, [href, seconds])

  return null
}
