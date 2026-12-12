import type { Archivo } from '../../lib/api'

export function EstadoProceso({ archivo }: { archivo: Archivo }) {
  if (archivo.estado === 'LISTO') return null

  if (archivo.estado === 'ERROR') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-300" title={archivo.errorProceso ?? undefined}>
        Error al procesar
      </span>
    )
  }

  const procesando = archivo.estado === 'PROCESANDO'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs ${procesando ? 'bg-sky-500/15 text-sky-300' : 'bg-slate-500/15 text-slate-300'}`}>
      <span className={`size-2.5 rounded-full border-2 ${procesando ? 'animate-spin border-sky-300/30 border-t-sky-300' : 'border-slate-400'}`} />
      {procesando ? 'Procesando' : 'En cola'}
    </span>
  )
}
