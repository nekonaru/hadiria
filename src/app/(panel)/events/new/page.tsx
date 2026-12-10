import type { Metadata } from 'next'
import { requireUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { toWibInputValue, todayWib } from '@/lib/shared/format'
import { EventForm } from './event-form'

export const metadata: Metadata = {
  title: 'Buat Event',
}

export default async function NewEventPage() {
  const user = await requireUser()
  const templates = await getStore().listTemplates(user.id)
  const now = new Date()
  const defaultClose = new Date(now.getTime() + 4 * 60 * 60 * 1000)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Buat event</h1>
          <p className="sub">Isi informasi acara, lalu atur form yang akan diisi peserta.</p>
        </div>
      </div>
      <div className="card">
        <EventForm
          today={todayWib()}
          defaultOpen={toWibInputValue(now.toISOString())}
          defaultClose={toWibInputValue(defaultClose.toISOString())}
          templates={templates}
        />
      </div>
    </>
  )
}
