import { getCurrentUser } from '@/lib/auth/dal'
import { canAccessEvent } from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { appUrl } from '@/lib/env'
import { exportFilename } from '@/lib/events/export'
import { buildProofPdf } from '@/lib/proof/pdf'
import { makeProofToken } from '@/lib/proof/token'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; attendanceId: string }> },
) {
  const user = await getCurrentUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { id, attendanceId } = await params
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || !(await canAccessEvent(user, event))) {
    return new Response('Not found', { status: 404 })
  }
  const attendance = await store.getAttendance(attendanceId)
  if (!attendance || attendance.eventId !== event.id || attendance.status === 'waitlist') {
    return new Response('Not found', { status: 404 })
  }

  const nameSlug =
    attendance.displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30) || 'peserta'

  const origin = appUrl() ?? new URL(request.url).origin
  const token = makeProofToken({
    eventId: event.id,
    name: attendance.displayName,
    identity: attendance.identityValue ?? '',
    checkedInAt: attendance.checkedInAt,
  })
  const pdf = await buildProofPdf({
    eventTitle: event.title,
    eventDate: event.eventDate,
    location: event.location,
    name: attendance.displayName,
    identity: attendance.identityValue ?? '',
    checkedInAt: attendance.checkedInAt,
    verifyUrl: `${origin}/verifikasi?p=${encodeURIComponent(token)}`,
  })

  return new Response(new Uint8Array(pdf), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="bukti-${nameSlug}-${exportFilename(event, 'pdf')}"`,
      'cache-control': 'no-store',
    },
  })
}
