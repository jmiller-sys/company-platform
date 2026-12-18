import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const menu = [
  { to: '/', label: 'Dashboard', permission: null, end: true },
  { to: '/departments', label: 'Departments', permission: 'departments.read', end: false },
  { to: '/users', label: 'Users', permission: 'users.read', end: false },
]

export default function Layout() {
  const { user, logout, can } = useAuth()

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="w-56 bg-slate-900 p-4 text-white">
        <h1 className="mb-6 text-lg font-bold">Company Platform</h1>
        <nav className="flex flex-col gap-1">
          {menu
            .filter((m) => !m.permission || can(m.permission))
            .map((m) => (
              <NavLink
                key={m.to}
                to={m.to}
                end={m.end}
                className={({ isActive }) =>
                  `rounded px-3 py-2 text-sm ${isActive ? 'bg-slate-700' : 'hover:bg-slate-800'}`
                }
              >
                {m.label}
              </NavLink>
            ))}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-end gap-4 bg-white px-8 py-4 shadow">
          <span className="text-sm text-slate-600">{user?.email}</span>
          <span className="rounded bg-slate-900 px-2 py-1 text-xs font-medium text-white">
            {user?.role}
          </span>
          <button onClick={logout} className="text-sm text-slate-600 underline">
            Sign out
          </button>
        </header>
        <main className="p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
