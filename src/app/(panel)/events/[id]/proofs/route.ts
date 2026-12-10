import { PDFDocument } from 'pdf-lib'
import { getCurrentUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { appUrl } from '@/lib/env'
import { exportFilename } from '@/lib/events/export'
import { buildProofPdf } from '@/lib/proof/pdf'
import { makeProofToken } from '@/lib/proof/token'

const MAX_PROOFS = 200

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { id } = await params
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || (event.createdBy !== user.id && user.role !== 'admin')) {
    return new Response('Not found', { status: 404 })
  }

  const attendances = await store.listAttendances(id, { limit: MAX_PROOFS })
  if (attendances.length === 0) return new Response('Belum ada kehadiran.', { status: 404 })

  const origin = appUrl() ?? new URL(request.url).origin
  const master = await PDFDocument.create()
  for (const attendance of attendances) {
    const token = makeProofToken({
      eventId: event.id,
      name: attendance.displayName,
      identity: attendance.identityValue ?? '',
      checkedInAt: attendance.checkedInAt,
    })
    const single = await buildProofPdf({
      eventTitle: event.title,
      eventDate: event.eventDate,
      location: event.location,
      name: attendance.displayName,
      identity: attendance.identityValue ?? '',
      checkedInAt: attendance.checkedInAt,
      verifyUrl: `${origin}/verifikasi?p=${encodeURIComponent(token)}`,
    })
    const document = await PDFDocument.load(single)
    const pages = await master.copyPages(document, document.getPageIndices())
    pages.forEach((page) => master.addPage(page))
  }

  return new Response(new Uint8Array(await master.save()), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="bukti-semua-${exportFilename(event, 'pdf')}"`,
      'cache-control': 'no-store',
    },
  })
}
