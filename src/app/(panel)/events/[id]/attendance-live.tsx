'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState } from 'react'
import { EmptyState } from '@/components/empty-state'
import { Spinner } from '@/components/spinner'
import { useToast } from '@/components/toast'
import { formatDateTime } from '@/lib/shared/format'
import {
  bulkAttendanceAction,
  restoreAttendanceAction,
  type ManualState,
  type RestoreState,
} from '@/lib/actions/events'
import type { Attendance, AuditEntry, FormField } from '@/lib/db/types'
import { answerForDisplay } from '@/lib/events/schema'
import { ATTENDANCE_DELETED_EVENT, AttendanceActions } from './attendance-actions'
import { ManualForm } from './manual-form'

const restoreInitialState: RestoreState = {}
const bulkInitialState: ManualState = {}

function BulkBar({
  eventId,
  ids,
  onDone,
}: {
  eventId: string
  ids: string[]
  onDone: () => void
}) {
  const [state, formAction, pending] = useActionState(bulkAttendanceAction, bulkInitialState)
  const toast = useToast()
  const submittedRef = useRef(false)

  useEffect(() => {
    if (submittedRef.current && !pending && state.success) {
      toast(state.success)
      onDone()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, state.success])

  return (
    <div className="alert alert-warning row" role="status">
      <span>
        <strong>{ids.length}</strong> baris dipilih.
      </span>
      {state.error ? (
        <span role="alert">{state.error}</span>
      ) : null}
      <form
        action={formAction}
        onSubmit={(event) => {
          submittedRef.current = true
          if (!window.confirm(`Hapus ${ids.length} baris terpilih? Tindakan ini tidak bisa diurungkan.`)) {
            event.preventDefault()
          }
        }}
      >
        <input type="hidden" name="eventId" value={eventId} />
        <input type="hidden" name="mode" value="delete" />
        {ids.map((id) => (
          <input key={id} type="hidden" name="attendanceId" value={id} />
        ))}
        <button className="btn btn-danger btn-sm" type="submit" disabled={pending} aria-busy={pending}>
          Hapus massal
        </button>
      </form>
      <form
        action={formAction}
        onSubmit={() => {
          submittedRef.current = true
        }}
      >
        <input type="hidden" name="eventId" value={eventId} />
        <input type="hidden" name="mode" value="unflag" />
        {ids.map((id) => (
          <input key={id} type="hidden" name="attendanceId" value={id} />
        ))}
        <button className="btn btn-ghost btn-sm" type="submit" disabled={pending} aria-busy={pending}>
          Tandai aman
        </button>
      </form>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onDone}>
        Batalkan pilihan
      </button>
    </div>
  )
}

function UndoBar({
  eventId,
  undo,
  onDone,
}: {
  eventId: string
  undo: Attendance
  onDone: () => void
}) {
  const [state, formAction, pending] = useActionState(restoreAttendanceAction, restoreInitialState)
  const submittedRef = useRef(false)

  useEffect(() => {
    if (submittedRef.current && !pending && !state.error) onDone()
  }, [pending, state.error, onDone])

  return (
    <form
      id="attendance-undo"
      action={formAction}
      className="alert alert-success"
      onSubmit={() => {
        submittedRef.current = true
      }}
    >
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="attendance" value={JSON.stringify(undo)} />
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      <span>
        Baris {undo.displayName} dihapus.{' '}
        <button
          id="attendance-undo-button"
          className="btn btn-ghost btn-sm"
          type="submit"
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? (
            <>
              <Spinner /> Mengembalikan...
            </>
          ) : (
            'Batalkan'
          )}
        </button>{' '}
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onDone}
          aria-label="Tutup pemberitahuan urungkan"
        >
          Tutup
        </button>
      </span>
    </form>
  )
}

interface Props {
  eventId: string
  fields: FormField[]
  identityField: string | null
  initialAttendances: Attendance[]
  total: number
  search: string
  method?: 'qr' | 'manual'
  flaggedOnly?: boolean
  sessionFilter?: string
  statusFilter?: 'present' | 'waitlist'
  sessions?: Array<{ id: string; name: string }>
  lateAfter?: string | null
  auditByAttendance?: Record<string, AuditEntry[]>
  cols: string[] | null
  limit: number
  moreHref: string | null
}

function isSameAttendance(temp: Attendance, row: Attendance): boolean {
  if (temp.identityValue && row.identityValue) return temp.identityValue === row.identityValue
  return temp.displayName === row.displayName
}

export function AttendanceLive({
  eventId,
  fields,
  identityField,
  initialAttendances,
  total,
  search,
  method,
  flaggedOnly = false,
  sessionFilter = '',
  statusFilter,
  sessions = [],
  lateAfter = null,
  auditByAttendance = {},
  cols,
  limit,
  moreHref,
}: Props) {
  const [rows, setRows] = useState<Attendance[]>(initialAttendances)
  const [undoRow, setUndoRow] = useState<Attendance | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const filterKey = [search, method, flaggedOnly, sessionFilter, statusFilter].join('|')
  const [lastFilterKey, setLastFilterKey] = useState(filterKey)
  if (filterKey !== lastFilterKey) {
    setLastFilterKey(filterKey)
    setSelected([])
  }
  const pendingRef = useRef<Set<string>>(new Set())
  const sessionNames = new Map(sessions.map((session) => [session.id, session.name]))
  const hasFilter = Boolean(search || method || flaggedOnly || sessionFilter || statusFilter)

  function toggleSelected(id: string, checked: boolean): void {
    setSelected((prev) => (checked ? [...new Set([...prev, id])] : prev.filter((item) => item !== id)))
  }

  function toggleAllVisible(checked: boolean): void {
    const visible = rows
      .filter((row) => !row.id.startsWith('optimistic-'))
      .map((row) => row.id)
    setSelected(checked ? visible : [])
  }

  useEffect(() => {
    setRows((prev) => {
      const temps = prev.filter((row) => row.id.startsWith('optimistic-'))
      const keptTemps = temps.filter((temp) => !initialAttendances.some((row) => isSameAttendance(temp, row)))
      const keptIds = new Set(keptTemps.map((temp) => temp.id))
      for (const id of [...pendingRef.current]) {
        if (!keptIds.has(id)) pendingRef.current.delete(id)
      }
      return [...keptTemps, ...initialAttendances]
    })
  }, [initialAttendances])

  useEffect(() => {
    function onDeleted(event: Event): void {
      const detail = (event as CustomEvent<{ eventId: string; undo: Attendance }>).detail
      if (detail && detail.eventId === eventId) setUndoRow(detail.undo)
    }
    window.addEventListener(ATTENDANCE_DELETED_EVENT, onDeleted)
    return () => window.removeEventListener(ATTENDANCE_DELETED_EVENT, onDeleted)
  }, [eventId])

  function addOptimistic(temp: Attendance): void {
    pendingRef.current.add(temp.id)
    setRows((prev) => [temp, ...prev.filter((row) => row.id !== temp.id)])
  }

  function settleOptimistic(tempId: string, ok: boolean): void {
    if (!ok) {
      pendingRef.current.delete(tempId)
      setRows((prev) => prev.filter((row) => row.id !== tempId))
    }
  }

  const optimisticCount = rows.filter((row) => row.id.startsWith('optimistic-')).length
  const displayTotal = total + optimisticCount

  return (
    <>
      <div className="card mb-2">
        <h2>Absen manual</h2>
        <p className="muted small">
          Untuk peserta yang tidak bisa scan atau HP-nya bermasalah. Tercatat sebagai input
          panitia.
        </p>
        <details>
          <summary className="btn btn-ghost btn-sm" style={{ listStyle: 'none' }}>
            Buka form manual
          </summary>
          <div className="mt-2">
            <ManualForm
              eventId={eventId}
              fields={fields}
              identityField={identityField}
              sessions={sessions}
              onOptimistic={addOptimistic}
              onSettled={settleOptimistic}
            />
          </div>
        </details>
      </div>

      {undoRow ? (
        <UndoBar eventId={eventId} undo={undoRow} onDone={() => setUndoRow(null)} />
      ) : null}

      <div className="card">
        <div className="row row-between mb-1">
          <h2 className="mb-0" id="daftar-hadir-heading" tabIndex={-1}>
            Daftar hadir
          </h2>
          <form method="get" className="row" style={{ gap: 8 }}>
            <input type="hidden" name="tab" value="daftar" />
            {cols !== null ? <input type="hidden" name="cols" value={cols.join(',')} /> : null}
            <input
              className="input"
              style={{ maxWidth: 220 }}
              name="q"
              defaultValue={search}
              placeholder="Cari nama atau NIM"
              aria-label="Cari peserta"
            />
            <select
              className="select"
              style={{ maxWidth: 160 }}
              name="method"
              defaultValue={method ?? ''}
              aria-label="Filter metode"
            >
              <option value="">Semua metode</option>
              <option value="qr">QR</option>
              <option value="manual">Manual</option>
            </select>
            <select
              className="select"
              style={{ maxWidth: 170 }}
              name="flagged"
              defaultValue={flaggedOnly ? '1' : ''}
              aria-label="Filter ditandai"
            >
              <option value="">Semua baris</option>
              <option value="1">Ditandai saja</option>
            </select>
            {sessions.length > 0 ? (
              <select
                className="select"
                style={{ maxWidth: 170 }}
                name="session"
                defaultValue={sessionFilter}
                aria-label="Filter sesi"
              >
                <option value="">Semua sesi</option>
                {sessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.name}
                  </option>
                ))}
              </select>
            ) : null}
            <select
              className="select"
              style={{ maxWidth: 150 }}
              name="status"
              defaultValue={statusFilter ?? ''}
              aria-label="Filter status"
            >
              <option value="">Hadir dan antre</option>
              <option value="present">Hadir saja</option>
              <option value="waitlist">Daftar tunggu</option>
            </select>
            <button className="btn btn-navy btn-sm" type="submit">
              Filter
            </button>
            {hasFilter ? (
              <Link className="btn btn-ghost btn-sm" href={`/events/${eventId}?tab=daftar`}>
                Reset
              </Link>
            ) : null}
          </form>
          <details className="mb-1">
            <summary className="small muted" style={{ cursor: 'pointer' }}>
              Pilih kolom export
            </summary>
            <form method="get" className="row mt-1">
              <input type="hidden" name="tab" value="daftar" />
              <input type="hidden" name="cols" value="" />
              {search ? <input type="hidden" name="q" value={search} /> : null}
              {method ? <input type="hidden" name="method" value={method} /> : null}
              {flaggedOnly ? <input type="hidden" name="flagged" value="1" /> : null}
              {sessionFilter ? <input type="hidden" name="session" value={sessionFilter} /> : null}
              {statusFilter ? <input type="hidden" name="status" value={statusFilter} /> : null}
              {fields
                .filter((field) => field.type !== 'section')
                .map((field) => (
                  <label key={field.key} className="checkbox-row">
                    <input
                      type="checkbox"
                      name="cols"
                      value={field.key}
                      defaultChecked={cols === null || cols.includes(field.key)}
                    />
                    {field.label}
                  </label>
                ))}
              <button className="btn btn-ghost btn-sm" type="submit">
                Terapkan
              </button>
            </form>
          </details>
        </div>
        {rows.length === 0 ? (
          <EmptyState
            variant={hasFilter ? 'search' : 'attendance'}
            title={hasFilter ? 'Tidak ada yang cocok' : 'Belum ada yang absen'}
            description={
              hasFilter
                ? 'Coba ubah kata kunci atau reset filter untuk melihat semua peserta.'
                : 'Bagikan QR event atau gunakan absen manual. Peserta yang hadir akan muncul di sini.'
            }
          >
            {hasFilter ? (
              <Link className="btn btn-ghost btn-sm" href={`/events/${eventId}?tab=daftar`}>
                Reset filter
              </Link>
            ) : null}
          </EmptyState>
        ) : (
          <>
            <p className="muted small">
              Menampilkan {rows.length} dari {displayTotal} baris.
            </p>
            {selected.length > 0 ? (
              <BulkBar eventId={eventId} ids={selected} onDone={() => setSelected([])} />
            ) : null}
            <div className="table-wrap">
              <table className="table">
                <caption>Daftar peserta yang tercatat pada event ini</caption>
                <thead>
                  <tr>
                    <th scope="col">
                      <input
                        type="checkbox"
                        aria-label="Pilih semua baris yang tampil"
                        checked={
                          rows.length > 0 &&
                          rows
                            .filter((row) => !row.id.startsWith('optimistic-'))
                            .every((row) => selected.includes(row.id))
                        }
                        onChange={(event) => toggleAllVisible(event.target.checked)}
                      />
                    </th>
                    <th scope="col">Waktu</th>
                    <th scope="col">Nama</th>
                    <th scope="col">Metode</th>
                    <th scope="col">Data</th>
                    <th scope="col">Status</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((attendance) => {
                    const isLate =
                      (attendance.status ?? 'present') === 'present' &&
                      lateAfter !== null &&
                      new Date(attendance.checkedInAt).getTime() > new Date(lateAfter).getTime()
                    return (
                    <tr key={attendance.id} aria-label={attendance.id.startsWith('optimistic-') ? 'Sedang disimpan' : undefined}>
                      <td>
                        {attendance.id.startsWith('optimistic-') ? null : (
                          <input
                            type="checkbox"
                            aria-label={`Pilih ${attendance.displayName}`}
                            checked={selected.includes(attendance.id)}
                            onChange={(event) => toggleSelected(attendance.id, event.target.checked)}
                          />
                        )}
                      </td>
                      <td className="nowrap">{formatDateTime(attendance.checkedInAt)}</td>
                      <td>
                        {attendance.displayName}
                        {attendance.id.startsWith('optimistic-') ? (
                          <span className="muted small"> (menyimpan...)</span>
                        ) : null}
                        {attendance.sessionId && sessionNames.has(attendance.sessionId) ? (
                          <div className="muted small">Sesi {sessionNames.get(attendance.sessionId)}</div>
                        ) : null}
                      </td>
                      <td>{attendance.method === 'manual' ? 'Manual' : 'QR'}</td>
                      <td className="small muted">
                        {fields
                          .map((field) => answerForDisplay(field, attendance.data[field.key]))
                          .filter(Boolean)
                          .join(' · ')}
                      </td>
                      <td>
                        {attendance.status === 'waitlist' ? (
                          <span className="pill pill-closed">Antre</span>
                        ) : attendance.flagged ? (
                          <span className="pill pill-flag">Cek</span>
                        ) : isLate ? (
                          <span className="pill pill-closed">Terlambat</span>
                        ) : (
                          <span className="muted small">-</span>
                        )}
                        {attendance.status !== 'waitlist' && attendance.flagged && isLate ? (
                          <span className="pill pill-closed"> Terlambat</span>
                        ) : null}
                      </td>
                      <td>
                        {attendance.id.startsWith('optimistic-') ? (
                          <span className="muted small">Menunggu konfirmasi server</span>
                        ) : (
                          <AttendanceActions
                            eventId={eventId}
                            attendance={attendance}
                            fields={fields}
                            auditEntries={auditByAttendance[attendance.id] ?? []}
                          />
                        )}
                      </td>
                    </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {moreHref && rows.length >= limit && limit < 500 ? (
              <Link className="btn btn-ghost btn-sm mt-1" href={moreHref}>
                Muat lebih banyak
              </Link>
            ) : null}
          </>
        )}
      </div>
    </>
  )
}
