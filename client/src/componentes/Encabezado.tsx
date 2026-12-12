import { Link, NavLink } from 'react-router'
import { useAuth } from '../contexto/AuthContext'
import { formatearBytes } from '../lib/formato'
import { IconoSalir } from './Iconos'
import { Logo } from './Logo'

export function Encabezado({ alIrInicio }: { alIrInicio?: () => void }) {
  const { usuario, uso, cerrarSesion } = useAuth()
  const porcentajeUso = uso ? Math.min(100, (uso.usadoBytes / uso.cuotaBytes) * 100) : 0

  const pestana = ({ isActive }: { isActive: boolean }) =>
    `border-b-2 px-1 pb-3 text-sm font-medium transition ${
      isActive ? 'border-sky-500 text-slate-100' : 'border-transparent text-slate-400 hover:text-slate-200'
    }`

  return (
    <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" onClick={alIrInicio}><Logo /></Link>
        <div className="flex items-center gap-3 sm:gap-5">
          {uso && (
            <div className="hidden w-56 sm:block" title={`${formatearBytes(uso.usadoBytes)} de ${formatearBytes(uso.cuotaBytes)}`}>
              <div className="flex justify-between gap-3 text-xs whitespace-nowrap text-slate-400">
                <span>Almacenamiento</span>
                <span>{formatearBytes(uso.usadoBytes)} / {formatearBytes(uso.cuotaBytes)}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div className={`h-full ${porcentajeUso > 90 ? 'bg-red-500' : 'bg-sky-500'}`} style={{ width: `${Math.max(porcentajeUso, 1)}%` }} />
              </div>
            </div>
          )}
          <div className="hidden text-right md:block">
            <p className="text-sm font-medium">{usuario?.nombre}</p>
            <p className="text-xs text-slate-400">{usuario?.correo}</p>
          </div>
          <button onClick={cerrarSesion} className="boton-icono" title="Cerrar sesión" aria-label="Cerrar sesión">
            <IconoSalir className="size-5" />
          </button>
        </div>
      </div>
      <nav className="mx-auto flex max-w-6xl gap-6 px-4" aria-label="Secciones">
        <NavLink to="/" end className={pestana} onClick={alIrInicio}>Mis archivos</NavLink>
        <NavLink to="/compartidos" className={pestana}>Compartidos conmigo</NavLink>
        {usuario?.rol === 'ADMIN' && <NavLink to="/admin" className={pestana}>Administración</NavLink>}
      </nav>
    </header>
  )
}
