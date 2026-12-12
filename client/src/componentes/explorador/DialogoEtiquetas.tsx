import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { solicitar } from '../../lib/api'
import type { Archivo, EtiquetaResumen } from '../../lib/api'
import { Dialogo } from '../Dialogo'
import { IconoCerrar } from '../Iconos'

const formatoEtiqueta = /^[\p{L}\p{N} _-]+$/u

export function DialogoEtiquetas({ archivo, alCerrar, alGuardar }: { archivo: Archivo; alCerrar: () => void; alGuardar: () => void }) {
  const [etiquetas, setEtiquetas] = useState(archivo.etiquetas)
  const [texto, setTexto] = useState('')
  const [existentes, setExistentes] = useState<EtiquetaResumen[]>([])
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    solicitar<EtiquetaResumen[]>('/archivos/etiquetas').then(setExistentes).catch(() => setExistentes([]))
  }, [])

  const agregar = (valor: string) => {
    const limpia = valor.trim().toLowerCase()
    if (!limpia) return
    if (limpia.length > 30) return setError('Cada etiqueta puede tener máximo 30 caracteres')
    if (!formatoEtiqueta.test(limpia)) return setError('Solo letras, números, espacios, guiones y guiones bajos')
    if (etiquetas.includes(limpia)) return setTexto('')
    if (etiquetas.length >= 10) return setError('Máximo 10 etiquetas por archivo')
    setEtiquetas([...etiquetas, limpia])
    setTexto('')
    setError(null)
  }

  const alPresionar = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key === 'Enter' || evento.key === ',') {
      evento.preventDefault()
      agregar(texto)
    } else if (evento.key === 'Backspace' && !texto && etiquetas.length > 0) {
      setEtiquetas(etiquetas.slice(0, -1))
    }
  }

  const guardar = async () => {
    setGuardando(true)
    try {
      const finales = texto.trim() ? [...new Set([...etiquetas, texto.trim().toLowerCase()])] : etiquetas
      await solicitar(`/archivos/${archivo.id}/etiquetas`, { method: 'PUT', body: JSON.stringify({ etiquetas: finales }) })
      alGuardar()
      alCerrar()
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : 'No se pudieron guardar las etiquetas')
      setGuardando(false)
    }
  }

  const sugerencias = existentes.filter((etiqueta) => !etiquetas.includes(etiqueta.nombre) && etiqueta.nombre.includes(texto.trim().toLowerCase()))

  return (
    <Dialogo titulo={`Etiquetas de "${archivo.nombre}"`} alCerrar={alCerrar}>
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/30">
        {etiquetas.map((etiqueta) => (
          <span key={etiqueta} className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 py-0.5 pr-1 pl-2.5 text-sm text-sky-200">
            {etiqueta}
            <button onClick={() => setEtiquetas(etiquetas.filter((otra) => otra !== etiqueta))} className="rounded-full p-0.5 hover:bg-sky-500/30" aria-label={`Quitar ${etiqueta}`}>
              <IconoCerrar className="size-3" />
            </button>
          </span>
        ))}
        <input
          autoFocus
          value={texto}
          onChange={(evento) => {
            setTexto(evento.target.value)
            setError(null)
          }}
          onKeyDown={alPresionar}
          placeholder={etiquetas.length === 0 ? 'Escribe y presiona Enter' : ''}
          aria-label="Nueva etiqueta"
          className="min-w-24 flex-1 bg-transparent px-1 py-1 outline-none"
        />
      </div>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      {sugerencias.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-slate-500">Tus etiquetas</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {sugerencias.slice(0, 12).map((etiqueta) => (
              <button key={etiqueta.nombre} onClick={() => agregar(etiqueta.nombre)} className="rounded-full border border-slate-700 px-2.5 py-0.5 text-sm text-slate-300 hover:border-sky-500 hover:text-sky-200">
                + {etiqueta.nombre}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button onClick={alCerrar} className="boton-secundario">Cancelar</button>
        <button onClick={guardar} disabled={guardando} className="boton-primario">{guardando ? 'Guardando...' : 'Guardar'}</button>
      </div>
    </Dialogo>
  )
}
