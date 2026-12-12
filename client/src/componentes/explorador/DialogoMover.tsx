import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { solicitar } from '../../lib/api'
import type { Archivo, CarpetaPlana } from '../../lib/api'
import { Dialogo } from '../Dialogo'
import { IconoCarpeta, IconoCasa } from '../Iconos'

export function DialogoMover({ archivo, alCerrar, alMover }: { archivo: Archivo; alCerrar: () => void; alMover: (destino: string) => void }) {
  const [carpetas, setCarpetas] = useState<CarpetaPlana[] | null>(null)
  const [destino, setDestino] = useState<string | null>(archivo.carpetaId)
  const [error, setError] = useState<string | null>(null)
  const [moviendo, setMoviendo] = useState(false)

  useEffect(() => {
    solicitar<CarpetaPlana[]>('/carpetas/todas').then(setCarpetas).catch((e: Error) => setError(e.message))
  }, [])

  const mover = async () => {
    setMoviendo(true)
    try {
      await solicitar(`/archivos/${archivo.id}/mover`, { method: 'PATCH', body: JSON.stringify({ carpetaId: destino }) })
      alMover(carpetas?.find((carpeta) => carpeta.id === destino)?.ruta ?? 'Mis archivos')
      alCerrar()
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : 'No se pudo mover')
      setMoviendo(false)
    }
  }

  const opcion = (id: string | null, texto: string, icono: ReactNode) => (
    <button
      key={id ?? 'raiz'}
      onClick={() => setDestino(id)}
      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm ${
        destino === id ? 'bg-sky-500/15 text-sky-200' : 'text-slate-300 hover:bg-slate-800'
      }`}
    >
      {icono}
      <span className="truncate">{texto}</span>
      {archivo.carpetaId === id && <span className="ml-auto shrink-0 text-xs text-slate-500">actual</span>}
    </button>
  )

  return (
    <Dialogo titulo={`Mover "${archivo.nombre}"`} alCerrar={alCerrar}>
      {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
      <div className="max-h-72 space-y-0.5 overflow-auto rounded-lg border border-slate-800 p-1">
        {opcion(null, 'Mis archivos', <IconoCasa className="size-4 shrink-0" />)}
        {!carpetas && <p className="px-3 py-2 text-sm text-slate-500">Cargando carpetas...</p>}
        {carpetas?.map((carpeta) => opcion(carpeta.id, carpeta.ruta, <IconoCarpeta className="size-4 shrink-0 text-sky-300" />))}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={alCerrar} className="boton-secundario">Cancelar</button>
        <button onClick={mover} disabled={moviendo || destino === archivo.carpetaId} className="boton-primario">
          {moviendo ? 'Moviendo...' : 'Mover aquí'}
        </button>
      </div>
    </Dialogo>
  )
}
