'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState } from 'react'
import { EmptyState } from '@/components/empty-state'
import { Spinner } from '@/components/spinner'
import { formatDateTime } from '@/lib/shared/format'
import { restoreAttendanceAction, type RestoreState } from '@/lib/actions/events'
import type { Attendance, FormField } from '@/lib/db/types'
import { ATTENDANCE_DELETED_EVENT, AttendanceActions } from './attendance-actions'
import { ManualForm } from './manual-form'

const restoreInitialState: RestoreState = {}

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
  cols,
  limit,
  moreHref,
}: Props) {
  const [rows, setRows] = useState<Attendance[]>(initialAttendances)
  const [undoRow, setUndoRow] = useState<Attendance | null>(null)
  const pendingRef = useRef<Set<string>>(new Set())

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
            <button className="btn btn-navy btn-sm" type="submit">
              Filter
            </button>
            {search || method ? (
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
            variant={search || method ? 'search' : 'attendance'}
            title={search || method ? 'Tidak ada yang cocok' : 'Belum ada yang absen'}
            description={
              search || method
                ? 'Coba ubah kata kunci atau reset filter untuk melihat semua peserta.'
                : 'Bagikan QR event atau gunakan absen manual. Peserta yang hadir akan muncul di sini.'
            }
          >
            {search || method ? (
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
            <div className="table-wrap">
              <table className="table">
                <caption>Daftar peserta yang tercatat hadir pada event ini</caption>
                <thead>
                  <tr>
                    <th scope="col">Waktu</th>
                    <th scope="col">Nama</th>
                    <th scope="col">Metode</th>
                    <th scope="col">Data</th>
                    <th scope="col">Status</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((attendance) => (
                    <tr key={attendance.id} aria-label={attendance.id.startsWith('optimistic-') ? 'Sedang disimpan' : undefined}>
                      <td className="nowrap">{formatDateTime(attendance.checkedInAt)}</td>
                      <td>
                        {attendance.displayName}
                        {attendance.id.startsWith('optimistic-') ? (
                          <span className="muted small"> (menyimpan...)</span>
                        ) : null}
                      </td>
                      <td>{attendance.method === 'manual' ? 'Manual' : 'QR'}</td>
                      <td className="small muted">
                        {fields
                          .map((field) => attendance.data[field.key])
                          .filter(Boolean)
                          .join(' · ')}
                      </td>
                      <td>
                        {attendance.flagged ? (
                          <span className="pill pill-flag">Cek</span>
                        ) : (
                          <span className="muted small">-</span>
                        )}
                      </td>
                      <td>
                        {attendance.id.startsWith('optimistic-') ? (
                          <span className="muted small">Menunggu konfirmasi server</span>
                        ) : (
                          <AttendanceActions eventId={eventId} attendance={attendance} fields={fields} />
                        )}
                      </td>
                    </tr>
                  ))}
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
