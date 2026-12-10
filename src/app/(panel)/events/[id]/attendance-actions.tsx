'use client'

import { useActionState, useEffect, useRef } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import { Spinner } from '@/components/spinner'
import { useToast } from '@/components/toast'
import {
  deleteAttendanceAction,
  updateAttendanceAction,
  type ManualState,
} from '@/lib/actions/events'
import type { Attendance, FormField } from '@/lib/db/types'

const initialState: ManualState = {}

export const ATTENDANCE_DELETED_EVENT = 'hadiria:attendance-deleted'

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
  const toast = useToast()
  const errorRef = useRef<HTMLDivElement>(null)
  const announcedRef = useRef('')

  useEffect(() => {
    if (state.success && announcedRef.current !== `update:${state.success}`) {
      announcedRef.current = `update:${state.success}`
      toast(state.success)
    }
  }, [state.success, toast])

  useEffect(() => {
    if (state.error) errorRef.current?.focus()
  }, [state.error])

  useEffect(() => {
    const undo = deleteState.undo
    if (!undo) return
    const key = `${undo.id}:${undo.checkedInAt}`
    if (announcedRef.current === `delete:${key}`) return
    announcedRef.current = `delete:${key}`
    toast(`Baris ${undo.displayName} dihapus.`, {
      actionLabel: 'Batalkan',
      onAction: () => {
        document.querySelector<HTMLButtonElement>('[data-tab-id="attendance"]')?.click()
        window.setTimeout(() => {
          document.getElementById('attendance-undo')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          document.getElementById('attendance-undo-button')?.focus()
        }, 50)
      },
    })
    window.dispatchEvent(new CustomEvent(ATTENDANCE_DELETED_EVENT, { detail: { eventId, undo } }))
  }, [deleteState.undo, eventId, toast])

  return (
    <details>
      <summary className="btn btn-ghost btn-sm" style={{ listStyle: 'none' }}>
        Kelola
      </summary>
      <div className="mt-1">
        {state.error ? (
          <div className="alert alert-error" role="alert" tabIndex={-1} ref={errorRef}>
            {state.error}
          </div>
        ) : null}
        <form action={formAction}>
          <input type="hidden" name="attendanceId" value={attendance.id} />
          <input type="hidden" name="eventId" value={eventId} />
          {fields.map((field) => (
            <FormFieldInput
              key={field.key}
              field={field}
              namePrefix="e_"
              idSuffix={attendance.id}
              defaultValue={attendance.data[field.key]}
            />
          ))}
          <button className="btn btn-navy btn-sm" type="submit" disabled={pending} aria-busy={pending}>
            {pending ? (
              <>
                <Spinner /> Menyimpan...
              </>
            ) : (
              'Simpan koreksi'
            )}
          </button>
        </form>
        {deleteState.error ? (
          <div className="alert alert-error" role="alert">
            {deleteState.error}
          </div>
        ) : null}
        <form action={deleteAction} className="mt-1">
          <input type="hidden" name="attendanceId" value={attendance.id} />
          <input type="hidden" name="eventId" value={eventId} />
          <button className="btn btn-danger btn-sm" type="submit" disabled={deleting} aria-busy={deleting}>
            {deleting ? (
              <>
                <Spinner /> Menghapus...
              </>
            ) : (
              'Hapus baris ini'
            )}
          </button>
        </form>
      </div>
    </details>
  )
}
