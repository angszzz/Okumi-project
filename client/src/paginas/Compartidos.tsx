import { useEffect, useState } from 'react'
import { Encabezado } from '../componentes/Encabezado'
import { IconoDescargar, IconoUsuarios } from '../componentes/Iconos'
import { Miniatura } from '../componentes/explorador/Miniatura'
import { VistaPrevia } from '../componentes/explorador/VistaPrevia'
import { descargarArchivo, solicitar } from '../lib/api'
import type { Archivo, ArchivoCompartido } from '../lib/api'
import { formatearBytes, formatearFecha, tieneVistaPrevia } from '../lib/formato'

export function Compartidos() {
  const [archivos, setArchivos] = useState<ArchivoCompartido[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [vista, setVista] = useState<Archivo | null>(null)

  useEffect(() => {
    solicitar<ArchivoCompartido[]>('/compartidos')
      .then(setArchivos)
      .catch((excepcion: Error) => setError(excepcion.message))
  }, [])

  const abrir = (archivo: ArchivoCompartido) => {
    if (tieneVistaPrevia(archivo.tipoMime)) setVista(archivo)
    else descargarArchivo(archivo).catch((e: Error) => setError(e.message))
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Encabezado />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <p className="text-sm text-slate-400">Archivos que otras personas compartieron contigo. Puedes verlos y descargarlos.</p>

        <section className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/50">
          <div className="hidden grid-cols-[1fr_12rem_7rem_8rem_3rem] gap-4 border-b border-slate-800 px-4 py-2.5 text-xs font-medium tracking-wide text-slate-500 uppercase md:grid">
            <span>Nombre</span><span>Compartido por</span><span>Tamaño</span><span>Compartido</span><span />
          </div>

          {error && <p className="px-4 py-16 text-center text-red-400">{error}</p>}

          {!error && !archivos && (
            <div className="grid place-items-center py-20">
              <div className="size-8 animate-spin rounded-full border-2 border-slate-700 border-t-sky-500" />
            </div>
          )}

          {archivos?.length === 0 && (
            <div className="px-4 py-20 text-center text-slate-400">
              <IconoUsuarios className="mx-auto mb-3 size-10 text-slate-600" />
              Nadie ha compartido archivos contigo todavía.
            </div>
          )}

          {archivos && archivos.length > 0 && (
            <ul className="divide-y divide-slate-800">
              {archivos.map((archivo) => (
                <li key={archivo.id} className="grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 hover:bg-slate-800/40 md:grid-cols-[1fr_12rem_7rem_8rem_3rem]">
                  <button onClick={() => abrir(archivo)} className="flex min-w-0 items-center gap-3 text-left">
                    <Miniatura archivo={archivo} />
                    <span className="min-w-0">
                      <span className="block truncate">{archivo.nombre}</span>
                      <span className="block truncate text-xs text-slate-500 md:hidden">De {archivo.propietario.nombre} · {formatearBytes(archivo.tamanoBytes)}</span>
                    </span>
                  </button>
                  <span className="hidden min-w-0 md:block">
                    <span className="block truncate text-sm">{archivo.propietario.nombre}</span>
                    <span className="block truncate text-xs text-slate-500">{archivo.propietario.correo}</span>
                  </span>
                  <span className="hidden text-sm text-slate-400 md:block">{formatearBytes(archivo.tamanoBytes)}</span>
                  <span className="hidden text-sm text-slate-400 md:block">{formatearFecha(archivo.compartidoEn)}</span>
                  <button className="boton-icono justify-self-end" title="Descargar" aria-label={`Descargar ${archivo.nombre}`}
                    onClick={() => descargarArchivo(archivo).catch((e: Error) => setError(e.message))}>
                    <IconoDescargar className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      {vista && <VistaPrevia archivo={vista} alCerrar={() => setVista(null)} />}
    </div>
  )
}
