export function formatearBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const unidades = ['KB', 'MB', 'GB']
  let valor = bytes / 1024
  let indice = 0
  while (valor >= 1024 && indice < unidades.length - 1) {
    valor /= 1024
    indice++
  }
  return `${valor.toFixed(valor < 10 ? 1 : 0)} ${unidades[indice]}`
}

export function formatearFecha(fecha: string) {
  return new Date(fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
}

export type TipoVisual = 'imagen' | 'pdf' | 'texto' | 'audio' | 'video' | 'office' | 'zip' | 'otro'

export function tipoVisual(mime: string): TipoVisual {
  if (mime.startsWith('image/')) return 'imagen'
  if (mime === 'application/pdf') return 'pdf'
  if (mime.startsWith('text/') || mime === 'application/json') return 'texto'
  if (mime.startsWith('audio/')) return 'audio'
  if (mime.startsWith('video/')) return 'video'
  if (mime.includes('officedocument')) return 'office'
  if (mime === 'application/zip') return 'zip'
  return 'otro'
}

export const tieneVistaPrevia = (mime: string) =>
  mime.startsWith('image/') || mime === 'application/pdf' || mime === 'text/plain'

const caracteresProhibidos = /[\\/:*?"<>|]/

export function validarNombre(nombre: string, maximo: number) {
  const limpio = nombre.trim()
  if (!limpio) return 'El nombre no puede estar vacío'
  if (limpio.length > maximo) return `El nombre no puede pasar de ${maximo} caracteres`
  if (caracteresProhibidos.test(limpio)) return 'El nombre no puede contener \\ / : * ? " < > |'
  if (limpio === '.' || limpio === '..') return 'Nombre no válido'
  return null
}
