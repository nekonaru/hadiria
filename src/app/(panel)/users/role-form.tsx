'use client'

import { useOptimistic, useTransition } from 'react'
import { setUserRoleAction } from '@/lib/actions/users'
import type { Role } from '@/lib/db/types'

export function RoleForm({
  userId,
  username,
  role,
}: {
  userId: string
  username: string
  role: Role
}) {
  const [optimisticRole, setOptimisticRole] = useOptimistic(role, (_current, next: Role) => next)
  const [, startTransition] = useTransition()

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          setOptimisticRole(formData.get('role') === 'admin' ? 'admin' : 'panitia')
          await setUserRoleAction(formData)
        })
      }}
      className="row"
      style={{ gap: 4 }}
    >
      <input type="hidden" name="userId" value={userId} />
      <select
        className="select"
        name="role"
        value={optimisticRole}
        onChange={(event) => {
          startTransition(() => setOptimisticRole(event.target.value as Role))
        }}
        style={{ maxWidth: 120 }}
        aria-label={`Peran ${username}`}
      >
        <option value="panitia">Panitia</option>
        <option value="admin">Admin</option>
      </select>
      <button className="btn btn-ghost btn-sm" type="submit">
        Simpan
      </button>
    </form>
  )
}
