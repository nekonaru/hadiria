'use client'

import { useActionState, useEffect, useRef } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import { Spinner } from '@/components/spinner'
import { useToast } from '@/components/toast'
import { manualAttendanceAction, type ManualState } from '@/lib/actions/events'
import type { Attendance, FormField } from '@/lib/db/types'
import { joinMultiValue } from '@/lib/events/schema'
import { syncConditionalFields } from '@/lib/events/visibility'

const initialState: ManualState = {}

interface Props {
  eventId: string
  fields: FormField[]
  identityField?: string | null
  sessions?: Array<{ id: string; name: string }>
  onOptimistic?: (temp: Attendance) => void
  onSettled?: (tempId: string, ok: boolean) => void
}

type FieldElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

function buildTempAttendance(
  eventId: string,
  fields: FormField[],
  identityField: string | null | undefined,
  form: HTMLFormElement,
  tempId: string,
): Attendance {
  const data: Record<string, string> = {}
  for (const field of fields) {
    if (field.type === 'section') continue
    const name = `f_${field.key}`
    const elements = form.querySelectorAll<FieldElement>(`[name="${name}"]`)
    if (field.type === 'checkbox') {
      data[field.key] = joinMultiValue(
        [...elements]
          .filter((element): element is HTMLInputElement => element instanceof HTMLInputElement)
          .filter((element) => element.checked)
          .map((element) => element.value),
      )
    } else if (field.type === 'radio') {
      const checked = [...elements].find(
        (element): element is HTMLInputElement =>
          element instanceof HTMLInputElement && element.checked,
      )
      data[field.key] = checked?.value ?? ''
    } else {
      const first = elements[0]
      data[field.key] = first ? first.value : ''
    }
    const other = form.querySelector<FieldElement>(`[name="${name}__other"]`)
    if (other && other.value.trim()) {
      data[field.key] = data[field.key] ? `${data[field.key]}, ${other.value.trim()}` : other.value.trim()
    }
  }
  const nameField = fields.find((field) => field.key === 'nama' && data[field.key]?.trim())
  const fallback = fields.find((field) => data[field.key]?.trim() && field.type !== 'section')
  const displayName = nameField?.key ? data[nameField.key] : fallback ? data[fallback.key] : 'Peserta manual'
  const sessionSelect = form.querySelector<HTMLSelectElement>('[name="sessionId"]')
  return {
    id: tempId,
    eventId,
    data,
    displayName,
    identityValue: identityField ? data[identityField] || null : null,
    checkedInAt: new Date().toISOString(),
    method: 'manual',
    inputBy: null,
    deviceId: null,
    flagged: false,
    sessionId: sessionSelect?.value || null,
  }
}

export function ManualForm({ eventId, fields, identityField, sessions, onOptimistic, onSettled }: Props) {
  const [state, formAction, pending] = useActionState(manualAttendanceAction, initialState)
  const toast = useToast()
  const formRef = useRef<HTMLFormElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const tempIdRef = useRef<string | null>(null)
  const settledForRef = useRef('')

  useEffect(() => {
    if (!state.success || settledForRef.current === state.success) return
    settledForRef.current = state.success
    toast(state.success)
    if (tempIdRef.current) onSettled?.(tempIdRef.current, true)
    tempIdRef.current = null
    const heading = document.getElementById('daftar-hadir-heading')
    if (heading) {
      heading.focus({ preventScroll: false })
    } else {
      formRef.current?.querySelector<HTMLElement>('input, select, textarea')?.focus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success])

  useEffect(() => {
    if (!state.error) return
    errorRef.current?.focus()
    if (tempIdRef.current) onSettled?.(tempIdRef.current, false)
    tempIdRef.current = null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.error])

  useEffect(() => {
    if (formRef.current) syncConditionalFields(formRef.current, fields, 'f_')
  }, [fields, state.success])

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    const uuidInput = event.currentTarget.querySelector<HTMLInputElement>('[name="client_uuid"]')
    if (uuidInput && !uuidInput.value) {
      try {
        uuidInput.value = crypto.randomUUID()
      } catch {
        uuidInput.value = `manual-${Date.now()}`
      }
    }
    if (!onOptimistic || !formRef.current) return
    const tempId = `optimistic-${Date.now()}`
    tempIdRef.current = tempId
    onOptimistic(buildTempAttendance(eventId, fields, identityField, event.currentTarget, tempId))
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      key={state.success ?? 'manual-form'}
      onSubmit={handleSubmit}
      onChange={(event) => syncConditionalFields(event.currentTarget, fields, 'f_')}
    >
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="client_uuid" defaultValue="" />
      {sessions && sessions.length > 0 ? (
        <div className="field">
          <label className="label" htmlFor="manual-session">
            Sesi
          </label>
          <select className="select" id="manual-session" name="sessionId" defaultValue="">
            <option value="">Tanpa sesi</option>
            {sessions.map((session) => (
              <option key={session.id} value={session.id}>
                {session.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {state.error ? (
        <div className="alert alert-error" role="alert" tabIndex={-1} ref={errorRef}>
          {state.error}
        </div>
      ) : null}
      <div className="form-grid">
        {fields.map((field) => (
          <div key={field.key} data-conditional-field={field.key}>
            <FormFieldInput field={field} namePrefix="f_" />
          </div>
        ))}
      </div>
      <button className="btn btn-navy btn-sm" type="submit" disabled={pending} aria-busy={pending}>
        {pending ? (
          <>
            <Spinner /> Menyimpan...
          </>
        ) : (
          'Tandai hadir manual'
        )}
      </button>
    </form>
  )
}
