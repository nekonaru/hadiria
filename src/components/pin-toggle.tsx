'use client'

import { useOptimistic, useTransition } from 'react'

export function PinToggle({
  eventId,
  title,
  initialPinned,
  action,
}: {
  eventId: string
  title: string
  initialPinned: boolean
  action: (formData: FormData) => Promise<void>
}) {
  const [pinned, setPinned] = useOptimistic(initialPinned, (_current, next: boolean) => next)
  const [, startTransition] = useTransition()

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          setPinned(!pinned)
          await action(formData)
        })
      }}
    >
      <input type="hidden" name="eventId" value={eventId} />
      <button
        type="submit"
        className="btn btn-ghost btn-sm pin-btn"
        aria-pressed={pinned}
        aria-label={pinned ? `Lepas pin ${title}` : `Sematkan ${title}`}
      >
        {pinned ? '★ Terpin' : '☆ Sematkan'}
      </button>
    </form>
  )
}
