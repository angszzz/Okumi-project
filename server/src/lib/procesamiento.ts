import fs from 'node:fs/promises'
import sharp from 'sharp'
import { extractText, getDocumentProxy } from 'unpdf'
import { prisma } from '../db.js'
import { borrarDeDisco, guardarEnDisco, rutaEnDisco } from './almacenamiento.js'

const LIMITE_TEXTO = 200_000

export const necesitaProceso = (tipoMime: string) => tipoMime.startsWith('image/') || tipoMime === 'application/pdf'

export const archivosEnDisco = (archivo: { nombreAlmacenado: string; miniatura: string | null; optimizada: string | null }) =>
  [archivo.nombreAlmacenado, archivo.miniatura, archivo.optimizada].filter((nombre): nombre is string => Boolean(nombre))

async function procesarImagen(contenido: Buffer) {
  const miniatura = await sharp(contenido)
    .rotate()
    .resize(160, 160, { fit: 'cover' })
    .webp({ quality: 70 })
    .toBuffer()

  const optimizada = await sharp(contenido)
    .rotate()
    .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer()

  const guardarOptimizada = optimizada.length < contenido.length
  return {
    miniatura: await guardarEnDisco(miniatura),
    optimizada: guardarOptimizada ? await guardarEnDisco(optimizada) : null,
    tamanoOptimizado: guardarOptimizada ? optimizada.length : null,
  }
}

async function procesarPdf(contenido: Buffer) {
  const documento = await getDocumentProxy(new Uint8Array(contenido))
  const { text } = await extractText(documento, { mergePages: true })
  const limpio = text.replaceAll('\u0000', '').replace(/[ \t]+\n/g, '\n').trim()
  return { textoExtraido: limpio.slice(0, LIMITE_TEXTO) }
}

export async function procesarArchivo(archivoId: string) {
  const archivo = await prisma.archivo.findUnique({ where: { id: archivoId } })
  if (!archivo || !necesitaProceso(archivo.tipoMime)) return

  await prisma.archivo.update({ where: { id: archivoId }, data: { estado: 'PROCESANDO', errorProceso: null } })
  const anteriores = [archivo.miniatura, archivo.optimizada].filter((nombre): nombre is string => Boolean(nombre))

  try {
    const contenido = await fs.readFile(rutaEnDisco(archivo.nombreAlmacenado))
    const resultado = archivo.tipoMime === 'application/pdf'
      ? await procesarPdf(contenido)
      : await procesarImagen(contenido)

    await prisma.archivo.update({ where: { id: archivoId }, data: { ...resultado, estado: 'LISTO' } })
    await borrarDeDisco(anteriores)
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'Error desconocido'
    console.error(`No se pudo procesar el archivo ${archivoId}: ${mensaje}`)
    await prisma.archivo
      .update({ where: { id: archivoId }, data: { estado: 'ERROR', errorProceso: mensaje.slice(0, 255) } })
      .catch(() => undefined)
  }
}
