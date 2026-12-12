import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import type { Prisma } from '../generated/prisma/client.js'
import { borrarDeDisco } from '../lib/almacenamiento.js'
import { registrar } from '../lib/auditoria.js'
import { noEncontrado } from '../lib/errores.js'
import { archivosEnDisco } from '../lib/procesamiento.js'
import { esquemaId, esquemaNombre } from '../lib/nombres.js'
import { autenticar, usuarioActual } from '../middlewares/autenticar.js'
import { formatoArchivo } from './archivos.js'

export const rutasCarpetas = Router()
rutasCarpetas.use(autenticar)

export async function obtenerCarpetaPropia(carpetaId: string, usuarioId: string) {
  const carpeta = await prisma.carpeta.findFirst({ where: { id: carpetaId, propietarioId: usuarioId } })
  if (!carpeta) throw noEncontrado('La carpeta')
  return carpeta
}

async function construirRuta(carpetaId: string | null, usuarioId: string) {
  const ruta: { id: string; nombre: string }[] = []
  let actual = carpetaId
  while (actual) {
    const carpeta = await obtenerCarpetaPropia(actual, usuarioId)
    ruta.unshift({ id: carpeta.id, nombre: carpeta.nombre })
    actual = carpeta.carpetaPadreId
  }
  return ruta
}

const formatoCarpeta = (carpeta: { id: string; nombre: string; carpetaPadreId: string | null; creadoEn: Date }) => ({
  id: carpeta.id,
  nombre: carpeta.nombre,
  carpetaPadreId: carpeta.carpetaPadreId,
  creadoEn: carpeta.creadoEn,
})

const esquemaExplorar = z.object({
  carpetaId: esquemaId.optional(),
  q: z.string().trim().max(100).optional(),
  etiqueta: z.string().trim().toLowerCase().max(30).optional(),
  tipo: z.enum(['imagen', 'documento', 'audio', 'video', 'otro']).optional(),
})

const filtroTipo: Record<'imagen' | 'documento' | 'audio' | 'video' | 'otro', Prisma.StringFilter> = {
  imagen: { startsWith: 'image/' },
  audio: { startsWith: 'audio/' },
  video: { startsWith: 'video/' },
  documento: { in: ['application/pdf', 'text/plain', 'text/markdown', 'text/csv', 'application/json',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'] },
  otro: { in: ['application/zip'] },
}

rutasCarpetas.get('/todas', async (req, res) => {
  const usuario = usuarioActual(req)
  const carpetas = await prisma.carpeta.findMany({
    where: { propietarioId: usuario.id },
    select: { id: true, nombre: true, carpetaPadreId: true },
  })
  const porId = new Map(carpetas.map((carpeta) => [carpeta.id, carpeta]))
  const rutaDe = (carpeta: (typeof carpetas)[number]): string => {
    const padre = carpeta.carpetaPadreId ? porId.get(carpeta.carpetaPadreId) : undefined
    return padre ? `${rutaDe(padre)} / ${carpeta.nombre}` : carpeta.nombre
  }
  res.json(
    carpetas
      .map((carpeta) => ({ id: carpeta.id, ruta: rutaDe(carpeta) }))
      .sort((a, b) => a.ruta.localeCompare(b.ruta, 'es')),
  )
})

rutasCarpetas.get('/explorar', async (req, res) => {
  const usuario = usuarioActual(req)
  const { carpetaId, q, tipo, etiqueta } = esquemaExplorar.parse(req.query)

  if (q || tipo || etiqueta) {
    const archivos = await prisma.archivo.findMany({
      where: {
        propietarioId: usuario.id,
        ...(q
          ? {
              OR: [
                { nombreOriginal: { contains: q, mode: 'insensitive' } },
                { textoExtraido: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(tipo ? { tipoMime: filtroTipo[tipo] } : {}),
        ...(etiqueta ? { etiquetas: { has: etiqueta } } : {}),
      },
      orderBy: { creadoEn: 'desc' },
      take: 200,
    })
    res.json({ carpeta: null, ruta: [], subcarpetas: [], archivos: archivos.map(formatoArchivo), busqueda: true })
    return
  }

  const idActual = carpetaId ?? null
  const ruta = await construirRuta(idActual, usuario.id)
  const [subcarpetas, archivos] = await Promise.all([
    prisma.carpeta.findMany({
      where: { propietarioId: usuario.id, carpetaPadreId: idActual },
      orderBy: { nombre: 'asc' },
    }),
    prisma.archivo.findMany({
      where: { propietarioId: usuario.id, carpetaId: idActual },
      orderBy: { nombreOriginal: 'asc' },
    }),
  ])

  res.json({
    carpeta: ruta.at(-1) ?? null,
    ruta,
    subcarpetas: subcarpetas.map(formatoCarpeta),
    archivos: archivos.map(formatoArchivo),
    busqueda: false,
  })
})

const esquemaCrearCarpeta = z.object({
  nombre: esquemaNombre(100),
  carpetaPadreId: esquemaId.nullish(),
})

rutasCarpetas.post('/', async (req, res) => {
  const usuario = usuarioActual(req)
  const datos = esquemaCrearCarpeta.parse(req.body)

  if (datos.carpetaPadreId) await obtenerCarpetaPropia(datos.carpetaPadreId, usuario.id)

  const carpeta = await prisma.carpeta.create({
    data: { nombre: datos.nombre, propietarioId: usuario.id, carpetaPadreId: datos.carpetaPadreId ?? null },
  })
  registrar(req, 'CREAR_CARPETA', { detalle: carpeta.nombre })
  res.status(201).json(formatoCarpeta(carpeta))
})

rutasCarpetas.patch('/:id', async (req, res) => {
  const usuario = usuarioActual(req)
  const id = esquemaId.parse(req.params.id)
  const { nombre } = z.object({ nombre: esquemaNombre(100) }).parse(req.body)

  const anterior = await obtenerCarpetaPropia(id, usuario.id)
  const carpeta = await prisma.carpeta.update({ where: { id }, data: { nombre } })
  registrar(req, 'RENOMBRAR_CARPETA', { detalle: `${anterior.nombre} → ${nombre}` })
  res.json(formatoCarpeta(carpeta))
})

rutasCarpetas.delete('/:id', async (req, res) => {
  const usuario = usuarioActual(req)
  const id = esquemaId.parse(req.params.id)
  const carpeta = await obtenerCarpetaPropia(id, usuario.id)

  const idsCarpetas = [id]
  for (let i = 0; i < idsCarpetas.length; i++) {
    const hijas = await prisma.carpeta.findMany({
      where: { carpetaPadreId: idsCarpetas[i] },
      select: { id: true },
    })
    idsCarpetas.push(...hijas.map((hija) => hija.id))
  }

  const archivos = await prisma.archivo.findMany({
    where: { carpetaId: { in: idsCarpetas } },
    select: { nombreAlmacenado: true, miniatura: true, optimizada: true },
  })

  await prisma.carpeta.delete({ where: { id } })
  await borrarDeDisco(archivos.flatMap(archivosEnDisco))
  registrar(req, 'ELIMINAR_CARPETA', { detalle: `${carpeta.nombre} (${archivos.length} archivos)` })

  res.json({ eliminadas: idsCarpetas.length, archivosEliminados: archivos.length })
})
