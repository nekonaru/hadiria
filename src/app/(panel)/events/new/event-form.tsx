'use client'

import { useActionState, useState } from 'react'
import { createEventAction, type EventFormState } from '@/lib/actions/events'
import type { FieldType, FormField } from '@/lib/db/types'
import { slugifyKey } from '@/lib/events/schema'
import { FORM_TEMPLATES, findTemplate } from '@/lib/events/templates'

const TYPE_LABELS: Record<FieldType, string> = {
  text: 'Teks',
  number: 'Angka',
  email: 'Email',
  phone: 'No HP',
  select: 'Pilihan',
}

interface Props {
  today: string
  defaultOpen: string
  defaultClose: string
}

const initialState: EventFormState = {}

export function EventForm({ today, defaultOpen, defaultClose }: Props) {
  const [state, formAction, pending] = useActionState(createEventAction, initialState)
  const [fields, setFields] = useState<FormField[]>(() =>
    findTemplate('attendance').fields.map((field) => ({ ...field })),
  )
  const [identityField, setIdentityField] = useState<string | null>('nim')

  function applyTemplate(id: string): void {
    const template = findTemplate(id)
    setFields(template.fields.map((field) => ({ ...field })))
    setIdentityField(template.identityField)
  }

  function updateField(index: number, patch: Partial<FormField>): void {
    setFields((current) =>
      current.map((field, position) => (position === index ? { ...field, ...patch } : field)),
    )
  }

  function moveField(index: number, delta: number): void {
    setFields((current) => {
      const target = index + delta
      if (target < 0 || target >= current.length) return current
      const copy = [...current]
      ;[copy[index], copy[target]] = [copy[target], copy[index]]
      return copy
    })
  }

  function removeField(index: number): void {
    if (fields.length <= 1) return
    const removed = fields[index]
    if (identityField === removed.key) setIdentityField(null)
    setFields((current) => current.filter((_, position) => position !== index))
  }

  function addField(): void {
    const key = slugifyKey('Field baru', fields.map((field) => field.key))
    setFields((current) => [
      ...current,
      { key, label: 'Field baru', type: 'text', required: false },
    ])
  }

  return (
    <form action={formAction}>
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}

      <h2>Informasi event</h2>
      <div className="field">
        <label className="label" htmlFor="title">
          Nama event
        </label>
        <input className="input" id="title" name="title" required minLength={3} maxLength={120} />
      </div>
      <div className="form-grid">
        <div className="field">
          <label className="label" htmlFor="eventDate">
            Tanggal
          </label>
          <input
            className="input"
            id="eventDate"
            name="eventDate"
            type="date"
            defaultValue={today}
            required
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="location">
            Lokasi
          </label>
          <input
            className="input"
            id="location"
            name="location"
            maxLength={200}
            placeholder="Gedung, ruang, atau tautan"
          />
        </div>
      </div>
      <div className="form-grid">
        <div className="field">
          <label className="label" htmlFor="openAt">
            Absen dibuka
          </label>
          <input
            className="input"
            id="openAt"
            name="openAt"
            type="datetime-local"
            defaultValue={defaultOpen}
            required
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="closeAt">
            Absen ditutup
          </label>
          <input
            className="input"
            id="closeAt"
            name="closeAt"
            type="datetime-local"
            defaultValue={defaultClose}
            required
          />
        </div>
      </div>
      <div className="field">
        <label className="label" htmlFor="description">
          Deskripsi (opsional)
        </label>
        <textarea className="textarea" id="description" name="description" maxLength={500} />
      </div>
      <div className="field">
        <label className="label" htmlFor="qrMode">
          Mode QR
        </label>
        <select className="select" id="qrMode" name="qrMode" defaultValue="dynamic">
          <option value="dynamic">Dinamis (QR berganti tiap 30 detik, lebih aman)</option>
          <option value="static">Statis (satu QR sepanjang acara, lebih mudah)</option>
        </select>
        <span className="field-hint">
          Pakai dinamis untuk acara dengan sertifikat atau poin kehadiran. Statis cukup untuk acara
          santai.
        </span>
      </div>

      <hr className="divider" />

      <div className="row row-between">
        <h2 className="mb-0">Form absen</h2>
        <select
          className="select"
          style={{ width: 'auto' }}
          defaultValue="attendance"
          onChange={(event) => applyTemplate(event.target.value)}
          aria-label="Muat template"
        >
          {FORM_TEMPLATES.map((template) => (
            <option key={template.id} value={template.id}>
              Template: {template.label}
            </option>
          ))}
        </select>
      </div>
      <p className="muted small">
        Peserta akan mengisi field ini setelah scan QR. Urutan field sama dengan urutan di bawah.
      </p>

      {fields.map((field, index) => (
        <div key={field.key}>
          <div className="field-row">
            <input
              className="input"
              value={field.label}
              onChange={(event) => updateField(index, { label: event.target.value })}
              aria-label="Label field"
              maxLength={60}
            />
            <select
              className="select field-type"
              value={field.type}
              onChange={(event) => {
                const type = event.target.value as FieldType
                updateField(index, {
                  type,
                  options: type === 'select' ? field.options ?? ['Opsi 1', 'Opsi 2'] : undefined,
                })
              }}
              aria-label="Tipe field"
            >
              {Object.entries(TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <label className="checkbox-row nowrap">
              <input
                type="checkbox"
                checked={field.required}
                onChange={(event) => updateField(index, { required: event.target.checked })}
              />
              Wajib
            </label>
            <div className="row" style={{ gap: 4 }}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => moveField(index, -1)}
                disabled={index === 0}
                aria-label={`Naikkan ${field.label}`}
              >
                ↑
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => moveField(index, 1)}
                disabled={index === fields.length - 1}
                aria-label={`Turunkan ${field.label}`}
              >
                ↓
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => removeField(index)}
                disabled={fields.length <= 1}
                aria-label={`Hapus ${field.label}`}
              >
                ×
              </button>
            </div>
          </div>
          {field.type === 'select' ? (
            <input
              className="input mb-1"
              value={(field.options ?? []).join(', ')}
              onChange={(event) =>
                updateField(index, {
                  options: event.target.value
                    .split(',')
                    .map((option) => option.trim())
                    .filter(Boolean),
                })
              }
              placeholder="Opsi pilihan, dipisah koma"
              aria-label={`Opsi untuk ${field.label}`}
            />
          ) : null}
        </div>
      ))}

      <button type="button" className="btn btn-ghost btn-sm mb-2" onClick={addField}>
        + Tambah field
      </button>

      <div className="field">
        <label className="label" htmlFor="identityField">
          Field identitas (dicek unik)
        </label>
        <select
          className="select"
          id="identityField"
          name="identityField"
          value={identityField ?? ''}
          onChange={(event) => setIdentityField(event.target.value || null)}
        >
          <option value="">Tanpa cek unik (tamu boleh datang berkali-kali)</option>
          {fields.map((field) => (
            <option key={field.key} value={field.key}>
              {field.label}
            </option>
          ))}
        </select>
        <span className="field-hint">
          Satu nilai hanya boleh absen sekali per event, misalnya NIM atau email.
        </span>
      </div>

      <input type="hidden" name="formSchema" value={JSON.stringify(fields)} />

      <button className="btn btn-primary btn-lg" type="submit" disabled={pending}>
        {pending ? 'Menyimpan...' : 'Buat event'}
      </button>
    </form>
  )
}
