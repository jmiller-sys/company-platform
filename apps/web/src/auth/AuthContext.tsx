import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

const API = 'http://localhost:3000'

export type User = {
  id: number
  email: string
  role: string
  permissions: string[]
}

type AuthState = {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  can: (permission: string) => boolean
  api: (path: string, init?: RequestInit) => Promise<Response>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const token = useRef('')

  async function refresh(): Promise<boolean> {
    try {
      const res = await fetch(`${API}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      })
      if (!res.ok) return false
      const data = await res.json()
      token.current = data.accessToken
      setUser(data.user)
      return true
    } catch {
      return false
    }
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false))
  }, [])

  async function login(email: string, password: string) {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok) return false
    const data = await res.json()
    token.current = data.accessToken
    setUser(data.user)
    return true
  }

  async function logout() {
    await fetch(`${API}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {})
    token.current = ''
    setUser(null)
  }

  const can = (permission: string) =>
    user?.permissions.includes(permission) ?? false

  const api = async (path: string, init: RequestInit = {}) => {
    const send = () =>
      fetch(`${API}${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token.current}`,
        },
      })
    let res = await send()
    if (res.status === 401 && (await refresh())) res = await send()
    return res
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, can, api }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}