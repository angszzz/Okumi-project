import { useEffect, useState } from 'react'
import { obtenerBlob } from '../../lib/api'
import type { Archivo } from '../../lib/api'
import { IconoTipo } from './IconoTipo'

export function Miniatura({ archivo }: { archivo: Archivo }) {
  const [url, setUrl] = useState<string | null>(null)
  const ruta = archivo.tieneMiniatura
    ? `/archivos/${archivo.id}/miniatura`
    : archivo.tipoMime.startsWith('image/') && archivo.estado !== 'EN_COLA' && archivo.estado !== 'PROCESANDO'
      ? `/archivos/${archivo.id}/vista`
      : null

  useEffect(() => {
    if (!ruta) return
    let urlCreada: string | null = null
    let activo = true
    obtenerBlob(ruta)
      .then((blob) => {
        if (!activo) return
        urlCreada = URL.createObjectURL(blob)
        setUrl(urlCreada)
      })
      .catch(() => setUrl(null))
    return () => {
      activo = false
      if (urlCreada) URL.revokeObjectURL(urlCreada)
    }
  }, [ruta, archivo.actualizadoEn])

  if (!ruta || !url) return <IconoTipo mime={archivo.tipoMime} />
  return <img src={url} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
}
