'use client'

import { useActionState } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import { manualAttendanceAction, type ManualState } from '@/lib/actions/events'
import type { FormField } from '@/lib/db/types'

const initialState: ManualState = {}

export function ManualForm({ eventId, fields }: { eventId: string; fields: FormField[] }) {
  const [state, formAction, pending] = useActionState(manualAttendanceAction, initialState)

  return (
    <form action={formAction} key={state.success ?? 'manual-form'}>
      <input type="hidden" name="eventId" value={eventId} />
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      <div className="form-grid">
        {fields.map((field) => (
          <FormFieldInput key={field.key} field={field} namePrefix="f_" />
        ))}
      </div>
      <button className="btn btn-navy btn-sm" type="submit" disabled={pending}>
        {pending ? 'Menyimpan...' : 'Tandai hadir manual'}
      </button>
      {state.success ? (
        <div className="toast toast-auto" role="status">
          {state.success}
        </div>
      ) : null}
    </form>
  )
}
