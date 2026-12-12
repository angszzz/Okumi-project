import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { IconoDescargar } from '../componentes/Iconos'
import { Logo } from '../componentes/Logo'
import { IconoTipo } from '../componentes/explorador/IconoTipo'
import { solicitar } from '../lib/api'
import type { ArchivoPublico } from '../lib/api'
import { formatearBytes, tiempoRestante, tipoVisual } from '../lib/formato'

export function EnlacePublico() {
  const { token = '' } = useParams()
  const [archivo, setArchivo] = useState<ArchivoPublico | null>(null)
  const [error, setError] = useState<string | null>(null)
  const ruta = `/api/publico/${encodeURIComponent(token)}`

  useEffect(() => {
    solicitar<ArchivoPublico>(`/publico/${encodeURIComponent(token)}`)
      .then(setArchivo)
      .catch((excepcion: Error) => setError(excepcion.message))
  }, [token])

  const tipo = archivo ? tipoVisual(archivo.tipoMime) : null

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_rgba(14,165,233,0.15),_transparent_60%)] p-4">
      <Link to="/" className="mb-8"><Logo grande /></Link>
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
        {error && (
          <div className="py-10 text-center">
            <p className="text-lg font-medium text-red-400">{error}</p>
            <p className="mt-2 text-sm text-slate-400">Pídele a quien te compartió el archivo que genere un enlace nuevo.</p>
          </div>
        )}

        {!error && !archivo && (
          <div className="grid place-items-center py-16">
            <div className="size-8 animate-spin rounded-full border-2 border-slate-700 border-t-sky-500" />
          </div>
        )}

        {archivo && (
          <>
            <div className="flex items-center gap-4">
              <IconoTipo mime={archivo.tipoMime} />
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold">{archivo.nombre}</h1>
                <p className="text-sm text-slate-400">
                  Compartido por {archivo.propietario} · {formatearBytes(archivo.tamanoBytes)} · {tiempoRestante(archivo.expiraEn)}
                </p>
              </div>
            </div>

            {archivo.tieneVista && (
              <div className="mt-5 grid max-h-[60vh] place-items-center overflow-hidden rounded-lg bg-slate-950">
                {tipo === 'imagen' && <img src={`${ruta}/vista`} alt={archivo.nombre} className="max-h-[60vh] max-w-full object-contain" />}
                {tipo === 'pdf' && <iframe src={`${ruta}/vista`} title={archivo.nombre} className="h-[60vh] w-full bg-white" />}
                {tipo === 'texto' && <iframe src={`${ruta}/vista`} title={archivo.nombre} className="h-64 w-full bg-white" />}
              </div>
            )}

            <a href={`${ruta}/descarga`} className="boton-primario mt-5 w-full">
              <IconoDescargar className="size-4" /> Descargar
            </a>
          </>
        )}
      </div>
    </main>
  )
}
