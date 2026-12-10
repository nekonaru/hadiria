'use client'

import { useActionState, useState } from 'react'
import { loginAction, type AuthState } from '@/lib/actions/auth'

const initialState: AuthState = {}

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState)
  const [showPassword, setShowPassword] = useState(false)

  return (
    <form action={formAction}>
      <h2 className="mt-0">Masuk sebagai panitia</h2>
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      <div className="field">
        <label className="label" htmlFor="username">
          Username
        </label>
        <input
          className="input"
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoFocus
        />
      </div>
      <div className="field">
        <label className="label" htmlFor="password">
          Password
        </label>
        <div className="input-row">
          <input
            className="input"
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
          />
          <button
            className="btn btn-ghost btn-sm"
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
          >
            {showPassword ? 'Sembunyikan' : 'Lihat'}
          </button>
        </div>
      </div>
      <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
        {pending ? 'Memeriksa...' : 'Masuk'}
      </button>
    </form>
  )
}
