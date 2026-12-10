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

function readStoredTheme(): Theme | null {
  try {
    const stored = localStorage.getItem('hadiria-theme')
    return stored === 'light' || stored === 'dark' ? stored : null
  } catch {
    return null
  }
}

function getSnapshot(): Theme {
  const stored = readStoredTheme()
  if (stored) return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, () => 'light' as Theme)

  useEffect(() => {
    const stored = readStoredTheme()
    if (stored) {
      document.documentElement.dataset.theme = stored
    }
  }, [])

  function toggle(): void {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem('hadiria-theme', next)
    } catch {
      // Storage can be disabled; the toggle still applies for this page.
    }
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
