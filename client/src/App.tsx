import { useEffect, useState } from 'react'

type Health = {
  status: string
  time: string
}

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<Health>
      })
      .then(setHealth)
      .catch((err: Error) => setError(err.message))
  }, [])

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <h1 className="text-3xl font-bold">Okumi</h1>
        <p className="mt-1 text-slate-400">Plataforma de archivos en la nube</p>

        <div className="mt-6 rounded-lg bg-slate-800 p-4 font-mono text-sm">
          {error && <p className="text-red-400">API sin respuesta: {error}</p>}
          {!error && !health && <p className="text-slate-400">Conectando con la API...</p>}
          {health && (
            <>
              <p className="text-emerald-400">API: {health.status}</p>
              <p className="text-slate-400">{health.time}</p>
            </>
          )}
        </div>
      </div>
    </main>
  )
}

export default App
