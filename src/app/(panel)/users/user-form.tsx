'use client'

import { useActionState } from 'react'
import { createUserAction, type UserState } from '@/lib/actions/users'

const initialState: UserState = {}

export function UserForm() {
  const [state, formAction, pending] = useActionState(createUserAction, initialState)

  return (
    <form action={formAction}>
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state.success ? <div className="alert alert-success">{state.success}</div> : null}
      <div className="form-grid">
        <div className="field">
          <label className="label" htmlFor="user-name">
            Nama
          </label>
          <input className="input" id="user-name" name="name" required maxLength={80} />
        </div>
        <div className="field">
          <label className="label" htmlFor="user-username">
            Username
          </label>
          <input
            className="input"
            id="user-username"
            name="username"
            required
            minLength={3}
            maxLength={30}
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="user-password">
            Password awal
          </label>
          <input
            className="input"
            id="user-password"
            name="password"
            type="password"
            minLength={8}
            autoComplete="new-password"
            placeholder="Kosongkan untuk dibuat otomatis"
          />
          <span className="field-hint">
            Kalau kosong, password acak dibuat dan ditampilkan sekali setelah disimpan.
          </span>
        </div>
      </div>
      <button className="btn btn-navy btn-sm" type="submit" disabled={pending}>
        {pending ? 'Menyimpan...' : 'Tambah pengguna'}
      </button>
    </form>
  )
}
