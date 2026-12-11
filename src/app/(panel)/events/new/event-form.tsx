'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { FormFieldInput } from '@/components/form-field-input'
import { Spinner } from '@/components/spinner'
import {
  createEventAction,
  createTemplateAction,
  deleteTemplateAction,
  updateEventAction,
  type EventFormState,
  type SimpleFormState,
} from '@/lib/actions/events'
import type { FieldType, FormField } from '@/lib/db/types'
import {
  CHOICE_TYPES,
  SINGLE_VALUE_TYPES,
  editorErrors,
  formFieldSchema,
  slugifyKey,
} from '@/lib/events/schema'
import { FORM_TEMPLATES, findTemplate } from '@/lib/events/templates'
import { syncConditionalFields } from '@/lib/events/visibility'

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
  time: 'Jam',
  url: 'Tautan URL',
  section: 'Judul bagian',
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
  templates?: Array<{ id: string; name: string; formSchema: FormField[]; identityField: string | null }>
}

const saveTemplateInitialState: SimpleFormState = {}

function SaveTemplateForm({ schemaJson, identityField }: { schemaJson: string; identityField: string }) {
  const [state, formAction, pending] = useActionState(createTemplateAction, saveTemplateInitialState)
  return (
    <form action={formAction}>
      <input type="hidden" name="formSchema" value={schemaJson} />
      <input type="hidden" name="identityField" value={identityField} />
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state.success ? (
        <div className="alert alert-success" role="status">
          {state.success}
        </div>
      ) : null}
      <div className="row">
        <input
          className="input"
          style={{ maxWidth: 260 }}
          name="name"
          required
          maxLength={80}
          placeholder="Nama template saya"
          aria-label="Nama template"
        />
        <button className="btn btn-ghost btn-sm" type="submit" disabled={pending} aria-busy={pending}>
          {pending ? 'Menyimpan...' : 'Simpan sebagai template'}
        </button>
      </div>
    </form>
  )
}

const initialState: EventFormState = {}

interface EventDraft {
  fields: FormField[]
  identityField: string | null
  values: Record<string, string>
  savedAt: string
}

const BASIC_FIELDS = ['title', 'eventDate', 'location', 'openAt', 'closeAt', 'description', 'qrMode']

export function EventForm({
  today,
  defaultOpen,
  defaultClose,
  mode = 'create',
  eventId,
  initial,
  templates = [],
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
  const [previewMessage, setPreviewMessage] = useState('')
  const [jsonText, setJsonText] = useState('')
  const [jsonMessage, setJsonMessage] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dirty, setDirty] = useState(false)
  const [availableDraft, setAvailableDraft] = useState<EventDraft | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const previewFormRef = useRef<HTMLFormElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const submittedRef = useRef(false)
  const draftKey = `hadiria:draft:event:${mode === 'edit' && eventId ? eventId : 'new'}`

  useEffect(() => {
    let stored: string | null = null
    try {
      stored = localStorage.getItem(draftKey)
    } catch {
      stored = null
    }
    if (!stored) return
    let frame = 0
    try {
      const parsed = JSON.parse(stored) as EventDraft
      if (
        Array.isArray(parsed.fields) &&
        parsed.fields.length > 0 &&
        parsed.values &&
        typeof parsed.values === 'object'
      ) {
        frame = requestAnimationFrame(() => setAvailableDraft(parsed))
      }
    } catch {
      // Ignore broken draft data.
    }
    return () => cancelAnimationFrame(frame)
  }, [draftKey])

  useEffect(() => {
    if (state.error) errorRef.current?.focus()
  }, [state.error])

  useEffect(() => {
    if (!dirty || pending) return
    const timer = window.setTimeout(() => {
      const form = formRef.current
      if (!form) return
      const values: Record<string, string> = {}
      for (const name of BASIC_FIELDS) {
        const element = form.elements.namedItem(name)
        if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
          values[name] = element.value
        }
      }
      const draft: EventDraft = { fields, identityField, values, savedAt: new Date().toISOString() }
      try {
        localStorage.setItem(draftKey, JSON.stringify(draft))
      } catch {
        // Storage can be full or disabled.
      }
    }, 600)
    return () => window.clearTimeout(timer)
  }, [dirty, pending, fields, identityField, draftKey])

  useEffect(() => {
    if (!dirty || pending) return
    function warn(event: BeforeUnloadEvent): void {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, pending])

  useEffect(() => {
    // The draft is cleared at submit time. If the server rejects the
    // submit, mark dirty again so autosave and warnings come back.
    if (!state.error || !submittedRef.current) return
    submittedRef.current = false
    setDirty(true)
  }, [state.error])

  useEffect(() => {
    if (!dirty || pending) return
    function guardNavigation(event: MouseEvent): void {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = (event.target as HTMLElement).closest('a[href]')
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#')) return
      const url = new URL(href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (!window.confirm('Perubahan belum disimpan. Tinggalkan halaman?')) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    document.addEventListener('click', guardNavigation, true)
    return () => document.removeEventListener('click', guardNavigation, true)
  }, [dirty, pending])

  useEffect(() => {
    if (showPreview && previewFormRef.current) {
      syncConditionalFields(previewFormRef.current, fields, 'preview_')
    }
  }, [showPreview, fields])

  function applyDraft(): void {
    if (!availableDraft) return
    setFields(availableDraft.fields.map((field) => ({ ...field })))
    setIdentityField(availableDraft.identityField)
    setDirty(true)
    setAvailableDraft(null)
    const form = formRef.current
    if (form) {
      for (const [name, value] of Object.entries(availableDraft.values ?? {})) {
        const element = form.elements.namedItem(name)
        if (
          (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) &&
          element.value !== value
        ) {
          element.value = value
        }
      }
    }
  }

  function discardDraft(): void {
    setAvailableDraft(null)
    try {
      localStorage.removeItem(draftKey)
    } catch {
      // Ignore storage errors.
    }
  }

  const errors = editorErrors(fields)
  const identityCandidates = fields.filter((field) => SINGLE_VALUE_TYPES.includes(field.type))

  function applyTemplate(id: string): void {
    const template = findTemplate(id)
    setTemplateId(id)
    setDirty(true)
    setFields(
      template.fields.map((field) => ({
        ...field,
        options: field.options ? [...field.options] : undefined,
      })),
    )
    setIdentityField(template.identityField)
  }

  function applyMyTemplate(id: string): void {
    const template = templates.find((entry) => entry.id === id)
    if (!template) return
    setDirty(true)
    setFields(
      template.formSchema.map((field) => ({
        ...field,
        options: field.options ? [...field.options] : undefined,
      })),
    )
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
    if (type === 'section' && identityField === field.key) setIdentityField(null)
    updateField(index, {
      type,
      options: CHOICE_TYPES.includes(type) ? field.options ?? ['Opsi 1', 'Opsi 2'] : undefined,
      pattern: type === 'section' || CHOICE_TYPES.includes(type) ? undefined : field.pattern,
    })
  }

  function moveField(index: number, delta: number): void {
    setDirty(true)
    setFields((current) => {
      const target = index + delta
      if (target < 0 || target >= current.length) return current
      const copy = [...current]
      ;[copy[index], copy[target]] = [copy[target], copy[index]]
      return copy
    })
  }

  function reorder(from: number, to: number): void {
    if (from === to) return
    setDirty(true)
    setFields((current) => {
      const copy = [...current]
      const [moved] = copy.splice(from, 1)
      copy.splice(to, 0, moved)
      return copy
    })
  }

  function removeField(index: number): void {
    if (fields.length <= 1) return
    setDirty(true)
    const removed = fields[index]
    if (identityField === removed.key) setIdentityField(null)
    setFields((current) =>
      current
        .filter((_, position) => position !== index)
        .map((field) =>
          field.showIf?.key === removed.key ? { ...field, showIf: undefined } : field,
        ),
    )
  }

  function duplicateField(index: number): void {
    setDirty(true)
    const source = fields[index]
    const key = slugifyKey(source.label, fields.map((field) => field.key))
    const copy: FormField = {
      ...source,
      key,
      label: `${source.label} (copy)`.slice(0, 60),
      options: source.options ? [...source.options] : undefined,
    }
    setFields((current) => [...current.slice(0, index + 1), copy, ...current.slice(index + 1)])
  }

  function addField(): void {
    setDirty(true)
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
          ? {
              ...field,
              options: [...(field.options ?? []), `Opsi ${(field.options?.length ?? 0) + 1}`],
            }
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

  function exportJson(): void {
    const text = JSON.stringify(fields, null, 2)
    setJsonText(text)
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(
        () => setJsonMessage('Form JSON disalin ke clipboard.'),
        () => setJsonMessage('Clipboard diblokir. Salin manual dari kotak.'),
      )
    } else {
      setJsonMessage('Salin manual dari kotak.')
    }
  }

  function importJson(): void {
    try {
      const parsed: unknown = JSON.parse(jsonText)
      if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('empty')
      const validated = parsed.map((field) => formFieldSchema.parse(field)) as FormField[]
      const keys = new Set(validated.map((field) => field.key))
      if (keys.size !== validated.length) throw new Error('duplicate')
      setFields(validated)
      setDirty(true)
      if (identityField && !keys.has(identityField)) setIdentityField(null)
      setJsonMessage('Form dimuat dari JSON.')
    } catch {
      setJsonMessage('JSON tidak valid. Pastikan berupa array field dengan key unik.')
    }
  }

  return (
    <>
      {availableDraft ? (
        <div className="alert alert-warning draft-banner" role="status">
          <span>
            Ada draf tersimpan dari{' '}
            {new Date(availableDraft.savedAt).toLocaleString('id-ID')}. Pulihkan untuk
            melanjutkan pengisian.
          </span>
          <span className="row">
            <button type="button" className="btn btn-navy btn-sm" onClick={applyDraft}>
              Pulihkan draf
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={discardDraft}>
              Buang draf
            </button>
          </span>
        </div>
      ) : null}
      <form
        ref={formRef}
        action={formAction}
        onChange={() => setDirty(true)}
        onSubmit={() => {
          submittedRef.current = true
          setDirty(false)
          try {
            localStorage.removeItem(draftKey)
          } catch {
            // Ignore storage errors.
          }
        }}
      >
        {state.error ? (
          <div className="alert alert-error" role="alert" tabIndex={-1} ref={errorRef}>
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
          <span className="row">
            {templates.length > 0 ? (
              <select
                className="select"
                style={{ width: 'auto' }}
                defaultValue=""
                onChange={(event) => applyMyTemplate(event.target.value)}
                aria-label="Muat template saya"
              >
                <option value="" disabled>
                  Template saya
                </option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            ) : null}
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
          </span>
        </div>
        <p className="muted small">
          {findTemplate(templateId).description} Mengganti template akan menimpa susunan field saat
          ini.
        </p>

        {fields.map((field, index) => (
          <div
            className="field-block"
            key={field.key}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              if (dragIndex !== null) reorder(dragIndex, index)
              setDragIndex(null)
            }}
          >
            <div className="field-row">
              <span
                className="drag-handle"
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragEnd={() => setDragIndex(null)}
                title="Geser untuk mengubah urutan"
                aria-hidden="true"
              >
                ⠿
              </span>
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
              {field.type === 'section' ? (
                <span />
              ) : (
                <label className="checkbox-row nowrap">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(event) => updateField(index, { required: event.target.checked })}
                  />
                  Wajib
                </label>
              )}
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
              placeholder={
                field.type === 'section'
                  ? 'Deskripsi bagian (opsional)'
                  : 'Teks bantuan di bawah field (opsional)'
              }
              aria-label={`Teks bantuan ${field.label}`}
              maxLength={120}
            />

            {field.type !== 'section' ? (
              <div className="row mb-1">
                <select
                  className="select"
                  style={{ maxWidth: 220 }}
                  value={field.showIf?.key ?? ''}
                  onChange={(event) => {
                    const key = event.target.value
                    updateField(index, {
                      showIf: key ? { key, equals: field.showIf?.equals ?? '' } : undefined,
                    })
                  }}
                  aria-label={`Tampil jika untuk ${field.label}`}
                >
                  <option value="">Selalu tampil</option>
                  {fields
                    .filter((candidate) => candidate.key !== field.key && candidate.type !== 'section')
                    .map((candidate) => (
                      <option key={candidate.key} value={candidate.key}>
                        Tampil jika {candidate.label}
                      </option>
                    ))}
                </select>
                {field.showIf ? (
                  <input
                    className="input"
                    style={{ maxWidth: 220 }}
                    value={field.showIf.equals}
                    onChange={(event) =>
                      updateField(index, {
                        showIf: { key: field.showIf!.key, equals: event.target.value },
                      })
                    }
                    placeholder="Sama dengan nilai (kosong = belum diisi)"
                    aria-label={`Nilai pemicu untuk ${field.label}`}
                    maxLength={200}
                  />
                ) : null}
              </div>
            ) : null}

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
                  disabled={(field.options?.length ?? 0) >= 20}
                >
                  + Tambah opsi
                </button>
              </div>
            ) : null}

            <details className="mt-1">
              <summary className="small muted" style={{ cursor: 'pointer' }}>
                Pengaturan lanjutan
              </summary>
              <div className="row mt-1">
                {field.type !== 'section' && !CHOICE_TYPES.includes(field.type) ? (
                  <>
                    <input
                      className="input"
                      style={{ maxWidth: 160 }}
                      type="number"
                      min={1}
                      max={2000}
                      value={field.maxLength ?? ''}
                      onChange={(event) =>
                        updateField(index, {
                          maxLength: event.target.value ? Number(event.target.value) : undefined,
                        })
                      }
                      placeholder="Maks panjang"
                      aria-label="Panjang maksimum"
                    />
                    <input
                      className="input"
                      style={{ maxWidth: 260 }}
                      value={field.pattern ?? ''}
                      onChange={(event) =>
                        updateField(index, { pattern: event.target.value || undefined })
                      }
                      placeholder="Regex validasi (opsional)"
                      aria-label="Pola validasi"
                    />
                  </>
                ) : null}
                {CHOICE_TYPES.includes(field.type) ? (
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={Boolean(field.allowOther)}
                      onChange={(event) =>
                        updateField(index, { allowOther: event.target.checked })
                      }
                    />
                    Izinkan jawaban {'"Lainnya"'}
                  </label>
                ) : null}
              </div>
            </details>
          </div>
        ))}

        <div className="row mb-2">
          <button type="button" className="btn btn-ghost btn-sm" onClick={addField} disabled={fields.length >= 12}>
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

        <details className="json-tools">
          <summary className="small" style={{ cursor: 'pointer', fontWeight: 600 }}>
            Import / export form JSON
          </summary>
          <textarea
            className="textarea mono mt-1"
            value={jsonText}
            onChange={(event) => setJsonText(event.target.value)}
            placeholder="Tempel JSON field di sini"
            rows={4}
            aria-label="JSON form"
          />
          <div className="row mt-1">
            <button type="button" className="btn btn-ghost btn-sm" onClick={exportJson}>
              Salin JSON form
            </button>
            <button type="button" className="btn btn-navy btn-sm" onClick={importJson}>
              Muat dari JSON
            </button>
            {jsonMessage ? <span className="small muted">{jsonMessage}</span> : null}
          </div>
        </details>

        <div className="field mt-2">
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
          aria-busy={pending}
        >
          {pending ? (
            <>
              <Spinner /> Menyimpan...
            </>
          ) : mode === 'edit' ? (
            'Simpan perubahan'
          ) : (
            'Buat event'
          )}
        </button>
      </form>

      <div className="card mt-2">
        <h3>Template saya</h3>
        <p className="muted small">Simpan susunan field saat ini untuk dipakai lagi di event berikutnya.</p>
        {templates.length > 0 ? (
          <ul className="plain-list mb-1">
            {templates.map((template) => (
              <li key={template.id}>
                {template.name}
                <form action={deleteTemplateAction} style={{ display: 'inline', marginLeft: 8 }}>
                  <input type="hidden" name="id" value={template.id} />
                  <button className="btn btn-ghost btn-sm" type="submit">
                    Hapus
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
        <SaveTemplateForm schemaJson={JSON.stringify(fields)} identityField={identityField ?? ''} />
      </div>

      {showPreview ? (
        <div className="card mt-3 preview-card">
          <h3>Preview form peserta</h3>
          <p className="muted small">Bisa diisi dan diuji validasinya seperti form asli.</p>
          <form
            ref={previewFormRef}
            onChange={(event) => syncConditionalFields(event.currentTarget, fields, 'preview_')}
            onSubmit={(event) => {
              event.preventDefault()
              setPreviewMessage(
                event.currentTarget.checkValidity()
                  ? 'Semua field valid. Form siap dipakai.'
                  : 'Ada field yang belum valid. Periksa isian bertanda merah.',
              )
            }}
          >
            {fields.map((field) => (
              <div key={field.key} data-conditional-field={field.key}>
                <FormFieldInput field={field} namePrefix="preview_" />
              </div>
            ))}
            <button className="btn btn-primary btn-block" type="submit">
              Uji validasi
            </button>
            {previewMessage ? <p className="small muted mt-1 mb-0">{previewMessage}</p> : null}
          </form>
        </div>
      ) : null}
    </>
  )
}
