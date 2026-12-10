'use client'

import { useActionState } from 'react'
import { acceptInviteAction, type UserState } from '@/lib/actions/users'
import { Spinner } from '@/components/spinner'

const initialState: UserState = {}

export function AcceptInviteForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(acceptInviteAction, initialState)

  return (
    <form action={formAction}>
      <input type="hidden" name="token" value={token} />
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      <div className="field">
        <label className="label" htmlFor="invite-name">
          Nama lengkap
        </label>
        <input className="input" id="invite-name" name="name" required maxLength={80} autoComplete="name" />
      </div>
      <div className="field">
        <label className="label" htmlFor="invite-username">
          Username
        </label>
        <input
          className="input"
          id="invite-username"
          name="username"
          required
          minLength={3}
          maxLength={30}
          autoCapitalize="none"
          spellCheck={false}
          autoComplete="username"
        />
        <span className="field-hint">3-30 karakter: huruf kecil, angka, titik, garis bawah, atau strip.</span>
      </div>
      <div className="field">
        <label className="label" htmlFor="invite-password">
          Password
        </label>
        <input
          className="input"
          id="invite-password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
        <span className="field-hint">Minimal 8 karakter.</span>
      </div>
      <button className="btn btn-primary btn-block" type="submit" disabled={pending} aria-busy={pending}>
        {pending ? (
          <>
            <Spinner /> Membuat akun...
          </>
        ) : (
          'Buat akun panitia'
        )}
      </button>
    </form>
  )
}
