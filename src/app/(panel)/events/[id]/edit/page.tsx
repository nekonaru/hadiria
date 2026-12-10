import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/dal'
import { canAccessEvent } from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { toWibInputValue, todayWib } from '@/lib/shared/format'
import { EventForm } from '../../new/event-form'

export const metadata: Metadata = {
  title: 'Edit Event',
}

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getStore().getEvent(id)
  if (!event || !(await canAccessEvent(user, event))) notFound()
  const templates = await getStore().listTemplates(user.id)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Edit event</h1>
          <p className="sub">
            Perubahan berlaku langsung. Mengubah form tidak menghapus data yang sudah masuk.
          </p>
        </div>
      </div>
      <div className="card">
        <EventForm
          today={todayWib()}
          defaultOpen={toWibInputValue(event.openAt)}
          defaultClose={toWibInputValue(event.closeAt)}
          mode="edit"
          eventId={event.id}
          initial={{
            title: event.title,
            description: event.description,
            location: event.location,
            eventDate: event.eventDate,
            openAt: toWibInputValue(event.openAt),
            closeAt: toWibInputValue(event.closeAt),
            qrMode: event.qrMode,
            identityField: event.identityField,
            formSchema: event.formSchema,
          }}
          templates={templates}
        />
      </div>
    </>
  )
}
