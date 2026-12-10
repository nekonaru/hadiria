import { getStore } from '@/lib/db'
import { buildProofPdf } from '@/lib/proof/pdf'
import { verifyProofToken } from '@/lib/proof/token'
import { appUrl } from '@/lib/env'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const token = new URL(request.url).searchParams.get('p') ?? ''
  const proof = verifyProofToken(token)
  if (!proof || proof.eventId !== id) {
    return new Response('Bukti tidak valid atau sudah kedaluwarsa. Absen ulang untuk bukti baru.', {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    })
  }

  const event = await getStore().getEvent(id)
  if (!event) return new Response('Event tidak ditemukan.', { status: 404 })

  const pdf = await buildProofPdf({
    eventTitle: event.title,
    eventDate: event.eventDate,
    location: event.location,
    name: proof.name,
    identity: proof.identity,
    checkedInAt: proof.checkedInAt,
    verifyUrl: `${appUrl() ?? new URL(request.url).origin}/verifikasi?p=${encodeURIComponent(token)}`,
  })

  const slug =
    event.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'event'

  return new Response(new Uint8Array(pdf), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="bukti-hadir-${slug}.pdf"`,
      'cache-control': 'no-store',
    },
  })
}
