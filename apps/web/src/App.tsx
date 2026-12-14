import { useState } from 'react'

const API = 'http://localhost:3000'

type User = { id: number; email: string; role: string; permissions: string[] }
type Department = { id: number; name: string }

export default function App() {
  const [email, setEmail] = useState('admin@company.local')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [departments, setDepartments] = useState<Department[]>([])

  async function login(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        setError('Invalid email or password')
        return
      }
      const data = await res.json()
      setUser(data.user)
      const deps = await fetch(`${API}/departments`, {
        headers: { Authorization: `Bearer ${data.accessToken}` },
      })
      if (deps.ok) setDepartments(await deps.json())
    } catch {
      setError('Cannot reach the API')
    }
  }

  function logout() {
    setUser(null)
    setDepartments([])
    setPassword('')
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <form onSubmit={login} className="w-full max-w-sm rounded-xl bg-white p-8 shadow">
          <h1 className="text-2xl font-bold">Company Platform</h1>
          <p className="mt-1 text-slate-500">Sign in to continue</p>

          <label className="mt-6 block text-sm font-medium">Email</label>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label className="mt-4 block text-sm font-medium">Password</label>
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            className="mt-6 w-full rounded bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700"
          >
            Sign in
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="flex items-center justify-between bg-white px-8 py-4 shadow">
        <h1 className="text-xl font-bold">Company Platform</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-600">{user.email}</span>
          <span className="rounded bg-slate-900 px-2 py-1 text-xs font-medium text-white">
            {user.role}
          </span>
          <button onClick={logout} className="text-sm text-slate-600 underline">
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl p-8">
        <h2 className="text-lg font-semibold">Departments</h2>
        <ul className="mt-3 divide-y rounded-xl bg-white shadow">
          {departments.map((d) => (
            <li key={d.id} className="px-4 py-3">
              {d.name}
            </li>
          ))}
          {departments.length === 0 && (
            <li className="px-4 py-3 text-slate-500">You cannot see any departments.</li>
          )}
        </ul>

        <h2 className="mt-8 text-lg font-semibold">Your permissions</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {user.permissions.map((p) => (
            <span key={p} className="rounded bg-white px-2 py-1 text-xs shadow">
              {p}
            </span>
          ))}
        </div>
      </main>
    </div>
  )
}