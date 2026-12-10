import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import QRCode from 'qrcode'
import { getCurrentUser } from '@/lib/auth/dal'
import { canAccessEvent } from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { appUrl } from '@/lib/env'
import { drawPdfText } from '@/lib/proof/pdf'
import { formatDate } from '@/lib/shared/format'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { id } = await params
  const event = await getStore().getEvent(id)
  if (!event || !(await canAccessEvent(user, event))) {
    return new Response('Not found', { status: 404 })
  }

  const origin = appUrl() ?? new URL(request.url).origin
  const url = `${origin}/a/${event.id}`
  const qr = await QRCode.toBuffer(url, {
    type: 'png',
    margin: 1,
    width: 1200,
    errorCorrectionLevel: 'M',
    color: { dark: '#0f2a43', light: '#ffffff' },
  })

  const pdf = await PDFDocument.create()
  pdf.setTitle(`Poster absen - ${event.title}`)
  const page = pdf.addPage([595.28, 841.89])
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const image = await pdf.embedPng(qr)
  const { width, height } = page.getSize()
  const navy = rgb(15 / 255, 42 / 255, 67 / 255)
  const teal = rgb(20 / 255, 184 / 255, 166 / 255)
  const muted = rgb(91 / 255, 113 / 255, 132 / 255)

  const truncate = (text: string, max: number): string =>
    text.length > max ? `${text.slice(0, max - 3)}...` : text

  page.drawRectangle({ x: 0, y: height - 18, width, height: 18, color: navy })
  drawPdfText(page, 'Hadiria', { x: 48, y: height - 70, size: 14, font: bold, color: teal })
  drawPdfText(page, truncate(event.title, 46), {
    x: 48,
    y: height - 128,
    size: 24,
    font: bold,
    color: navy,
  })
  drawPdfText(page, formatDate(event.eventDate), {
    x: 48,
    y: height - 152,
    size: 11,
    font: regular,
    color: muted,
  })
  if (event.location) {
    drawPdfText(page, truncate(event.location, 70), {
      x: 48,
      y: height - 170,
      size: 11,
      font: regular,
      color: muted,
    })
  }

  const size = 420
  page.drawImage(image, {
    x: (width - size) / 2,
    y: height - 210 - size,
    width: size,
    height: size,
  })

  const baseline = height - 210 - size - 46
  drawPdfText(page, 'Scan QR ini untuk absen', { x: 48, y: baseline, size: 18, font: bold, color: navy })
  drawPdfText(page, url.replace(/^https?:\/\//, ''), {
    x: 48,
    y: baseline - 22,
    size: 11,
    font: regular,
    color: muted,
  })
  drawPdfText(page, 'Tidak bisa scan? Buka tautan di atas di browser HP.', {
    x: 48,
    y: baseline - 40,
    size: 10,
    font: regular,
    color: muted,
  })

  page.drawRectangle({ x: 48, y: 48, width: width - 96, height: 1, color: muted })
  drawPdfText(page, 'Dibuat otomatis oleh Hadiria - absensi QR kegiatan kampus', {
    x: 48,
    y: 30,
    size: 8,
    font: regular,
    color: muted,
  })

  const slug =
    event.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'event'

  return new Response(new Uint8Array(await pdf.save()), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="poster-${slug}.pdf"`,
      'cache-control': 'no-store',
    },
  })
}
