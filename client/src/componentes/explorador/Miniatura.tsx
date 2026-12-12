import { useEffect, useState } from 'react'
import { obtenerBlob } from '../../lib/api'
import type { Archivo } from '../../lib/api'
import { IconoTipo } from './IconoTipo'

export function Miniatura({ archivo }: { archivo: Archivo }) {
  const [url, setUrl] = useState<string | null>(null)
  const esImagen = archivo.tipoMime.startsWith('image/')

  useEffect(() => {
    if (!esImagen) return
    let urlCreada: string | null = null
    let activo = true
    obtenerBlob(`/archivos/${archivo.id}/vista`)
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
  }, [archivo.id, archivo.actualizadoEn, esImagen])

  if (!esImagen || !url) return <IconoTipo mime={archivo.tipoMime} />
  return <img src={url} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
}
