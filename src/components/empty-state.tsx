import type { ReactNode } from 'react'

type EmptyVariant = 'events' | 'attendance' | 'search'

const ART: Record<EmptyVariant, ReactNode> = {
  events: (
    <svg viewBox="0 0 72 72" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
      <rect x="10" y="14" width="52" height="48" rx="8" />
      <path d="M10 28h52M24 8v10M48 8v10" strokeLinecap="round" />
      <path d="M20 44c6-8 12-8 16 0s10 8 16 0" strokeLinecap="round" />
    </svg>
  ),
  attendance: (
    <svg viewBox="0 0 72 72" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
      <rect x="16" y="10" width="40" height="52" rx="8" />
      <path d="M26 28l6 6 12-12M26 46h20" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 72 72" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
      <circle cx="32" cy="32" r="16" />
      <path d="M44 44l14 14" strokeLinecap="round" />
      <path d="M25 32h14" strokeLinecap="round" />
    </svg>
  ),
}

export function EmptyState({
  variant = 'events',
  title,
  description,
  children,
}: {
  variant?: EmptyVariant
  title: string
  description: string
  children?: ReactNode
}) {
  return (
    <div className="empty-state">
      {ART[variant]}
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </div>
  )
}
