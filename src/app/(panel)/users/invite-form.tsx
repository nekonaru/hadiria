'use client'

import { useActionState } from 'react'
import { Spinner } from '@/components/spinner'
import { createInviteAction, type UserState } from '@/lib/actions/users'

const initialState: UserState = {}

export function InviteForm() {
  const [state, formAction, pending] = useActionState(createInviteAction, initialState)

  return (
    <form action={formAction}>
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state.success ? (
        <div className="alert alert-success" role="status">
          {state.success}
        </div>
      ) : null}
      <p className="muted small mt-0">
        Undangan berlaku 7 hari dan hanya bisa dipakai satu kali. Kirim tautannya ke calon
        panitia.
      </p>
      <button className="btn btn-navy btn-sm" type="submit" disabled={pending} aria-busy={pending}>
        {pending ? (
          <>
            <Spinner /> Membuat...
          </>
        ) : (
          'Buat tautan undangan'
        )}
      </button>
    </form>
  )
}
