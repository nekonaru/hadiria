import {
  PDFDocument,
  PDFFont,
  PDFPage,
  PDFPageDrawTextOptions,
  StandardFonts,
  rgb,
} from 'pdf-lib'
import QRCode from 'qrcode'

export interface ProofPdfInput {
  eventTitle: string
  eventDate: string
  location: string
  name: string
  identity: string
  checkedInAt: string
  verifyUrl?: string
}

const NAVY = rgb(15 / 255, 42 / 255, 67 / 255)
const TEAL = rgb(20 / 255, 184 / 255, 166 / 255)
const MUTED = rgb(91 / 255, 113 / 255, 132 / 255)
const SOFT = rgb(244 / 255, 247 / 255, 249 / 255)

function fit(text: string, font: PDFFont, size: number, maxWidth: number): string {
  const clean = sanitizePdfText(text, font)
  if (font.widthOfTextAtSize(clean, size) <= maxWidth) return clean
  let cut = clean
  while (cut.length > 1 && font.widthOfTextAtSize(`${cut}...`, size) > maxWidth) {
    cut = cut.slice(0, -1)
  }
  return `${cut}...`
}

// Standard PDF fonts only cover WinAnsi. Replace anything else with '?'
// instead of failing the whole document for one unusual name.
export function sanitizePdfText(text: string, font: PDFFont): string {
  let out = ''
  for (const char of text) {
    try {
      font.encodeText(char)
      out += char
    } catch {
      out += '?'
    }
  }
  return out
}

export function drawPdfText(
  page: PDFPage,
  text: string,
  options: { font: PDFFont } & Record<string, unknown>,
): void {
  page.drawText(sanitizePdfText(text, options.font), options as unknown as PDFPageDrawTextOptions)
}

const dateLabelFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeZone: 'Asia/Jakarta',
})

const timeLabelFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
})

function dateLabel(eventDate: string): string {
  try {
    return dateLabelFormatter.format(new Date(`${eventDate}T00:00:00+07:00`))
  } catch {
    return eventDate
  }
}

function timeLabel(iso: string): string {
  try {
    return timeLabelFormatter.format(new Date(iso))
  } catch {
    return iso
  }
}

export async function buildProofPdf(input: ProofPdfInput): Promise<Uint8Array> {
  const document = await PDFDocument.create()
  document.setTitle(`Bukti kehadiran - ${input.eventTitle}`)
  document.setAuthor('Hadiria')
  document.setCreator('Hadiria')

  const page = document.addPage([595.28, 419.53])
  const { width, height } = page.getSize()
  const regular = await document.embedFont(StandardFonts.Helvetica)
  const bold = await document.embedFont(StandardFonts.HelveticaBold)
  const margin = 40

  page.drawRectangle({ x: 0, y: height - 10, width, height: 10, color: NAVY })
  page.drawRectangle({ x: 0, y: 0, width, height: 6, color: TEAL })

  drawPdfText(page, 'Hadiria', { x: margin, y: height - 52, size: 18, font: bold, color: TEAL })
  drawPdfText(page, 'Absensi QR dan buku tamu kegiatan kampus', {
    x: margin,
    y: height - 68,
    size: 9,
    font: regular,
    color: MUTED,
  })
  const dateText = dateLabel(input.eventDate)
  drawPdfText(page, dateText, {
    x: width - margin - regular.widthOfTextAtSize(dateText, 9),
    y: height - 52,
    size: 9,
    font: regular,
    color: MUTED,
  })

  drawPdfText(page, 'BUKTI KEHADIRAN', { x: margin, y: height - 120, size: 24, font: bold, color: NAVY })
  page.drawRectangle({ x: margin, y: height - 134, width: 64, height: 3, color: TEAL })

  const checkX = width - margin - 30
  const checkY = height - 112
  page.drawCircle({ x: checkX, y: checkY, size: 24, color: TEAL })
  page.drawLine({
    start: { x: checkX - 10, y: checkY + 1 },
    end: { x: checkX - 3, y: checkY - 7 },
    thickness: 3,
    color: rgb(1, 1, 1),
  })
  page.drawLine({
    start: { x: checkX - 3, y: checkY - 7 },
    end: { x: checkX + 11, y: checkY + 8 },
    thickness: 3,
    color: rgb(1, 1, 1),
  })

  drawPdfText(page, 'Diberikan kepada', {
    x: margin,
    y: height - 170,
    size: 9,
    font: regular,
    color: MUTED,
  })
  drawPdfText(page, fit(input.name, bold, 22, width - margin * 2), {
    x: margin,
    y: height - 196,
    size: 22,
    font: bold,
    color: NAVY,
  })
  if (input.identity) {
    drawPdfText(page, fit(input.identity, regular, 11, width - margin * 2), {
      x: margin,
      y: height - 214,
      size: 11,
      font: regular,
      color: MUTED,
    })
  }

  drawPdfText(page, 'Atas kehadirannya pada kegiatan:', {
    x: margin,
    y: height - 244,
    size: 9,
    font: regular,
    color: MUTED,
  })
  drawPdfText(page, fit(input.eventTitle, bold, 13, width - margin * 2), {
    x: margin,
    y: height - 262,
    size: 13,
    font: bold,
    color: NAVY,
  })

  const details: Array<[string, string]> = [
    ['Waktu absen', timeLabel(input.checkedInAt)],
    ['Lokasi', input.location || '-'],
  ]
  let rowY = height - 288
  for (const [label, value] of details) {
    drawPdfText(page, label, { x: margin, y: rowY, size: 9, font: bold, color: NAVY })
    drawPdfText(page, fit(value, regular, 9, width - margin * 2 - 90), {
      x: margin + 90,
      y: rowY,
      size: 9,
      font: regular,
      color: MUTED,
    })
    rowY -= 16
  }

  page.drawRectangle({
    x: margin,
    y: 42,
    width: width - margin * 2,
    height: 34,
    color: SOFT,
  })
  drawPdfText(page, 
    'Bukti ini dibuat otomatis oleh Hadiria. Tunjukkan ke panitia bila diminta.',
    { x: margin + 12, y: 74, size: 8, font: regular, color: MUTED },
  )
  drawPdfText(page, 'hadiria', {
    x: width - margin - regular.widthOfTextAtSize('hadiria', 8) - 12,
    y: 58,
    size: 8,
    font: regular,
    color: TEAL,
  })

  if (input.verifyUrl) {
    const qr = await QRCode.toBuffer(input.verifyUrl, {
      type: 'png',
      margin: 0,
      width: 240,
      color: { dark: '#0f2a43', light: '#ffffff' },
    })
    const image = await document.embedPng(qr)
    page.drawImage(image, { x: width - margin - 52, y: 44, width: 52, height: 52 })
    drawPdfText(page, 'Scan untuk verifikasi', {
      x: margin + 12,
      y: 58,
      size: 8,
      font: regular,
      color: MUTED,
    })
  }

  return document.save()
}
