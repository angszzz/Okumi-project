import { tipoVisual } from '../../lib/formato'
import { IconoArchivo, IconoAudio, IconoImagen, IconoPdf, IconoVideo, IconoZip } from '../Iconos'

const estilos = {
  imagen: { Icono: IconoImagen, color: 'text-violet-300 bg-violet-500/15' },
  pdf: { Icono: IconoPdf, color: 'text-red-300 bg-red-500/15' },
  texto: { Icono: IconoArchivo, color: 'text-slate-300 bg-slate-500/15' },
  audio: { Icono: IconoAudio, color: 'text-pink-300 bg-pink-500/15' },
  video: { Icono: IconoVideo, color: 'text-orange-300 bg-orange-500/15' },
  office: { Icono: IconoArchivo, color: 'text-blue-300 bg-blue-500/15' },
  zip: { Icono: IconoZip, color: 'text-amber-300 bg-amber-500/15' },
  otro: { Icono: IconoArchivo, color: 'text-slate-300 bg-slate-500/15' },
}

export function IconoTipo({ mime }: { mime: string }) {
  const { Icono, color } = estilos[tipoVisual(mime)]
  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${color}`}>
      <Icono className="size-5" />
    </span>
  )
}
