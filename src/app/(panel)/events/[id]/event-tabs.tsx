'use client'

import { useRef, useState } from 'react'

export type EventTabId = 'summary' | 'attendance' | 'settings'

const TABS: { id: EventTabId; label: string }[] = [
  { id: 'summary', label: 'Ringkasan' },
  { id: 'attendance', label: 'Daftar hadir' },
  { id: 'settings', label: 'Pengaturan' },
]

interface Props {
  summary: React.ReactNode
  attendance: React.ReactNode
  settings: React.ReactNode
  initialTab?: EventTabId
}

export function EventTabs({ summary, attendance, settings, initialTab = 'summary' }: Props) {
  const [active, setActive] = useState<EventTabId>(initialTab)
  const [visited, setVisited] = useState<Set<EventTabId>>(() => new Set([initialTab]))
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const panels: Record<EventTabId, React.ReactNode> = { summary, attendance, settings }

  function select(id: EventTabId): void {
    setActive(id)
    setVisited((current) => (current.has(id) ? current : new Set(current).add(id)))
  }

  function onKeyDown(event: React.KeyboardEvent, index: number): void {
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const nextIndex = event.key === 'Home' ? 0 : TABS.length - 1
      select(TABS[nextIndex].id)
      tabRefs.current[nextIndex]?.focus()
      return
    }
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const delta = event.key === 'ArrowRight' ? 1 : -1
    const nextIndex = (index + delta + TABS.length) % TABS.length
    const next = TABS[nextIndex]
    select(next.id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <div className="tabs">
      <div className="tab-list" role="tablist" aria-label="Bagian event">
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              tabRefs.current[index] = element
            }}
            type="button"
            role="tab"
            data-tab-id={tab.id}
            id={`tab-${tab.id}`}
            aria-selected={active === tab.id}
            aria-controls={`panel-${tab.id}`}
            tabIndex={active === tab.id ? 0 : -1}
            className="tab-btn"
            onClick={() => select(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {TABS.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`panel-${tab.id}`}
          aria-labelledby={`tab-${tab.id}`}
          className="tab-panel"
          hidden={active !== tab.id}
        >
          {visited.has(tab.id) ? panels[tab.id] : null}
        </div>
      ))}
    </div>
  )
}
