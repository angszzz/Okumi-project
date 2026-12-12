import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { solicitar, urlEnlacePublico } from '../../lib/api'
import type { AccesoArchivo, Archivo, RegistroDescarga } from '../../lib/api'
import { formatearFecha, formatearFechaHora, tiempoRestante } from '../../lib/formato'
import { Dialogo } from '../Dialogo'
import { IconoBasura, IconoCopiar, IconoDescargar, IconoEnlace, IconoUsuarios } from '../Iconos'

const duraciones = [
  { horas: 1, texto: '1 hora' },
  { horas: 24, texto: '1 día' },
  { horas: 168, texto: '7 días' },
  { horas: 720, texto: '30 días' },
]

const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function DialogoCompartir({ archivo, alCerrar }: { archivo: Archivo; alCerrar: () => void }) {
  const [acceso, setAcceso] = useState<AccesoArchivo | null>(null)
  const [historial, setHistorial] = useState<RegistroDescarga[]>([])
  const [correo, setCorreo] = useState('')
  const [duracion, setDuracion] = useState(24)
  const [error, setError] = useState<string | null>(null)
  const [copiado, setCopiado] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const base = `/archivos/${archivo.id}`

  useEffect(() => {
    solicitar<AccesoArchivo>(`${base}/compartir`)
      .then(setAcceso)
      .catch((excepcion: Error) => setError(excepcion.message))
    solicitar<RegistroDescarga[]>(`${base}/historial`).then(setHistorial).catch(() => setHistorial([]))
  }, [base])

  const ejecutar = async (accion: () => Promise<AccesoArchivo>) => {
    setOcupado(true)
    setError(null)
    try {
      setAcceso(await accion())
      return true
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : 'No se pudo completar')
      return false
    } finally {
      setOcupado(false)
    }
  }

  const compartir = async (evento: FormEvent) => {
    evento.preventDefault()
    if (!formatoCorreo.test(correo.trim())) {
      setError('Escribe un correo válido')
      return
    }
    const exito = await ejecutar(() =>
      solicitar(`${base}/compartir`, { method: 'POST', body: JSON.stringify({ correo: correo.trim() }) }),
    )
    if (exito) setCorreo('')
  }

  const copiar = async (token: string) => {
    try {
      await navigator.clipboard.writeText(urlEnlacePublico(token))
      setCopiado(token)
      setTimeout(() => setCopiado(null), 2000)
    } catch {
      setError('No se pudo copiar; selecciona el enlace y cópialo a mano')
    }
  }

  return (
    <Dialogo titulo={`Compartir "${archivo.nombre}"`} alCerrar={alCerrar} ancho="max-w-lg">
      {error && <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      <section>
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <IconoUsuarios className="size-4" /> Personas con acceso
        </h3>
        <form onSubmit={compartir} noValidate className="mt-3 flex gap-2">
          <input
            value={correo}
            onChange={(evento) => setCorreo(evento.target.value)}
            type="email"
            placeholder="Correo de la persona"
            aria-label="Correo de la persona"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30"
          />
          <button type="submit" disabled={ocupado} className="boton-primario">Compartir</button>
        </form>
        <ul className="mt-3 space-y-1">
          {acceso?.personas.length === 0 && <li className="text-sm text-slate-500">Solo tú tienes acceso.</li>}
          {acceso?.personas.map((persona) => (
            <li key={persona.id} className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-800/50">
              <div className="min-w-0">
                <p className="truncate text-sm">{persona.nombre}</p>
                <p className="truncate text-xs text-slate-500">{persona.correo}</p>
              </div>
              <button
                disabled={ocupado}
                onClick={() => ejecutar(() => solicitar(`${base}/compartir/${persona.id}`, { method: 'DELETE' }))}
                className="text-sm text-slate-400 hover:text-red-400"
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 border-t border-slate-800 pt-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <IconoEnlace className="size-4" /> Enlaces públicos
        </h3>
        <p className="mt-1 text-xs text-slate-500">Cualquiera con el enlace puede ver y descargar el archivo hasta que expire.</p>
        <div className="mt-3 flex gap-2">
          <select
            value={duracion}
            onChange={(evento) => setDuracion(Number(evento.target.value))}
            aria-label="Duración del enlace"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-sky-500"
          >
            {duraciones.map((opcion) => <option key={opcion.horas} value={opcion.horas}>Válido por {opcion.texto}</option>)}
          </select>
          <button
            disabled={ocupado}
            onClick={() => ejecutar(() => solicitar(`${base}/enlaces`, { method: 'POST', body: JSON.stringify({ duracionHoras: duracion }) }))}
            className="boton-secundario"
          >
            Crear enlace
          </button>
        </div>
        <ul className="mt-3 space-y-2">
          {acceso?.enlaces.map((enlace) => (
            <li key={enlace.id} className={`rounded-lg border px-3 py-2.5 ${enlace.vigente ? 'border-slate-700' : 'border-slate-800 opacity-60'}`}>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate text-xs text-sky-300">{urlEnlacePublico(enlace.token)}</code>
                {enlace.vigente && (
                  <button onClick={() => copiar(enlace.token)} className="boton-icono" title="Copiar enlace" aria-label="Copiar enlace">
                    <IconoCopiar className="size-4" />
                  </button>
                )}
                <button
                  disabled={ocupado}
                  onClick={() => ejecutar(() => solicitar(`${base}/enlaces/${enlace.id}`, { method: 'DELETE' }))}
                  className="boton-icono hover:text-red-400"
                  title="Eliminar enlace"
                  aria-label="Eliminar enlace"
                >
                  <IconoBasura className="size-4" />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {copiado === enlace.token ? <span className="text-emerald-400">Copiado al portapapeles</span> : tiempoRestante(enlace.expiraEn)}
                {' · '}{enlace.descargas} {enlace.descargas === 1 ? 'descarga' : 'descargas'} · creado {formatearFecha(enlace.creadoEn)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 border-t border-slate-800 pt-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <IconoDescargar className="size-4" /> Historial de descargas
        </h3>
        {historial.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Nadie ha descargado este archivo todavía.</p>
        ) : (
          <ul className="mt-2 max-h-40 space-y-1 overflow-auto text-sm">
            {historial.map((registro) => (
              <li key={registro.id} className="flex justify-between gap-3 px-2 py-1">
                <span className="truncate text-slate-300">
                  {registro.publica ? 'Alguien con el enlace público' : (registro.usuario?.nombre ?? 'Usuario eliminado')}
                </span>
                <span className="shrink-0 text-slate-500">{formatearFechaHora(registro.fecha)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Dialogo>
  )
}
