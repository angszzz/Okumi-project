import fs from 'node:fs/promises'
import { prisma } from '../db.js'
import { rutaEnDisco } from './almacenamiento.js'
import { ErrorHttp, noEncontrado } from './errores.js'

export async function obtenerArchivoPropio(archivoId: string, usuarioId: string) {
  const archivo = await prisma.archivo.findFirst({ where: { id: archivoId, propietarioId: usuarioId } })
  if (!archivo) throw noEncontrado('El archivo')
  return archivo
}

export async function obtenerArchivoAccesible(archivoId: string, usuarioId: string) {
  const archivo = await prisma.archivo.findFirst({
    where: {
      id: archivoId,
      OR: [{ propietarioId: usuarioId }, { compartidos: { some: { usuarioId } } }],
    },
  })
  if (!archivo) throw noEncontrado('El archivo')
  return archivo
}

export async function verificarEnDisco(nombreAlmacenado: string) {
  try {
    await fs.access(rutaEnDisco(nombreAlmacenado))
  } catch {
    throw new ErrorHttp(410, 'El contenido de este archivo ya no está disponible en el servidor')
  }
}

export const tiposConVista = /^(image\/|application\/pdf$|text\/plain$)/
