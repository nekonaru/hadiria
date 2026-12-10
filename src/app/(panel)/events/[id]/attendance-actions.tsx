'use client'

import { useActionState } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import {
  deleteAttendanceAction,
  restoreAttendanceAction,
  updateAttendanceAction,
  type ManualState,
} from '@/lib/actions/events'
import type { Attendance, FormField } from '@/lib/db/types'

const initialState: ManualState = {}

function UndoForm({ eventId, undo }: { eventId: string; undo: Attendance }) {
  return (
    <form action={restoreAttendanceAction} className="mt-1">
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="attendance" value={JSON.stringify(undo)} />
      <div className="alert alert-success mb-0">
        <span>Baris dihapus.</span>{' '}
        <button className="btn btn-ghost btn-sm" type="submit">
          Batalkan
        </button>
      </div>
    </form>
  )
}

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
  const [deleteState, deleteAction, deleting] = useActionState(deleteAttendanceAction, initialState)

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
        {deleteState.error ? (
          <div className="alert alert-error" role="alert">
            {deleteState.error}
          </div>
        ) : null}
        {deleteState.undo ? <UndoForm eventId={eventId} undo={deleteState.undo} /> : null}
        <form action={deleteAction} className="mt-1">
          <input type="hidden" name="attendanceId" value={attendance.id} />
          <input type="hidden" name="eventId" value={eventId} />
          <button className="btn btn-danger btn-sm" type="submit" disabled={deleting}>
            {deleting ? 'Menghapus...' : 'Hapus baris ini'}
          </button>
        </form>
      </div>
    </details>
  )
}
