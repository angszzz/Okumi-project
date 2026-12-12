import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { IconoMasOpciones } from './Iconos'

export type OpcionMenu = { texto: string; icono: ReactNode; alElegir: () => void; peligro?: boolean }

export function MenuAcciones({ opciones, etiqueta }: { opciones: OpcionMenu[]; etiqueta: string }) {
  const [abierto, setAbierto] = useState(false)
  const contenedor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return
    const alHacerClic = (evento: MouseEvent) => {
      if (!contenedor.current?.contains(evento.target as Node)) setAbierto(false)
    }
    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('mousedown', alHacerClic)
    document.addEventListener('keydown', alPresionar)
    return () => {
      document.removeEventListener('mousedown', alHacerClic)
      document.removeEventListener('keydown', alPresionar)
    }
  }, [abierto])

  return (
    <div ref={contenedor} className="relative">
      <button
        className="boton-icono"
        onClick={() => setAbierto(!abierto)}
        aria-label={etiqueta}
        aria-haspopup="menu"
        aria-expanded={abierto}
        title="Más opciones"
      >
        <IconoMasOpciones className="size-4" />
      </button>
      {abierto && (
        <div role="menu" className="absolute top-full right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-slate-700 bg-slate-900 py-1 shadow-xl">
          {opciones.map((opcion) => (
            <button
              key={opcion.texto}
              role="menuitem"
              onClick={() => {
                setAbierto(false)
                opcion.alElegir()
              }}
              className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-slate-800 ${opcion.peligro ? 'text-red-400' : 'text-slate-200'}`}
            >
              {opcion.icono}
              {opcion.texto}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
