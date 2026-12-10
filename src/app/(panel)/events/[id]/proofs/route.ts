import { PDFDocument, StandardFonts } from 'pdf-lib'
import { getCurrentUser } from '@/lib/auth/dal'
import { canAccessEvent } from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { appUrl } from '@/lib/env'
import { exportFilename } from '@/lib/events/export'
import { buildProofPdf, drawPdfText } from '@/lib/proof/pdf'
import { makeProofToken } from '@/lib/proof/token'

const MAX_PROOFS = 500
const BATCH_SIZE = 10

export const maxDuration = 60

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { id } = await params
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || !(await canAccessEvent(user, event))) {
    return new Response('Not found', { status: 404 })
  }

  const chunk = Math.max(1, Number(new URL(request.url).searchParams.get('chunk') ?? '1') || 1)
  const offset = (chunk - 1) * MAX_PROOFS
  const [attendances, total] = await Promise.all([
    store.listAttendances(id, { limit: MAX_PROOFS, offset, status: 'present' }),
    store.countAttendances(id),
  ])
  if (attendances.length === 0) return new Response('Belum ada kehadiran di bagian ini.', { status: 404 })

  const origin = appUrl() ?? new URL(request.url).origin
  const master = await PDFDocument.create()
  if (total > offset + attendances.length || chunk > 1) {
    const cover = master.addPage([595.28, 419.53])
    const font = await master.embedFont(StandardFonts.Helvetica)
    drawPdfText(cover, 'Bukti kehadiran (terpotong)', {
      x: 40,
      y: 340,
      size: 18,
      font,
    })
    drawPdfText(
      cover,
      `Bagian ${chunk}: ${attendances.length} bukti (urutan ${offset + 1} dari ${total} kehadiran).`,
      { x: 40, y: 310, size: 11, font },
    )
    drawPdfText(cover, 'Tambahkan ?chunk=2, ?chunk=3, dan seterusnya di URL untuk bagian berikutnya.', {
      x: 40,
      y: 292,
      size: 11,
      font,
    })
  }
  for (let start = 0; start < attendances.length; start += BATCH_SIZE) {
    const batch = attendances.slice(start, start + BATCH_SIZE)
    const singles = await Promise.all(
      batch.map(async (attendance) => {
        const token = makeProofToken({
          eventId: event.id,
          name: attendance.displayName,
          identity: attendance.identityValue ?? '',
          checkedInAt: attendance.checkedInAt,
        })
        return buildProofPdf({
          eventTitle: event.title,
          eventDate: event.eventDate,
          location: event.location,
          name: attendance.displayName,
          identity: attendance.identityValue ?? '',
          checkedInAt: attendance.checkedInAt,
          verifyUrl: `${origin}/verifikasi?p=${encodeURIComponent(token)}`,
        })
      }),
    )
    for (const single of singles) {
      const document = await PDFDocument.load(single)
      const pages = await master.copyPages(document, document.getPageIndices())
      pages.forEach((page) => master.addPage(page))
    }
  }

  return new Response(new Uint8Array(await master.save()), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="bukti-semua-bagian-${chunk}-${exportFilename(event, 'pdf')}"`,
      'cache-control': 'no-store',
    },
  })
}
