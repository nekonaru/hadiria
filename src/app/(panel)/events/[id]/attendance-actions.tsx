'use client'

import { useActionState } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import {
  deleteAttendanceAction,
  updateAttendanceAction,
  type ManualState,
} from '@/lib/actions/events'
import type { Attendance, FormField } from '@/lib/db/types'

const initialState: ManualState = {}

export function AttendanceActions({
  eventId,
  attendance,
  fields,
}: {
  eventId: string
  attendance: Attendance
  fields: FormField[]
}) {
  const [state, formAction, pending] = useActionState(updateAttendanceAction, initialState)

  return (
    <details>
      <summary className="btn btn-ghost btn-sm" style={{ listStyle: 'none' }}>
        Kelola
      </summary>
      <div className="mt-1">
        {state.error ? (
          <div className="alert alert-error" role="alert">
            {state.error}
          </div>
        ) : null}
        {state.success ? <div className="alert alert-success">{state.success}</div> : null}
        <form action={formAction}>
          <input type="hidden" name="attendanceId" value={attendance.id} />
          <input type="hidden" name="eventId" value={eventId} />
          {fields.map((field) => (
            <FormFieldInput
              key={field.key}
              field={field}
              namePrefix="e_"
              defaultValue={attendance.data[field.key]}
            />
          ))}
          <button className="btn btn-navy btn-sm" type="submit" disabled={pending}>
            {pending ? 'Menyimpan...' : 'Simpan koreksi'}
          </button>
        </form>
        <form action={deleteAttendanceAction} className="mt-1">
          <input type="hidden" name="attendanceId" value={attendance.id} />
          <input type="hidden" name="eventId" value={eventId} />
          <button className="btn btn-danger btn-sm" type="submit">
            Hapus baris ini
          </button>
        </form>
      </div>
    </details>
  )
}
