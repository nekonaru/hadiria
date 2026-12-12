'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import { Spinner } from '@/components/spinner'
import { useToast } from '@/components/toast'
import {
  deleteAttendanceAction,
  promoteWaitlistAction,
  setAttendanceFlaggedAction,
  updateAttendanceAction,
  type ManualState,
} from '@/lib/actions/events'
import type { Attendance, AuditEntry, FormField } from '@/lib/db/types'
import { syncConditionalFields } from '@/lib/events/visibility'
import { formatDateTime } from '@/lib/shared/format'

const initialState: ManualState = {}

export const ATTENDANCE_DELETED_EVENT = 'hadiria:attendance-deleted'

const ACTION_LABELS: Record<string, string> = {
  'created-qr': 'Dibuat via QR',
  'created-manual': 'Dibuat manual',
  updated: 'Diperbarui',
  deleted: 'Dihapus',
  restored: 'Dipulihkan',
  flagged: 'Ditandai untuk dicek',
  unflagged: 'Ditandai aman',
  promoted: 'Dinaikkan dari daftar tunggu',
}

export function AttendanceActions({
  eventId,
  attendance,
  fields,
  auditEntries = [],
}: {
  eventId: string
  attendance: Attendance
  fields: FormField[]
  auditEntries?: AuditEntry[]
}) {
  const [opened, setOpened] = useState(false)
  const [state, formAction, pending] = useActionState(updateAttendanceAction, initialState)
  const [deleteState, deleteAction, deleting] = useActionState(deleteAttendanceAction, initialState)
  const [flagState, flagAction, flagPending] = useActionState(setAttendanceFlaggedAction, initialState)
  const [promoteState, promoteAction, promoting] = useActionState(promoteWaitlistAction, initialState)
  const toast = useToast()
  const errorRef = useRef<HTMLDivElement>(null)
  const editFormRef = useRef<HTMLFormElement>(null)
  const announcedRef = useRef('')

  useEffect(() => {
    if (opened && editFormRef.current) {
      syncConditionalFields(editFormRef.current, fields, 'e_')
    }
  }, [opened, fields, attendance.id])

  useEffect(() => {
    if (state.success && announcedRef.current !== `update:${state.success}`) {
      announcedRef.current = `update:${state.success}`
      toast(state.success)
    }
  }, [state.success, toast])

  useEffect(() => {
    if (flagState.success && announcedRef.current !== `flag:${flagState.success}`) {
      announcedRef.current = `flag:${flagState.success}`
      toast(flagState.success)
    }
  }, [flagState.success, toast])

  useEffect(() => {
    if (promoteState.success && announcedRef.current !== `promote:${promoteState.success}`) {
      announcedRef.current = `promote:${promoteState.success}`
      toast(promoteState.success)
    }
  }, [promoteState.success, toast])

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
    <details
      onToggle={(event) => {
        if ((event.target as HTMLDetailsElement).open) setOpened(true)
      }}
    >
      <summary className="btn btn-ghost btn-sm" style={{ listStyle: 'none' }}>
        Kelola
      </summary>
      {opened ? (
        <div className="mt-1">
          {state.error ? (
            <div className="alert alert-error" role="alert" tabIndex={-1} ref={errorRef}>
              {state.error}
            </div>
          ) : null}
          {attendance.status === 'waitlist' ? (
            <form action={promoteAction} className="mb-1">
              <input type="hidden" name="attendanceId" value={attendance.id} />
              <input type="hidden" name="eventId" value={eventId} />
              <div className="alert alert-warning mb-1">
                <p className="small mb-1">Peserta ini masih di daftar tunggu.</p>
                <button
                  className="btn btn-navy btn-sm"
                  type="submit"
                  disabled={promoting}
                  aria-busy={promoting}
                >
                  {promoting ? (
                    <>
                      <Spinner /> Memindahkan...
                    </>
                  ) : (
                    'Jadikan hadir'
                  )}
                </button>
                {promoteState.error ? <p className="small mb-0 mt-1">{promoteState.error}</p> : null}
              </div>
            </form>
          ) : null}
          <form
            ref={editFormRef}
            action={formAction}
            onChange={(event) => syncConditionalFields(event.currentTarget, fields, 'e_')}
          >
            <input type="hidden" name="attendanceId" value={attendance.id} />
            <input type="hidden" name="eventId" value={eventId} />
            {fields.map((field) => (
              <div key={field.key} data-conditional-field={field.key}>
                <FormFieldInput
                  field={field}
                  namePrefix="e_"
                  idSuffix={attendance.id}
                  defaultValue={attendance.data[field.key]}
                />
              </div>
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
          {attendance.flagged ? (
            <form action={flagAction} className="mt-1">
              <input type="hidden" name="attendanceId" value={attendance.id} />
              <input type="hidden" name="eventId" value={eventId} />
              <input type="hidden" name="flagged" value="0" />
              <button className="btn btn-ghost btn-sm" type="submit" disabled={flagPending} aria-busy={flagPending}>
                {flagPending ? (
                  <>
                    <Spinner /> Memproses...
                  </>
                ) : (
                  'Tandai aman'
                )}
              </button>
              {flagState.error ? (
                <div className="alert alert-error mt-1" role="alert">
                  {flagState.error}
                </div>
              ) : null}
            </form>
          ) : null}
          {auditEntries.length > 0 ? (
            <div className="mt-2">
              <p className="small muted mb-0">Riwayat perubahan</p>
              <ul className="plain-list small muted">
                {auditEntries.map((entry) => (
                  <li key={entry.id}>
                    {formatDateTime(entry.createdAt)} · {ACTION_LABELS[entry.action] ?? entry.action}
                    {entry.detail ? `: ${entry.detail}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {attendance.status !== 'waitlist' ? (
            <a
              className="btn btn-ghost btn-sm mt-1"
              href={`/events/${eventId}/proof/${attendance.id}`}
            >
              Unduh bukti PDF
            </a>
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
      ) : null}
    </details>
  )
}
