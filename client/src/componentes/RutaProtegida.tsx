import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../contexto/AuthContext'

export function RutaProtegida() {
  const { usuario, cargando } = useAuth()
  if (cargando) return <PantallaCarga />
  if (!usuario) return <Navigate to="/login" replace />
  return <Outlet />
}

export function RutaInvitado() {
  const { usuario, cargando } = useAuth()
  if (cargando) return <PantallaCarga />
  if (usuario) return <Navigate to="/" replace />
  return <Outlet />
}

function PantallaCarga() {
  return (
    <div className="grid min-h-screen place-items-center text-slate-400">
      <div className="size-8 animate-spin rounded-full border-2 border-slate-700 border-t-sky-500" />
    </div>
  )
}
