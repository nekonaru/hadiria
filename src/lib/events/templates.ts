import type { FormField } from '@/lib/db/types'
import { DEFAULT_NIM_PATTERN } from './schema'

export interface FormTemplate {
  id: string
  label: string
  fields: FormField[]
  identityField: string | null
}

export const FORM_TEMPLATES: FormTemplate[] = [
  {
    id: 'attendance',
    label: 'Absensi Kegiatan',
    identityField: 'nim',
    fields: [
      { key: 'nama', label: 'Nama', type: 'text', required: true, placeholder: 'Nama lengkap' },
      {
        key: 'nim',
        label: 'NIM',
        type: 'number',
        required: true,
        pattern: DEFAULT_NIM_PATTERN,
        placeholder: 'Contoh: 2210512034',
      },
      { key: 'prodi', label: 'Prodi', type: 'text', required: false, placeholder: 'Program studi' },
    ],
  },
  {
    id: 'guestbook',
    label: 'Buku Tamu',
    identityField: null,
    fields: [
      { key: 'nama', label: 'Nama', type: 'text', required: true, placeholder: 'Nama lengkap' },
      { key: 'instansi', label: 'Instansi', type: 'text', required: true, placeholder: 'Asal instansi' },
      { key: 'jabatan', label: 'Jabatan', type: 'text', required: false, placeholder: 'Jabatan' },
      { key: 'email', label: 'Email', type: 'email', required: false, placeholder: 'nama@email.com' },
      { key: 'no_hp', label: 'No HP', type: 'phone', required: false, placeholder: '08xxxxxxxxxx' },
    ],
  },
]

export function findTemplate(id: string): FormTemplate {
  return FORM_TEMPLATES.find((template) => template.id === id) ?? FORM_TEMPLATES[0]
}
