'use client'

import { useEffect, useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark'

const EVENT = 'hadiria-theme'

function subscribe(callback: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  media.addEventListener('change', callback)
  window.addEventListener(EVENT, callback)
  return () => {
    media.removeEventListener('change', callback)
    window.removeEventListener(EVENT, callback)
  }
}

function getSnapshot(): Theme {
  const stored = localStorage.getItem('hadiria-theme')
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, () => 'light' as Theme)

  useEffect(() => {
    const stored = localStorage.getItem('hadiria-theme')
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.dataset.theme = stored
    }
  }, [])

  function toggle(): void {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('hadiria-theme', next)
    document.documentElement.dataset.theme = next
    window.dispatchEvent(new Event(EVENT))
  }

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
      title={theme === 'dark' ? 'Tema terang' : 'Tema gelap'}
    >
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  )
}
