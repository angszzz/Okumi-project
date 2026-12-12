import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { IconoCerrar } from './Iconos'

type PropsDialogo = {
  titulo: string
  alCerrar: () => void
  children: ReactNode
  ancho?: string
}

export function Dialogo({ titulo, alCerrar, children, ancho = 'max-w-md' }: PropsDialogo) {
  useEffect(() => {
    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') alCerrar()
    }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [alCerrar])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={alCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`w-full ${ancho} rounded-t-2xl border border-slate-800 bg-slate-900 shadow-2xl sm:rounded-2xl`}
        onMouseDown={(evento) => evento.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="truncate font-semibold">{titulo}</h2>
          <button onClick={alCerrar} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100" aria-label="Cerrar">
            <IconoCerrar className="size-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

type PropsDialogoNombre = {
  titulo: string
  valorInicial?: string
  textoBoton: string
  validar: (valor: string) => string | null
  alGuardar: (valor: string) => Promise<void>
  alCerrar: () => void
}

export function DialogoNombre({ titulo, valorInicial = '', textoBoton, validar, alGuardar, alCerrar }: PropsDialogoNombre) {
  const [valor, setValor] = useState(valorInicial)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const campo = entrada.current
    if (!campo) return
    campo.focus()
    const punto = valorInicial.lastIndexOf('.')
    campo.setSelectionRange(0, punto > 0 ? punto : valorInicial.length)
  }, [valorInicial])

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    const problema = validar(valor)
    if (problema) {
      setError(problema)
      return
    }
    setGuardando(true)
    try {
      await alGuardar(valor.trim())
      alCerrar()
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : 'No se pudo guardar')
      setGuardando(false)
    }
  }

  return (
    <Dialogo titulo={titulo} alCerrar={alCerrar}>
      <form onSubmit={enviar} noValidate>
        <input
          ref={entrada}
          value={valor}
          onChange={(evento) => {
            setValor(evento.target.value)
            setError(null)
          }}
          aria-label="Nombre"
          className={`w-full rounded-lg border bg-slate-950 px-3 py-2.5 outline-none focus:ring-2 ${
            error ? 'border-red-500/70 focus:ring-red-500/30' : 'border-slate-700 focus:border-sky-500 focus:ring-sky-500/30'
          }`}
        />
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={alCerrar} className="boton-secundario">Cancelar</button>
          <button type="submit" disabled={guardando} className="boton-primario">{guardando ? 'Guardando...' : textoBoton}</button>
        </div>
      </form>
    </Dialogo>
  )
}

type PropsDialogoConfirmar = {
  titulo: string
  mensaje: ReactNode
  textoBoton: string
  alConfirmar: () => Promise<void>
  alCerrar: () => void
}

export function DialogoConfirmar({ titulo, mensaje, textoBoton, alConfirmar, alCerrar }: PropsDialogoConfirmar) {
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirmar = async () => {
    setProcesando(true)
    try {
      await alConfirmar()
      alCerrar()
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : 'No se pudo completar')
      setProcesando(false)
    }
  }

  return (
    <Dialogo titulo={titulo} alCerrar={alCerrar}>
      <div className="text-slate-300">{mensaje}</div>
      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button onClick={alCerrar} className="boton-secundario">Cancelar</button>
        <button onClick={confirmar} disabled={procesando} className="boton-peligro">{procesando ? 'Eliminando...' : textoBoton}</button>
      </div>
    </Dialogo>
  )
}
