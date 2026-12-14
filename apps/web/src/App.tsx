import { useEffect, useState } from 'react'

export default function App() {
  const [status, setStatus] = useState('checking...')

  useEffect(() => {
    fetch('http://localhost:3000/health')
      .then((r) => r.json())
      .then((d) => setStatus(`API: ${d.status}, database: ${d.database}`))
      .catch(() => setStatus('Cannot reach the API'))
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="rounded-xl bg-white p-8 shadow">
        <h1 className="text-2xl font-bold">Company Platform</h1>
        <p className="mt-2 text-slate-600">{status}</p>
      </div>
    </div>
  )
}