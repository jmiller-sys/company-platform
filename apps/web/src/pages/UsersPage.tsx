import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import Modal from '../components/Modal'

type UserRow = {
  id: number
  email: string
  isActive: boolean
  createdAt: string
  role: { id: number; name: string }
  employee: {
    firstName: string
    lastName: string
    jobTitle: string | null
    department: { id: number; name: string } | null
  } | null
}

type Role = { id: number; name: string }
type Department = { id: number; name: string }

const inputClass = 'mt-1 w-full rounded border border-slate-300 px-3 py-2'

export default function UsersPage() {
  const { api, can } = useAuth()
  const [users, setUsers] = useState<UserRow[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const [pageError, setPageError] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [roleId, setRoleId] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [departmentId, setDepartmentId] = useState('')

  async function load() {
    const res = await api('/users')
    if (res.ok) setUsers(await res.json())
  }

  async function loadOptions() {
    const r = await api('/users/roles')
    if (r.ok) setRoles(await r.json())
    const d = await api('/departments')
    if (d.ok) setDepartments(await d.json())
  }

  useEffect(() => {
    load()
    loadOptions()
  }, [])

  async function update(u: UserRow, changes: { isActive?: boolean; roleId?: number }) {
    setPageError('')
    const res = await api('/users/' + u.id, {
      method: 'PATCH',
      body: JSON.stringify(changes),
    })
    if (res.ok) {
      load()
      return
    }
    let message = 'The change could not be saved'
    try {
      const body = await res.json()
      if (typeof body.message === 'string') message = body.message
    } catch {
      // keep the default message
    }
    setPageError(message)
    load()
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    setError('')
    const res = await api('/users', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        roleId: Number(roleId),
        firstName,
        lastName,
        jobTitle: jobTitle || undefined,
        departmentId: departmentId ? Number(departmentId) : undefined,
      }),
    })
    if (res.ok) {
      setEmail('')
      setPassword('')
      setRoleId('')
      setFirstName('')
      setLastName('')
      setJobTitle('')
      setDepartmentId('')
      setOpen(false)
      load()
    } else if (res.status === 409) {
      setError('A user with this email already exists')
    } else {
      setError('Could not add the user. Check the email, and use a password of at least 10 characters.')
    }
  }

  const columns: Column<UserRow>[] = [
    {
      key: 'name',
      header: 'Name',
      value: (u) => (u.employee ? u.employee.firstName + ' ' + u.employee.lastName : ''),
    },
    { key: 'email', header: 'Email', value: (u) => u.email },
    {
      key: 'role',
      header: 'Role',
      value: (u) => u.role.name,
      render: (u) =>
        can('users.write') ? (
          <select
            className="rounded border border-slate-300 px-2 py-1 text-sm"
            value={u.role.id}
            onChange={(e) => update(u, { roleId: Number(e.target.value) })}
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        ) : (
          u.role.name
        ),
    },
    {
      key: 'department',
      header: 'Department',
      value: (u) => u.employee?.department?.name ?? '',
    },
    { key: 'jobTitle', header: 'Position', value: (u) => u.employee?.jobTitle ?? '' },
    {
      key: 'status',
      header: 'Status',
      value: (u) => (u.isActive ? 'Active' : 'Inactive'),
    },
  ]

  if (can('users.write')) {
    columns.push({
      key: 'actions',
      header: '',
      value: () => '',
      render: (u) => (
        <button
          onClick={() => update(u, { isActive: !u.isActive })}
          className="rounded border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100"
        >
          {u.isActive ? 'Deactivate' : 'Activate'}
        </button>
      ),
    })
  }

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Users</h2>
        {can('users.write') && (
          <button
            onClick={() => setOpen(true)}
            className="rounded bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-700"
          >
            Add user
          </button>
        )}
      </div>

      {pageError && (
        <p className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {pageError}
        </p>
      )}

      <div className="mt-4">
        <DataTable
          rows={users}
          columns={columns}
          rowKey={(u) => u.id}
          searchPlaceholder="Search users..."
        />
      </div>

      {open && (
        <Modal title="New user" onClose={() => setOpen(false)}>
          <form onSubmit={add}>
            <label className="block text-sm font-medium">First name</label>
            <input className={inputClass} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            <label className="mt-4 block text-sm font-medium">Last name</label>
            <input className={inputClass} value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            <label className="mt-4 block text-sm font-medium">Email</label>
            <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label className="mt-4 block text-sm font-medium">Password (at least 10 characters)</label>
            <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={10} />
            <label className="mt-4 block text-sm font-medium">Role</label>
            <select className={inputClass} value={roleId} onChange={(e) => setRoleId(e.target.value)} required>
              <option value="">Choose a role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <label className="mt-4 block text-sm font-medium">Department</label>
            <select className={inputClass} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">None</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <label className="mt-4 block text-sm font-medium">Position</label>
            <input className={inputClass} value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button className="mt-6 w-full rounded bg-slate-900 px-4 py-2 text-white hover:bg-slate-700">
              Save
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}