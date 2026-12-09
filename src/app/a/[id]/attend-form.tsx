'use client'

import { useActionState, useEffect, useRef } from 'react'
import { attendAction, type AttendState } from '@/lib/actions/attend'
import type { FormField } from '@/lib/db/types'

const initialState: AttendState = {}

interface Props {
  eventId: string
  fields: FormField[]
  ticket: string
}

export function AttendForm({ eventId, fields, ticket }: Props) {
  const boundAction = attendAction.bind(null, eventId)
  const [state, formAction, pending] = useActionState(boundAction, initialState)
  const formRef = useRef<HTMLFormElement>(null)
  const storageKey = `hadiria:${eventId}`

  useEffect(() => {
    const form = formRef.current
    if (!form) return
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Record<string, string>
      for (const [key, value] of Object.entries(saved)) {
        const element = form.elements.namedItem(key)
        if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement) {
          element.value = value
        }
      }
    } catch {
      // Ignore broken local data.
    }
  }, [storageKey])

  function rememberAnswers(): void {
    const form = formRef.current
    if (!form) return
    const values: Record<string, string> = {}
    for (const field of fields) {
      const element = form.elements.namedItem(field.key)
      if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement) {
        values[field.key] = element.value
      }
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(values))
    } catch {
      // Storage can be full or disabled.
    }
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={rememberAnswers}>
      <input type="hidden" name="ticket" value={ticket} />
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {fields.map((field) => (
        <div className="field" key={field.key}>
          <label className="label" htmlFor={field.key}>
            {field.label}
            {field.required ? ' *' : ''}
          </label>
          {field.type === 'select' ? (
            <select
              className="select"
              id={field.key}
              name={field.key}
              required={field.required}
              defaultValue=""
            >
              <option value="">Pilih...</option>
              {(field.options ?? []).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          ) : (
            <input
              className="input"
              id={field.key}
              name={field.key}
              required={field.required}
              type={field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'}
              inputMode={field.type === 'number' ? 'numeric' : undefined}
              pattern={field.pattern}
              placeholder={field.placeholder}
              maxLength={200}
            />
          )}
        </div>
      ))}
      <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={pending}>
        {pending ? 'Mengirim...' : 'Absen Sekarang'}
      </button>
    </form>
  )
}
