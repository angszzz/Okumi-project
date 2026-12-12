import path from 'node:path'
import { fileTypeFromBuffer } from 'file-type'
import { ErrorHttp } from './errores.js'

const tiposPermitidos: Record<string, string[]> = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/gif': ['.gif'],
  'image/webp': ['.webp'],
  'application/pdf': ['.pdf'],
  'application/zip': ['.zip'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
  'audio/mpeg': ['.mp3'],
  'video/mp4': ['.mp4'],
}

const tiposTexto: Record<string, string> = {
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.csv': 'text/csv',
  '.json': 'application/json',
}

const extensionesOffice = ['.docx', '.xlsx', '.pptx']

function esTextoValido(contenido: Buffer) {
  if (contenido.includes(0)) return false
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(contenido)
    return true
  } catch {
    return false
  }
}

export async function detectarTipoReal(contenido: Buffer, nombreOriginal: string) {
  const extension = path.extname(nombreOriginal).toLowerCase()
  const detectado = await fileTypeFromBuffer(contenido)

  if (!detectado) {
    const tipoTexto = tiposTexto[extension]
    if (tipoTexto && esTextoValido(contenido)) return tipoTexto
    throw new ErrorHttp(415, 'Tipo de archivo no permitido o no reconocido')
  }

  const mime = detectado.mime === 'application/zip' && extensionesOffice.includes(extension)
    ? Object.keys(tiposPermitidos).find((tipo) => tiposPermitidos[tipo]?.includes(extension))!
    : detectado.mime

  const extensionesValidas = tiposPermitidos[mime]
  if (!extensionesValidas) {
    throw new ErrorHttp(415, `Tipo de archivo no permitido (${detectado.mime})`)
  }
  if (!extensionesValidas.includes(extension)) {
    throw new ErrorHttp(415, `El contenido del archivo no coincide con su extensión: parece ${detectado.ext}`)
  }

  return mime
}
