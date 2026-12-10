'use client'

import { useActionState } from 'react'
import { updateProfileAction, type UserState } from '@/lib/actions/users'

const initialState: UserState = {}

export function ProfileForm({ name, username }: { name: string; username: string }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState)

  return (
    <form action={formAction}>
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state.success ? <div className="alert alert-success">{state.success}</div> : null}
      <div className="field">
        <label className="label" htmlFor="profile-name">
          Nama
        </label>
        <input
          className="input"
          id="profile-name"
          name="name"
          defaultValue={name}
          required
          maxLength={80}
        />
      </div>
      <div className="field">
        <label className="label" htmlFor="profile-username">
          Username
        </label>
        <input
          className="input"
          id="profile-username"
          name="username"
          defaultValue={username}
          required
          minLength={3}
          maxLength={30}
          autoCapitalize="none"
          spellCheck={false}
        />
        <span className="field-hint">Dipakai untuk login.</span>
      </div>
      <button className="btn btn-navy" type="submit" disabled={pending}>
        {pending ? 'Menyimpan...' : 'Simpan profil'}
      </button>
    </form>
  )
}
