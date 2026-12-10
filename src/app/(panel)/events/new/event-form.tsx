'use client'

import { useActionState, useState } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import { createEventAction, updateEventAction, type EventFormState } from '@/lib/actions/events'
import type { FieldType, FormField } from '@/lib/db/types'
import {
  CHOICE_TYPES,
  SINGLE_VALUE_TYPES,
  editorErrors,
  slugifyKey,
} from '@/lib/events/schema'
import { FORM_TEMPLATES, findTemplate } from '@/lib/events/templates'

const TYPE_LABELS: Record<FieldType, string> = {
  text: 'Teks singkat',
  textarea: 'Teks panjang',
  number: 'Angka',
  email: 'Email',
  phone: 'No HP',
  select: 'Dropdown',
  radio: 'Pilihan ganda',
  checkbox: 'Kotak centang',
  date: 'Tanggal',
}

interface EventInitial {
  title: string
  description: string
  location: string
  eventDate: string
  openAt: string
  closeAt: string
  qrMode: 'static' | 'dynamic'
  identityField: string | null
  formSchema: FormField[]
}

interface Props {
  today: string
  defaultOpen: string
  defaultClose: string
  mode?: 'create' | 'edit'
  eventId?: string
  initial?: EventInitial
}

const initialState: EventFormState = {}

export function EventForm({
  today,
  defaultOpen,
  defaultClose,
  mode = 'create',
  eventId,
  initial,
}: Props) {
  const action =
    mode === 'edit' && eventId ? updateEventAction.bind(null, eventId) : createEventAction
  const [state, formAction, pending] = useActionState(action, initialState)
  const [templateId, setTemplateId] = useState('attendance')
  const [fields, setFields] = useState<FormField[]>(() =>
    (initial?.formSchema ?? findTemplate('attendance').fields).map((field) => ({ ...field })),
  )
  const [identityField, setIdentityField] = useState<string | null>(
    initial ? initial.identityField : 'nim',
  )
  const [showPreview, setShowPreview] = useState(false)

  const errors = editorErrors(fields)
  const identityCandidates = fields.filter((field) => SINGLE_VALUE_TYPES.includes(field.type))

  function applyTemplate(id: string): void {
    const template = findTemplate(id)
    setTemplateId(id)
    setFields(template.fields.map((field) => ({ ...field, options: field.options ? [...field.options] : undefined })))
    setIdentityField(template.identityField)
  }

  function updateField(index: number, patch: Partial<FormField>): void {
    setFields((current) =>
      current.map((field, position) => (position === index ? { ...field, ...patch } : field)),
    )
  }

  function changeType(index: number, type: FieldType): void {
    const field = fields[index]
    if (type === 'checkbox' && identityField === field.key) setIdentityField(null)
    updateField(index, {
      type,
      options: CHOICE_TYPES.includes(type) ? field.options ?? ['Opsi 1', 'Opsi 2'] : undefined,
    })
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

  function duplicateField(index: number): void {
    const source = fields[index]
    const key = slugifyKey(source.label, fields.map((field) => field.key))
    const copy: FormField = {
      ...source,
      key,
      label: `${source.label} (copy)`,
      options: source.options ? [...source.options] : undefined,
    }
    setFields((current) => [...current.slice(0, index + 1), copy, ...current.slice(index + 1)])
  }

  function addField(): void {
    const key = slugifyKey('Field baru', fields.map((field) => field.key))
    setFields((current) => [...current, { key, label: 'Field baru', type: 'text', required: false }])
  }

  function updateOption(fieldIndex: number, optionIndex: number, value: string): void {
    setFields((current) =>
      current.map((field, position) => {
        if (position !== fieldIndex) return field
        const options = [...(field.options ?? [])]
        options[optionIndex] = value
        return { ...field, options }
      }),
    )
  }

  function addOption(fieldIndex: number): void {
    setFields((current) =>
      current.map((field, position) =>
        position === fieldIndex
          ? { ...field, options: [...(field.options ?? []), `Opsi ${(field.options?.length ?? 0) + 1}`] }
          : field,
      ),
    )
  }

  function removeOption(fieldIndex: number, optionIndex: number): void {
    setFields((current) =>
      current.map((field, position) =>
        position === fieldIndex
          ? { ...field, options: (field.options ?? []).filter((_, i) => i !== optionIndex) }
          : field,
      ),
    )
  }

  return (
    <>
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
          <input
            className="input"
            id="title"
            name="title"
            required
            minLength={3}
            maxLength={120}
            defaultValue={initial?.title}
          />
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
              defaultValue={initial?.eventDate ?? today}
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
              defaultValue={initial?.location}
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
              defaultValue={initial?.openAt ?? defaultOpen}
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
              defaultValue={initial?.closeAt ?? defaultClose}
              required
            />
          </div>
        </div>
        <div className="field">
          <label className="label" htmlFor="description">
            Deskripsi (opsional)
          </label>
          <textarea
            className="textarea"
            id="description"
            name="description"
            maxLength={500}
            defaultValue={initial?.description}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="qrMode">
            Mode QR
          </label>
          <select className="select" id="qrMode" name="qrMode" defaultValue={initial?.qrMode ?? 'dynamic'}>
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
            value={templateId}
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
          {findTemplate(templateId).description} Mengganti template akan menimpa susunan field saat
          ini.
        </p>

        {fields.map((field, index) => (
          <div className="field-block" key={field.key}>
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
                onChange={(event) => changeType(index, event.target.value as FieldType)}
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
                  onClick={() => duplicateField(index)}
                  aria-label={`Duplikat ${field.label}`}
                >
                  ⧉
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
            <input
              className="input mb-1"
              value={field.help ?? ''}
              onChange={(event) => updateField(index, { help: event.target.value || undefined })}
              placeholder="Teks bantuan di bawah field (opsional)"
              aria-label={`Teks bantuan ${field.label}`}
              maxLength={120}
            />
            {CHOICE_TYPES.includes(field.type) ? (
              <div className="options-editor">
                {(field.options ?? []).map((option, optionIndex) => (
                  <div className="option-row" key={`${field.key}-${optionIndex}`}>
                    <input
                      className="input"
                      value={option}
                      onChange={(event) => updateOption(index, optionIndex, event.target.value)}
                      aria-label={`Opsi ${optionIndex + 1} untuk ${field.label}`}
                      maxLength={60}
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => removeOption(index, optionIndex)}
                      aria-label={`Hapus opsi ${optionIndex + 1}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => addOption(index)}
                >
                  + Tambah opsi
                </button>
              </div>
            ) : null}
          </div>
        ))}

        <div className="row mb-2">
          <button type="button" className="btn btn-ghost btn-sm" onClick={addField}>
            + Tambah field
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowPreview((current) => !current)}
          >
            {showPreview ? 'Sembunyikan preview' : 'Lihat preview form'}
          </button>
        </div>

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
            {identityCandidates.map((field) => (
              <option key={field.key} value={field.key}>
                {field.label}
              </option>
            ))}
          </select>
          <span className="field-hint">
            Satu nilai hanya boleh absen sekali per event, misalnya NIM atau email. Hanya field
            bernilai tunggal yang bisa dipilih.
          </span>
        </div>

        <input type="hidden" name="formSchema" value={JSON.stringify(fields)} />

        {errors.length > 0 ? (
          <div className="alert alert-warning" role="alert">
            <ul className="plain-list">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <button
          className="btn btn-primary btn-lg"
          type="submit"
          disabled={pending || errors.length > 0}
        >
          {pending ? 'Menyimpan...' : mode === 'edit' ? 'Simpan perubahan' : 'Buat event'}
        </button>
      </form>

      {showPreview ? (
        <div className="card mt-3 preview-card">
          <h3>Preview form peserta</h3>
          <p className="muted small">Tampilan perkiraan di HP peserta.</p>
          {fields.map((field) => (
            <FormFieldInput key={field.key} field={field} namePrefix="preview_" />
          ))}
          <button className="btn btn-primary btn-block" type="button" disabled>
            Absen Sekarang
          </button>
        </div>
      ) : null}
    </>
  )
}
