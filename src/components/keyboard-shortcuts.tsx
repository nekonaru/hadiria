'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

export function KeyboardShortcuts() {
  const router = useRouter()
  const lastGRef = useRef(0)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === '/') {
        const search = [...document.querySelectorAll<HTMLElement>('[aria-label^="Cari"]')].find(
          (element) => element.offsetParent !== null,
        )
        if (search) {
          event.preventDefault()
          search.focus()
        }
        return
      }
      if (event.key === 'g') {
        lastGRef.current = Date.now()
        return
      }
      if (Date.now() - lastGRef.current < 800) {
        if (event.key === 'd') {
          event.preventDefault()
          router.push('/dashboard')
        } else if (event.key === 'n') {
          event.preventDefault()
          router.push('/events/new')
        }
        lastGRef.current = 0
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [router])

  return null
}
