'use client'

import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useRef, useState } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import { Spinner } from '@/components/spinner'
import { attendAction, type AttendState } from '@/lib/actions/attend'
import type { FormField } from '@/lib/db/types'
import { joinMultiValue, splitMultiValue } from '@/lib/events/schema'
import { syncConditionalFields } from '@/lib/events/visibility'

const initialState: AttendState = {}

interface Props {
  eventId: string
  fields: FormField[]
  ticket: string
  kiosk?: boolean
  sessionId?: string | null
}

type FieldElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

interface QueuedSubmission {
  values: Record<string, string>
  clientUuid: string
  savedAt: string
}

export function AttendForm({ eventId, fields, ticket, kiosk = false, sessionId }: Props) {
  const router = useRouter()
  const boundAction = attendAction.bind(null, eventId)
  const [state, formAction, pending] = useActionState(boundAction, initialState)
  const [queued, setQueued] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const mountedAtRef = useRef(0)
  const dirtyRef = useRef(false)
  const filledRef = useRef(false)
  const storageKey = `hadiria:${eventId}`
  const queueKey = `hadiria:queue:${eventId}`

  useEffect(() => {
    if (state.error) errorRef.current?.focus()
  }, [state.error])

  useEffect(() => {
    mountedAtRef.current = Date.now()
    const timer = setInterval(() => {
      const age = Date.now() - mountedAtRef.current
      if (age <= 25 * 60_000 || document.hidden) return
      if (kiosk) {
        if (!dirtyRef.current) window.location.reload()
      } else {
        mountedAtRef.current = Date.now()
        router.refresh()
      }
    }, 60_000)
    return () => clearInterval(timer)
  }, [kiosk, router])

  function applyValues(values: Record<string, string>): void {
    const form = formRef.current
    if (!form) return
    for (const field of fields) {
      const value = values[field.key]
      if (!value) continue
      const elements = form.querySelectorAll<FieldElement>(`[name="${field.key}"]`)
      const first = elements[0]
      if (!first) continue
      if (first instanceof HTMLInputElement && first.type === 'checkbox') {
        const selected = splitMultiValue(value)
        elements.forEach((element) => {
          if (element instanceof HTMLInputElement) element.checked = selected.includes(element.value)
        })
      } else if (first instanceof HTMLInputElement && first.type === 'radio') {
        elements.forEach((element) => {
          if (element instanceof HTMLInputElement) element.checked = element.value === value
        })
      } else {
        first.value = value
      }
      if (field.type === 'select' || field.type === 'radio') {
        const optionValues = [...elements].map((element) => element.value)
        const other = form.querySelector<FieldElement>(`[name="${field.key}__other"]`)
        if (other && !optionValues.includes(value)) {
          other.value = value
          if (field.type === 'select') first.value = ''
        }
      }
    }
  }

  function collectValues(): Record<string, string> {
    const form = formRef.current
    const values: Record<string, string> = {}
    if (!form) return values
    for (const field of fields) {
      const elements = form.querySelectorAll<FieldElement>(`[name="${field.key}"]`)
      const first = elements[0]
      if (!first) continue
      const other = form.querySelector<FieldElement>(`[name="${field.key}__other"]`)
      if (first instanceof HTMLInputElement && first.type === 'checkbox') {
        values[field.key] = joinMultiValue(
          [...elements]
            .filter((element): element is HTMLInputElement => element instanceof HTMLInputElement)
            .filter((element) => element.checked)
            .map((element) => element.value),
        )
      } else if (first instanceof HTMLInputElement && first.type === 'radio') {
        const checked = [...elements].find(
          (element): element is HTMLInputElement =>
            element instanceof HTMLInputElement && element.checked,
        )
        values[field.key] = other?.value.trim() || checked?.value || ''
      } else {
        values[field.key] = other?.value.trim() || first.value
      }
    }
    return values
  }

  function ensureClientUuid(): string {
    const form = formRef.current
    const input = form?.querySelector<HTMLInputElement>('[name="client_uuid"]')
    if (input && input.value) return input.value
    let uuid = ''
    try {
      uuid = crypto.randomUUID()
    } catch {
      uuid = `offline-${Date.now()}`
    }
    if (input) input.value = uuid
    return uuid
  }

  useEffect(() => {
    if (filledRef.current) return
    filledRef.current = true
    // Kiosk devices are shared between participants. Remembered answers
    // would leak one person's data into the next person's form.
    if (kiosk) return
    const form = formRef.current
    if (!form) return
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Record<string, string>
      applyValues(saved)
      syncConditionalFields(form, fields)
    } catch {
      // Ignore broken local data.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields, storageKey, kiosk])

  useEffect(() => {
    // Kiosk devices are shared: never auto-submit a submission queued by a
    // previous participant in this browser.
    if (kiosk) return
    function flushQueue(): void {
      const form = formRef.current
      if (!form || document.hidden) return
      try {
        const raw = localStorage.getItem(queueKey)
        if (!raw) return
        const queuedSubmission = JSON.parse(raw) as QueuedSubmission
        applyValues(queuedSubmission.values)
        syncConditionalFields(form, fields)
        const uuidInput = form.querySelector<HTMLInputElement>('[name="client_uuid"]')
        if (uuidInput && queuedSubmission.clientUuid) uuidInput.value = queuedSubmission.clientUuid
        window.setTimeout(() => formRef.current?.requestSubmit(), 300)
      } catch {
        // Ignore broken queue data.
      }
    }
    window.addEventListener('online', flushQueue)
    flushQueue()
    return () => window.removeEventListener('online', flushQueue)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueKey, kiosk])

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    const clientUuid = ensureClientUuid()
    if (!navigator.onLine) {
      if (kiosk) {
        // Shared device: keep the answers on screen for the current person
        // instead of queueing them for whoever stands here next.
        event.preventDefault()
        setQueued(true)
        return
      }
      event.preventDefault()
      const payload: QueuedSubmission = {
        values: collectValues(),
        clientUuid,
        savedAt: new Date().toISOString(),
      }
      try {
        localStorage.setItem(queueKey, JSON.stringify(payload))
      } catch {
        // Storage can be full or disabled; the filled form stays on screen.
      }
      setQueued(true)
      return
    }
    setQueued(false)
    try {
      localStorage.removeItem(queueKey)
    } catch {
      // Ignore storage errors.
    }
    if (kiosk) {
      try {
        localStorage.removeItem(storageKey)
      } catch {
        // Storage can be disabled.
      }
      return
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(collectValues()))
    } catch {
      // Storage can be full or disabled.
    }
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      onChange={(event) => {
        dirtyRef.current = true
        syncConditionalFields(event.currentTarget, fields)
      }}
    >
      <input type="hidden" name="ticket" value={ticket} />
      <input type="hidden" name="kiosk" value={kiosk ? eventId : ''} />
      <input type="hidden" name="sessionId" value={sessionId ?? ''} />
      <input type="hidden" name="client_uuid" defaultValue="" />
      {queued ? (
        <div className="alert alert-warning" role="status">
          {kiosk
            ? 'Kamu sedang offline. Tunggu koneksi kembali, lalu tekan Absen Sekarang lagi.'
            : 'Kamu sedang offline. Jawaban tersimpan di perangkat ini dan akan dikirim otomatis saat internet kembali.'}
        </div>
      ) : null}
      {state.error ? (
        <div className="alert alert-error" role="alert" tabIndex={-1} ref={errorRef}>
          {state.error}
        </div>
      ) : null}
      {fields.map((field, index) => (
        <div key={field.key} data-conditional-field={field.key}>
          <FormFieldInput field={field} autoFocus={index === 0} />
        </div>
      ))}
      <div className="sticky-cta">
        <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={pending} aria-busy={pending}>
          {pending ? (
            <>
              <Spinner /> Mengirim...
            </>
          ) : (
            'Absen Sekarang'
          )}
        </button>
      </div>
    </form>
  )
}
