'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { Spinner } from '@/components/spinner'
import { loginAction, type AuthState } from '@/lib/actions/auth'

const initialState: AuthState = {}

const USERNAME_KEY = 'hadiria:username'

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState)
  const [showPassword, setShowPassword] = useState(false)
  const usernameRef = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(USERNAME_KEY)
      if (saved && usernameRef.current && !usernameRef.current.value) {
        usernameRef.current.value = saved
      }
    } catch {
      // Storage can be disabled.
    }
  }, [])

  useEffect(() => {
    if (state.error) errorRef.current?.focus()
  }, [state.error])

  function rememberUsername(): void {
    try {
      const value = usernameRef.current?.value.trim() ?? ''
      if (value) localStorage.setItem(USERNAME_KEY, value)
    } catch {
      // Storage can be full or disabled.
    }
  }

  return (
    <form action={formAction} onSubmit={rememberUsername}>
      <h2 className="mt-0">Masuk sebagai panitia</h2>
      {state.error ? (
        <div className="alert alert-error" role="alert" tabIndex={-1} ref={errorRef}>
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
          ref={usernameRef}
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
      <button className="btn btn-primary btn-block" type="submit" disabled={pending} aria-busy={pending}>
        {pending ? (
          <>
            <Spinner /> Memeriksa...
          </>
        ) : (
          'Masuk'
        )}
      </button>
    </form>
  )
}
