'use client'

import { useActionState } from 'react'
import { changePasswordAction, type UserState } from '@/lib/actions/users'

const initialState: UserState = {}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState)

  return (
    <form action={formAction}>
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state.success ? <div className="alert alert-success">{state.success}</div> : null}
      <div className="field">
        <label className="label" htmlFor="current-password">
          Password saat ini
        </label>
        <input
          className="input"
          id="current-password"
          name="current"
          type="password"
          required
          autoComplete="current-password"
        />
      </div>
      <div className="field">
        <label className="label" htmlFor="new-password">
          Password baru
        </label>
        <input
          className="input"
          id="new-password"
          name="next"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
        <span className="field-hint">Minimal 8 karakter.</span>
      </div>
      <div className="field">
        <label className="label" htmlFor="confirm-password">
          Ulangi password baru
        </label>
        <input
          className="input"
          id="confirm-password"
          name="confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
      </div>
      <button className="btn btn-navy" type="submit" disabled={pending}>
        {pending ? 'Menyimpan...' : 'Ganti password'}
      </button>
    </form>
  )
}
