import { useEffect, useState } from 'react'
import { descargarArchivo, obtenerBlob } from '../../lib/api'
import type { Archivo } from '../../lib/api'
import { formatearBytes, tipoVisual } from '../../lib/formato'
import { Dialogo } from '../Dialogo'
import { IconoDescargar } from '../Iconos'

export function VistaPrevia({ archivo, alCerrar }: { archivo: Archivo; alCerrar: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [texto, setTexto] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const tipo = tipoVisual(archivo.tipoMime)

  useEffect(() => {
    let urlCreada: string | null = null
    let activo = true
    obtenerBlob(`/archivos/${archivo.id}/vista`)
      .then(async (blob) => {
        if (!activo) return
        if (tipo === 'texto') {
          setTexto(await blob.text())
        } else {
          urlCreada = URL.createObjectURL(blob)
          setUrl(urlCreada)
        }
      })
      .catch((excepcion: Error) => setError(excepcion.message))
    return () => {
      activo = false
      if (urlCreada) URL.revokeObjectURL(urlCreada)
    }
  }, [archivo.id, tipo])

  return (
    <Dialogo titulo={archivo.nombre} alCerrar={alCerrar} ancho="max-w-4xl">
      <div className="grid min-h-64 place-items-center overflow-hidden rounded-lg bg-slate-950">
        {error && <p className="p-6 text-red-400">{error}</p>}
        {!error && !url && texto === null && <div className="size-8 animate-spin rounded-full border-2 border-slate-700 border-t-sky-500" />}
        {url && tipo === 'imagen' && <img src={url} alt={archivo.nombre} className="max-h-[70vh] max-w-full object-contain" />}
        {url && tipo === 'pdf' && <iframe src={url} title={archivo.nombre} className="h-[70vh] w-full bg-white" />}
        {texto !== null && (
          <pre className="max-h-[70vh] w-full overflow-auto p-4 text-left font-mono text-sm whitespace-pre-wrap text-slate-200">{texto}</pre>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-sm text-slate-400">{formatearBytes(archivo.tamanoBytes)}</span>
        <button className="boton-primario" onClick={() => descargarArchivo(archivo).catch((e: Error) => setError(e.message))}>
          <IconoDescargar className="size-4" /> Descargar
        </button>
      </div>
    </Dialogo>
  )
}
