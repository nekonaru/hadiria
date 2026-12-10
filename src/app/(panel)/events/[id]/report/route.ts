import crypto from 'node:crypto'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { getCurrentUser } from '@/lib/auth/dal'
import { canAccessEvent } from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { exportFilename } from '@/lib/events/export'
import { drawPdfText } from '@/lib/proof/pdf'
import { formatDate, formatDateTime } from '@/lib/shared/format'

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 48
const ROWS_PER_PAGE = 28

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { id } = await params
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || !(await canAccessEvent(user, event))) {
    return new Response('Not found', { status: 404 })
  }

  const [attendances, waitlistCount, presentTotal] = await Promise.all([
    store.listAttendances(id, { limit: 5000, status: 'present' }),
    store.countAttendances(id, { status: 'waitlist' }),
    store.countAttendances(id),
  ])
  const reportCode = crypto
    .createHash('sha256')
    .update(`${event.id}|${attendances.length}|${attendances.map((a) => a.id).join(',')}`)
    .digest('hex')
    .slice(0, 16)
  const pdf = await PDFDocument.create()
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const navy = rgb(15 / 255, 42 / 255, 67 / 255)
  const muted = rgb(91 / 255, 113 / 255, 132 / 255)

  const chunks: typeof attendances[] = []
  for (let index = 0; index < Math.max(attendances.length, 1); index += ROWS_PER_PAGE) {
    chunks.push(attendances.slice(index, index + ROWS_PER_PAGE))
  }

  for (const [chunkIndex, chunk] of chunks.entries()) {
    const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
    page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 10, width: PAGE_WIDTH, height: 10, color: navy })
    drawPdfText(page, 'Hadiria: Rekap Kehadiran', {
      x: MARGIN,
      y: PAGE_HEIGHT - 60,
      size: 16,
      font: bold,
      color: navy,
    })
    drawPdfText(page, event.title, { x: MARGIN, y: PAGE_HEIGHT - 82, size: 12, font: bold, color: navy })
    drawPdfText(page, 
      `${formatDate(event.eventDate)} · ${event.location || 'Tanpa lokasi'} · ${attendances.length} hadir`,
      { x: MARGIN, y: PAGE_HEIGHT - 98, size: 9, font: regular, color: muted },
    )
    page.drawLine({
      start: { x: MARGIN, y: PAGE_HEIGHT - 112 },
      end: { x: PAGE_WIDTH - MARGIN, y: PAGE_HEIGHT - 112 },
      thickness: 1,
      color: muted,
    })

    let y = PAGE_HEIGHT - 136
    const columns = [
      { label: 'No', x: MARGIN, width: 24 },
      { label: 'Waktu', x: MARGIN + 28, width: 120 },
      { label: 'Nama', x: MARGIN + 152, width: 170 },
      { label: 'Identitas', x: MARGIN + 326, width: 100 },
      { label: 'Metode', x: MARGIN + 430, width: 60 },
    ]
    for (const column of columns) {
      drawPdfText(page, column.label, { x: column.x, y, size: 8, font: bold, color: navy })
    }
    y -= 14

    chunk.forEach((attendance, index) => {
      const values = [
        String(chunkIndex * ROWS_PER_PAGE + index + 1),
        formatDateTime(attendance.checkedInAt),
        attendance.displayName.slice(0, 34),
        (attendance.identityValue ?? '-').slice(0, 22),
        attendance.method === 'manual' ? 'Manual' : 'QR',
      ]
      columns.forEach((column, columnIndex) => {
        drawPdfText(page, values[columnIndex], {
          x: column.x,
          y,
          size: 8,
          font: regular,
          color: columnIndex === 1 ? muted : navy,
        })
      })
      y -= 16
    })

    if (chunkIndex === chunks.length - 1) {
      y -= 24
      drawPdfText(page, 'Mengetahui,', { x: PAGE_WIDTH - MARGIN - 160, y, size: 9, font: regular, color: muted })
      y -= 48
      page.drawLine({
        start: { x: PAGE_WIDTH - MARGIN - 160, y },
        end: { x: PAGE_WIDTH - MARGIN, y },
        thickness: 0.8,
        color: muted,
      })
      drawPdfText(page, user.name, {
        x: PAGE_WIDTH - MARGIN - 160,
        y: y - 12,
        size: 9,
        font: bold,
        color: navy,
      })
      drawPdfText(page, `Kode rekap: ${reportCode}`, {
        x: MARGIN,
        y: y - 12,
        size: 8,
        font: regular,
        color: muted,
      })
      if (waitlistCount > 0) {
        drawPdfText(page, `Daftar tunggu: ${waitlistCount} peserta.`, {
          x: MARGIN,
          y: y - 26,
          size: 8,
          font: regular,
          color: muted,
        })
      }
      if (presentTotal > attendances.length) {
        drawPdfText(
          page,
          `Rekap memuat ${attendances.length} baris terbaru dari ${presentTotal} kehadiran.`,
          { x: MARGIN, y: y - 40, size: 8, font: regular, color: muted },
        )
      }
    }

    drawPdfText(page, `Halaman ${chunkIndex + 1} dari ${chunks.length}`, {
      x: MARGIN,
      y: 28,
      size: 8,
      font: regular,
      color: muted,
    })
  }

  return new Response(new Uint8Array(await pdf.save()), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="rekap-${exportFilename(event, 'pdf')}"`,
      'cache-control': 'no-store',
    },
  })
}
