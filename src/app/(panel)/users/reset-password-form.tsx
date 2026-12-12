'use client'

import { useActionState } from 'react'
import { resetUserPasswordAction, type UserState } from '@/lib/actions/users'

const initialState: UserState = {}

export function ResetPasswordForm({ userId, username }: { userId: string; username: string }) {
  const [state, formAction, pending] = useActionState(resetUserPasswordAction, initialState)

  return (
    <form action={formAction} className="mt-1">
      <input type="hidden" name="userId" value={userId} />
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
      <button className="btn btn-ghost btn-sm" type="submit" disabled={pending} aria-busy={pending}>
        {pending ? 'Mereset...' : `Reset password ${username}`}
      </button>
    </form>
  )
}
