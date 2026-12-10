import { StandardFonts } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { buildProofPdf, sanitizePdfText } from '@/lib/proof/pdf'

describe('proof pdf text safety', () => {
  it('replaces characters outside WinAnsi instead of throwing', async () => {
    const doc = await PDFDocument.create()
    const font = await doc.embedFont(StandardFonts.Helvetica)
    expect(sanitizePdfText('Zoë', font)).toBe('Zoë')
    expect(sanitizePdfText('Ā 李 🎓', font)).toBe('? ? ?')
  })

  it('builds a proof pdf for names with emoji and CJK characters', async () => {
    const pdf = await buildProofPdf({
      eventTitle: 'Seminar 🎓 Nasional',
      eventDate: '2026-12-10',
      location: 'Aula 李',
      name: 'Zoë Āyuni 李小明 🎓',
      identity: '2210512034',
      checkedInAt: '2026-12-10T02:00:00.000Z',
    })
    expect(new TextDecoder().decode(pdf.slice(0, 4))).toBe('%PDF')
  })
})
