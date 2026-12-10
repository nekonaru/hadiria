import type { FormField } from '@/lib/db/types'
import { DEFAULT_NIM_PATTERN } from './schema'

export interface FormTemplate {
  id: string
  label: string
  description: string
  fields: FormField[]
  identityField: string | null
}

const nama = (help?: string): FormField => ({
  key: 'nama',
  label: 'Nama',
  type: 'text',
  required: true,
  placeholder: 'Nama lengkap',
  help,
})

const nim = (required = true): FormField => ({
  key: 'nim',
  label: 'NIM',
  type: 'number',
  required,
  pattern: DEFAULT_NIM_PATTERN,
  placeholder: 'Contoh: 2210512034',
  help: 'Isi NIM tanpa spasi atau tanda baca.',
})

export const FORM_TEMPLATES: FormTemplate[] = [
  {
    id: 'attendance',
    label: 'Absensi Kegiatan',
    description: 'Nama, NIM dan prodi. Cocok untuk seminar dan kuliah umum.',
    identityField: 'nim',
    fields: [nama(), nim(), { key: 'prodi', label: 'Prodi', type: 'text', required: false, placeholder: 'Program studi' }],
  },
  {
    id: 'guestbook',
    label: 'Buku Tamu',
    description: 'Untuk tamu eksternal: instansi, jabatan dan kontak.',
    identityField: null,
    fields: [
      nama(),
      { key: 'instansi', label: 'Instansi', type: 'text', required: true, placeholder: 'Asal instansi' },
      { key: 'jabatan', label: 'Jabatan', type: 'text', required: false, placeholder: 'Jabatan' },
      { key: 'email', label: 'Email', type: 'email', required: false, placeholder: 'nama@email.com' },
      { key: 'no_hp', label: 'No HP', type: 'phone', required: false, placeholder: '08xxxxxxxxxx' },
    ],
  },
  {
    id: 'seminar',
    label: 'Seminar / Talk Show',
    description: 'Peserta seminar dengan pertanyaan untuk pembicara.',
    identityField: 'nim',
    fields: [
      nama(),
      nim(),
      { key: 'prodi', label: 'Prodi', type: 'text', required: false, placeholder: 'Program studi' },
      { key: 'instansi', label: 'Instansi', type: 'text', required: false, placeholder: 'Kampus atau lembaga' },
      {
        key: 'pertanyaan',
        label: 'Pertanyaan untuk pembicara',
        type: 'textarea',
        required: false,
        placeholder: 'Tulis pertanyaanmu',
        help: 'Pertanyaan akan dibacakan saat sesi tanya jawab.',
      },
    ],
  },
  {
    id: 'meeting',
    label: 'Rapat Organisasi',
    description: 'Daftar hadir rapat dengan jabatan dan catatan.',
    identityField: null,
    fields: [
      nama(),
      {
        key: 'jabatan',
        label: 'Jabatan / Divisi',
        type: 'select',
        required: true,
        options: ['Ketua', 'Wakil', 'Sekretaris', 'Bendahara', 'Anggota'],
      },
      { key: 'nim_nip', label: 'NIM / NIP', type: 'text', required: false, placeholder: 'Opsional' },
      {
        key: 'catatan',
        label: 'Catatan',
        type: 'textarea',
        required: false,
        placeholder: 'Usulan atau catatan untuk rapat',
      },
    ],
  },
  {
    id: 'class',
    label: 'Kelas / Praktikum',
    description: 'Absensi kelas dengan kelas dan mata kuliah.',
    identityField: 'nim',
    fields: [
      nama(),
      nim(),
      {
        key: 'kelas',
        label: 'Kelas',
        type: 'select',
        required: true,
        options: ['Pagi', 'Siang', 'Sore'],
      },
      { key: 'mata_kuliah', label: 'Mata kuliah', type: 'text', required: true, placeholder: 'Nama mata kuliah' },
    ],
  },
  {
    id: 'competition',
    label: 'Lomba / Kompetisi',
    description: 'Pendaftaran peserta lomba dengan kategori dan tim.',
    identityField: 'nim',
    fields: [
      nama(),
      nim(),
      { key: 'prodi', label: 'Prodi', type: 'text', required: false, placeholder: 'Program studi' },
      {
        key: 'kategori',
        label: 'Kategori lomba',
        type: 'radio',
        required: true,
        options: ['Cerdas cermat', 'Debat', 'Poster', 'Esai'],
      },
      { key: 'nama_tim', label: 'Nama tim', type: 'text', required: false, placeholder: 'Isi jika lomba beregu' },
    ],
  },
]

export function findTemplate(id: string): FormTemplate {
  return FORM_TEMPLATES.find((template) => template.id === id) ?? FORM_TEMPLATES[0]
}
