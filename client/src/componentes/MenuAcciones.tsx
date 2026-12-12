import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconoMasOpciones } from './Iconos'

export type OpcionMenu = { texto: string; icono: ReactNode; alElegir: () => void; peligro?: boolean }

type Posicion = { top: number; right: number; haciaArriba: boolean }

const ALTO_OPCION = 36
const MARGEN = 4

export function MenuAcciones({ opciones, etiqueta }: { opciones: OpcionMenu[]; etiqueta: string }) {
  const [posicion, setPosicion] = useState<Posicion | null>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  const abrir = () => {
    const rect = boton.current?.getBoundingClientRect()
    if (!rect) return
    const altoMenu = opciones.length * ALTO_OPCION + 8
    const haciaArriba = window.innerHeight - rect.bottom < altoMenu + MARGEN * 2 && rect.top > altoMenu
    setPosicion({
      top: haciaArriba ? rect.top - altoMenu - MARGEN : rect.bottom + MARGEN,
      right: window.innerWidth - rect.right,
      haciaArriba,
    })
  }

  useEffect(() => {
    if (!posicion) return
    const cerrar = () => setPosicion(null)
    const alHacerClic = (evento: MouseEvent) => {
      const objetivo = evento.target as Node
      if (!menu.current?.contains(objetivo) && !boton.current?.contains(objetivo)) cerrar()
    }
    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') cerrar()
    }
    document.addEventListener('mousedown', alHacerClic)
    document.addEventListener('keydown', alPresionar)
    window.addEventListener('scroll', cerrar, true)
    window.addEventListener('resize', cerrar)
    return () => {
      document.removeEventListener('mousedown', alHacerClic)
      document.removeEventListener('keydown', alPresionar)
      window.removeEventListener('scroll', cerrar, true)
      window.removeEventListener('resize', cerrar)
    }
  }, [posicion])

  return (
    <>
      <button
        ref={boton}
        className="boton-icono"
        onClick={() => (posicion ? setPosicion(null) : abrir())}
        aria-label={etiqueta}
        aria-haspopup="menu"
        aria-expanded={posicion !== null}
        title="Más opciones"
      >
        <IconoMasOpciones className="size-4" />
      </button>
      {posicion &&
        createPortal(
          <div
            ref={menu}
            role="menu"
            style={{ top: posicion.top, right: posicion.right }}
            className="fixed z-40 w-44 overflow-hidden rounded-lg border border-slate-700 bg-slate-900 py-1 shadow-xl"
          >
            {opciones.map((opcion) => (
              <button
                key={opcion.texto}
                role="menuitem"
                onClick={() => {
                  setPosicion(null)
                  opcion.alElegir()
                }}
                className={`flex h-9 w-full items-center gap-2.5 px-3 text-left text-sm hover:bg-slate-800 ${opcion.peligro ? 'text-red-400' : 'text-slate-200'}`}
              >
                {opcion.icono}
                {opcion.texto}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}
