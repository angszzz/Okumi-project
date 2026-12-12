import type { SVGProps } from 'react'

type PropsIcono = SVGProps<SVGSVGElement>

function Base({ children, ...props }: PropsIcono) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {children}
    </svg>
  )
}

export const IconoNube = (p: PropsIcono) => <Base {...p}><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.2 3.9 3.9 0 0 1 17.5 18Z" /></Base>
export const IconoCarpeta = (p: PropsIcono) => <Base {...p}><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4.3l2 2h8.7A1.5 1.5 0 0 1 21 9.5v8A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5Z" /></Base>
export const IconoArchivo = (p: PropsIcono) => <Base {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5" /></Base>
export const IconoImagen = (p: PropsIcono) => <Base {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="m21 16-5-5-9 9" /></Base>
export const IconoPdf = (p: PropsIcono) => <Base {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5M8.5 13h7M8.5 16.5h5" /></Base>
export const IconoAudio = (p: PropsIcono) => <Base {...p}><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></Base>
export const IconoVideo = (p: PropsIcono) => <Base {...p}><rect x="3" y="5" width="13" height="14" rx="2" /><path d="m16 10 5-3v10l-5-3" /></Base>
export const IconoZip = (p: PropsIcono) => <Base {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M11 4v2M11 8v2M11 12v2M10 16h2v3h-2z" /></Base>
export const IconoSubir = (p: PropsIcono) => <Base {...p}><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></Base>
export const IconoDescargar = (p: PropsIcono) => <Base {...p}><path d="M12 4v12M7 11l5 5 5-5M4 20h16" /></Base>
export const IconoMas = (p: PropsIcono) => <Base {...p}><path d="M12 5v14M5 12h14" /></Base>
export const IconoBuscar = (p: PropsIcono) => <Base {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></Base>
export const IconoLapiz = (p: PropsIcono) => <Base {...p}><path d="M4 20h4L19 9l-4-4L4 16Z" /><path d="m13.5 6.5 4 4" /></Base>
export const IconoBasura = (p: PropsIcono) => <Base {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></Base>
export const IconoCerrar = (p: PropsIcono) => <Base {...p}><path d="M6 6l12 12M18 6 6 18" /></Base>
export const IconoSalir = (p: PropsIcono) => <Base {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" /></Base>
export const IconoFlecha = (p: PropsIcono) => <Base {...p}><path d="m9 6 6 6-6 6" /></Base>
export const IconoCasa = (p: PropsIcono) => <Base {...p}><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1Z" /></Base>
export const IconoCompartir = (p: PropsIcono) => <Base {...p}><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></Base>
export const IconoEnlace = (p: PropsIcono) => <Base {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></Base>
export const IconoCopiar = (p: PropsIcono) => <Base {...p}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></Base>
export const IconoUsuarios = (p: PropsIcono) => <Base {...p}><circle cx="9" cy="8" r="3.5" /><path d="M3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 7M21 20a6 6 0 0 0-4-5.6" /></Base>
export const IconoEtiqueta = (p: PropsIcono) => <Base {...p}><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z" /><circle cx="7.5" cy="7.5" r="1.5" /></Base>
export const IconoMover = (p: PropsIcono) => <Base {...p}><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4.3l2 2h8.7A1.5 1.5 0 0 1 21 9.5v8A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5Z" /><path d="M10 13.5h6M13.5 11l2.5 2.5-2.5 2.5" /></Base>
export const IconoMasOpciones = (p: PropsIcono) => <Base {...p}><circle cx="12" cy="5" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="12" cy="19" r="1" /></Base>
export const IconoEscudo = (p: PropsIcono) => <Base {...p}><path d="M12 3 4.5 6v5.5c0 4.5 3.2 8.3 7.5 9.5 4.3-1.2 7.5-5 7.5-9.5V6Z" /></Base>
