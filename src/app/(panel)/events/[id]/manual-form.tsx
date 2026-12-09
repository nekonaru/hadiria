'use client'

import { useActionState } from 'react'
import { manualAttendanceAction, type ManualState } from '@/lib/actions/events'
import type { FormField } from '@/lib/db/types'

const initialState: ManualState = {}

export function ManualForm({ eventId, fields }: { eventId: string; fields: FormField[] }) {
  const [state, formAction, pending] = useActionState(manualAttendanceAction, initialState)

  return (
    <form action={formAction}>
      <input type="hidden" name="eventId" value={eventId} />
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state.success ? <div className="alert alert-success">{state.success}</div> : null}
      <div className="form-grid">
        {fields.map((field) => (
          <div className="field" key={field.key}>
            <label className="label" htmlFor={`manual-${field.key}`}>
              {field.label}
              {field.required ? ' *' : ''}
            </label>
            {field.type === 'select' ? (
              <select
                className="select"
                id={`manual-${field.key}`}
                name={`f_${field.key}`}
                required={field.required}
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
                id={`manual-${field.key}`}
                name={`f_${field.key}`}
                type={field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'}
                inputMode={field.type === 'number' ? 'numeric' : undefined}
                required={field.required}
                maxLength={200}
              />
            )}
          </div>
        ))}
      </div>
      <button className="btn btn-navy btn-sm" type="submit" disabled={pending}>
        {pending ? 'Menyimpan...' : 'Tandai hadir manual'}
      </button>
    </form>
  )
}
