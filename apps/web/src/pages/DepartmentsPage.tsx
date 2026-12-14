import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import Modal from '../components/Modal'

type Department = {
  id: number
  name: string
  description: string | null
  createdAt: string
}

const columns: Column<Department>[] = [
  { key: 'name', header: 'Name', value: (d) => d.name },
  { key: 'description', header: 'Description', value: (d) => d.description ?? '' },
  {
    key: 'created',
    header: 'Created',
    value: (d) => d.createdAt,
    render: (d) => new Date(d.createdAt).toLocaleDateString(),
  },
]

export default function DepartmentsPage() {
  const { api, can } = useAuth()
  const [departments, setDepartments] = useState<Department[]>([])
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  async function load() {
    const res = await api('/departments')
    if (res.ok) setDepartments(await res.json())
  }

  useEffect(() => {
    load()
  }, [])

  async function add(e: FormEvent) {
    e.preventDefault()
    setError('')
    const res = await api('/departments', {
      method: 'POST',
      body: JSON.stringify({ name, description: description || undefined }),
    })
    if (res.ok) {
      setName('')
      setDescription('')
      setOpen(false)
      load()
    } else {
      setError('Could not add the department (it may already exist)')
    }
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Departments</h2>
        {can('departments.write') && (
          <button
            onClick={() => setOpen(true)}
            className="rounded bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-700"
          >
            Add department
          </button>
        )}
      </div>

      <div className="mt-4">
        <DataTable
          rows={departments}
          columns={columns}
          rowKey={(d) => d.id}
          searchPlaceholder="Search departments..."
        />
      </div>

      {open && (
        <Modal title="New department" onClose={() => setOpen(false)}>
          <form onSubmit={add}>
            <label className="block text-sm font-medium">Name</label>
            <input
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <label className="mt-4 block text-sm font-medium">Description</label>
            <input
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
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