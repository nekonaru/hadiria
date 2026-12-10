'use client'

import { useState } from 'react'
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
  const [value, setValue] = useState<Role>(role)
  const [lastRole, setLastRole] = useState<Role>(role)

  // After the server action refreshes the page, follow the stored role.
  // Adjusting state during render is the documented alternative to an effect.
  if (role !== lastRole) {
    setLastRole(role)
    setValue(role)
  }

  return (
    <form action={setUserRoleAction} className="row" style={{ gap: 4 }}>
      <input type="hidden" name="userId" value={userId} />
      <select
        className="select"
        name="role"
        value={value}
        onChange={(event) => setValue(event.target.value as Role)}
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
