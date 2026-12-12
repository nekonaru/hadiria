'use client'

import { useActionState } from 'react'
import { Spinner } from '@/components/spinner'
import { useToast } from '@/components/toast'
import {
  addEventMemberAction,
  createSessionAction,
  updateEventSettingsAction,
  type SimpleFormState,
} from '@/lib/actions/events'
import { useEffect, useRef } from 'react'

const initialState: SimpleFormState = {}

function useSuccessToast(state: SimpleFormState, submittedRef: React.RefObject<boolean>): void {
  const toast = useToast()
  useEffect(() => {
    if (submittedRef.current && state.success) {
      toast(state.success)
      submittedRef.current = false
    }
  }, [state.success, toast, submittedRef])
}

export function SessionCreateForm({ eventId }: { eventId: string }) {
  const [state, formAction, pending] = useActionState(createSessionAction, initialState)
  const submittedRef = useRef(false)
  useSuccessToast(state, submittedRef)
  return (
    <form
      key={state.success ?? 'session-create'}
      action={formAction}
      onSubmit={() => {
        submittedRef.current = true
      }}
    >
      <input type="hidden" name="eventId" value={eventId} />
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      <div className="form-grid">
        <div className="field">
          <label className="label" htmlFor="session-name">
            Nama sesi
          </label>
          <input className="input" id="session-name" name="name" required maxLength={80} placeholder="Hari 1, Sesi pagi" />
        </div>
        <div className="field">
          <label className="label" htmlFor="session-open">
            Dibuka
          </label>
          <input className="input" id="session-open" name="openAt" type="datetime-local" required />
        </div>
        <div className="field">
          <label className="label" htmlFor="session-close">
            Ditutup
          </label>
          <input className="input" id="session-close" name="closeAt" type="datetime-local" required />
        </div>
      </div>
      <button className="btn btn-navy btn-sm" type="submit" disabled={pending} aria-busy={pending}>
        {pending ? (
          <>
            <Spinner /> Menyimpan...
          </>
        ) : (
          'Tambah sesi'
        )}
      </button>
    </form>
  )
}

export function EventSettingsForm({
  eventId,
  capacity,
  waitlistEnabled,
  lateAfterLocal,
  identityScope,
}: {
  eventId: string
  capacity: number | null | undefined
  waitlistEnabled: boolean
  lateAfterLocal: string
  identityScope: 'event' | 'session'
}) {
  const [state, formAction, pending] = useActionState(updateEventSettingsAction, initialState)
  const submittedRef = useRef(false)
  useSuccessToast(state, submittedRef)
  return (
    <form
      action={formAction}
      onSubmit={() => {
        submittedRef.current = true
      }}
    >
      <input type="hidden" name="eventId" value={eventId} />
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      <div className="form-grid">
        <div className="field">
          <label className="label" htmlFor="settings-capacity">
            Kapasitas hadir (kosongkan untuk tanpa batas)
          </label>
          <input
            className="input"
            id="settings-capacity"
            name="capacity"
            type="number"
            min={1}
            max={100000}
            defaultValue={capacity ?? ''}
            placeholder="Tanpa batas"
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="settings-late">
            Terlambat setelah (opsional)
          </label>
          <input
            className="input"
            id="settings-late"
            name="lateAfter"
            type="datetime-local"
            defaultValue={lateAfterLocal}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="settings-identity-scope">
            Cek unik identitas
          </label>
          <select
            className="select"
            id="settings-identity-scope"
            name="identityScope"
            defaultValue={identityScope}
          >
            <option value="event">Sekali per event</option>
            <option value="session">Sekali per sesi (acara multi-hari)</option>
          </select>
          <span className="field-hint">
            Per sesi memungkinkan peserta yang sama absen lagi di sesi berikutnya.
          </span>
        </div>
      </div>
      <label className="checkbox-row mb-1">
        <input type="checkbox" name="waitlistEnabled" value="1" defaultChecked={waitlistEnabled} />
        Izinkan daftar tunggu saat kuota penuh
      </label>
      <div>
        <button className="btn btn-navy btn-sm" type="submit" disabled={pending} aria-busy={pending}>
          {pending ? (
            <>
              <Spinner /> Menyimpan...
            </>
          ) : (
            'Simpan pengaturan'
          )}
        </button>
      </div>
    </form>
  )
}

export function MemberAddForm({ eventId }: { eventId: string }) {
  const [state, formAction, pending] = useActionState(addEventMemberAction, initialState)
  const submittedRef = useRef(false)
  useSuccessToast(state, submittedRef)
  return (
    <form
      action={formAction}
      className="row"
      onSubmit={() => {
        submittedRef.current = true
      }}
    >
      <input type="hidden" name="eventId" value={eventId} />
      <input
        className="input"
        style={{ maxWidth: 240 }}
        name="username"
        required
        placeholder="Username panitia"
        aria-label="Username panitia"
        autoCapitalize="none"
        spellCheck={false}
      />
      <button className="btn btn-navy btn-sm" type="submit" disabled={pending} aria-busy={pending}>
        {pending ? 'Menambah...' : 'Tambah anggota'}
      </button>
      {state.error ? (
        <span className="small" role="alert" style={{ color: 'var(--danger-text)' }}>
          {state.error}
        </span>
      ) : null}
    </form>
  )
}
