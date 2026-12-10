'use client'

import { useActionState, useEffect, useRef } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import { Spinner } from '@/components/spinner'
import { attendAction, type AttendState } from '@/lib/actions/attend'
import type { FormField } from '@/lib/db/types'
import { joinMultiValue, splitMultiValue } from '@/lib/events/schema'

const initialState: AttendState = {}

interface Props {
  eventId: string
  fields: FormField[]
  ticket: string
  kiosk?: boolean
}

type FieldElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

export function AttendForm({ eventId, fields, ticket, kiosk = false }: Props) {
  const boundAction = attendAction.bind(null, eventId)
  const [state, formAction, pending] = useActionState(boundAction, initialState)
  const formRef = useRef<HTMLFormElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const mountedAtRef = useRef(0)
  const dirtyRef = useRef(false)
  const storageKey = `hadiria:${eventId}`

  useEffect(() => {
    if (state.error) errorRef.current?.focus()
  }, [state.error])

  useEffect(() => {
    if (!kiosk) return
    mountedAtRef.current = Date.now()
    const timer = setInterval(() => {
      if (Date.now() - mountedAtRef.current > 25 * 60_000 && !dirtyRef.current) {
        window.location.reload()
      }
    }, 60_000)
    return () => clearInterval(timer)
  }, [kiosk])

  useEffect(() => {
    // Kiosk devices are shared between participants. Remembered answers
    // would leak one person's data into the next person's form.
    if (kiosk) return
    const form = formRef.current
    if (!form) return
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Record<string, string>
      for (const field of fields) {
        const value = saved[field.key]
        if (!value) continue
        const elements = form.querySelectorAll<FieldElement>(`[name="${field.key}"]`)
        const first = elements[0]
        if (!first) continue
        if (first instanceof HTMLInputElement && first.type === 'checkbox') {
          const values = splitMultiValue(value)
          elements.forEach((element) => {
            if (element instanceof HTMLInputElement) element.checked = values.includes(element.value)
          })
        } else if (first instanceof HTMLInputElement && first.type === 'radio') {
          elements.forEach((element) => {
            if (element instanceof HTMLInputElement) element.checked = element.value === value
          })
        } else {
          first.value = value
        }
      }
    } catch {
      // Ignore broken local data.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields, storageKey])

  function rememberAnswers(): void {
    if (kiosk) {
      try {
        localStorage.removeItem(storageKey)
      } catch {
        // Storage can be disabled.
      }
      return
    }
    const form = formRef.current
    if (!form) return
    const values: Record<string, string> = {}
    for (const field of fields) {
      const elements = form.querySelectorAll<FieldElement>(`[name="${field.key}"]`)
      const first = elements[0]
      if (!first) continue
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
        values[field.key] = checked?.value ?? ''
      } else {
        values[field.key] = first.value
      }
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(values))
    } catch {
      // Storage can be full or disabled.
    }
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={rememberAnswers}
      onChange={() => {
        dirtyRef.current = true
      }}
    >
      <input type="hidden" name="ticket" value={ticket} />
      <input type="hidden" name="kiosk" value={kiosk ? eventId : ''} />
      {state.error ? (
        <div className="alert alert-error" role="alert" tabIndex={-1} ref={errorRef}>
          {state.error}
        </div>
      ) : null}
      {fields.map((field, index) => (
        <FormFieldInput key={field.key} field={field} autoFocus={index === 0} />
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
