import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { config } from '../config.js'
import { prisma } from '../db.js'
import type { Archivo } from '../generated/prisma/client.js'
import crypto from 'node:crypto'
import { obtenerArchivoAccesible, obtenerArchivoPropio, tiposConVista, verificarEnDisco } from '../lib/acceso.js'
import { borrarDeDisco, guardarEnDisco, rutaEnDisco } from '../lib/almacenamiento.js'
import { ErrorHttp, noEncontrado } from '../lib/errores.js'
import { esquemaId, esquemaNombre, limpiarNombreArchivo } from '../lib/nombres.js'
import { registrar } from '../lib/auditoria.js'
import { encolarProcesamiento } from '../lib/cola.js'
import { archivosEnDisco, necesitaProceso } from '../lib/procesamiento.js'
import { detectarTipoReal } from '../lib/tipos-archivo.js'
import { calcularUso } from '../lib/uso.js'
import { autenticar, usuarioActual } from '../middlewares/autenticar.js'
import { obtenerCarpetaPropia } from './carpetas.js'

export const rutasArchivos = Router()
rutasArchivos.use(autenticar)

const recibirArchivo = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxTamanoBytes, files: 1 },
})

export const formatoArchivo = (archivo: Omit<Archivo, 'textoExtraido'>) => ({
  id: archivo.id,
  nombre: archivo.nombreOriginal,
  tipoMime: archivo.tipoMime,
  tamanoBytes: archivo.tamanoBytes,
  estado: archivo.estado,
  errorProceso: archivo.errorProceso,
  tieneMiniatura: archivo.miniatura !== null,
  tamanoOptimizado: archivo.tamanoOptimizado,
  tieneTexto: archivo.tipoMime === 'application/pdf' && archivo.estado === 'LISTO',
  etiquetas: archivo.etiquetas,
  carpetaId: archivo.carpetaId,
  creadoEn: archivo.creadoEn,
  actualizadoEn: archivo.actualizadoEn,
})

const esquemaSubida = z.object({
  carpetaId: z.preprocess((valor) => (valor === '' ? undefined : valor), esquemaId.optional()),
})

rutasArchivos.post('/', recibirArchivo.single('archivo'), async (req, res) => {
  const usuario = usuarioActual(req)
  const { carpetaId } = esquemaSubida.parse(req.body ?? {})

  if (!req.file) throw new ErrorHttp(400, 'No se recibió ningún archivo')
  if (req.file.size === 0) throw new ErrorHttp(400, 'El archivo está vacío')

  const nombreOriginal = limpiarNombreArchivo(Buffer.from(req.file.originalname, 'latin1').toString('utf8'))
  if (carpetaId) await obtenerCarpetaPropia(carpetaId, usuario.id)

  const tipoMime = await detectarTipoReal(req.file.buffer, nombreOriginal)

  const uso = await calcularUso(usuario.id)
  if (uso.usadoBytes + req.file.size > uso.cuotaBytes) {
    throw new ErrorHttp(413, 'No tienes espacio suficiente en tu cuota de almacenamiento')
  }

  const nombreAlmacenado = await guardarEnDisco(req.file.buffer)
  try {
    const archivo = await prisma.archivo.create({
      data: {
        nombreOriginal,
        nombreAlmacenado,
        tipoMime,
        tamanoBytes: req.file.size,
        estado: necesitaProceso(tipoMime) ? 'EN_COLA' : 'LISTO',
        propietarioId: usuario.id,
        carpetaId: carpetaId ?? null,
      },
    })
    registrar(req, 'SUBIR', { archivoId: archivo.id, detalle: nombreOriginal })
    if (necesitaProceso(tipoMime)) {
      await encolarProcesamiento(archivo.id).catch((error: Error) => console.error('No se pudo encolar:', error.message))
    }
    res.status(201).json(formatoArchivo(archivo))
  } catch (error) {
    await borrarDeDisco([nombreAlmacenado])
    throw error
  }
})

rutasArchivos.get('/etiquetas', async (req, res) => {
  const usuario = usuarioActual(req)
  const filas = await prisma.$queryRaw<{ etiqueta: string; total: bigint }[]>`
    SELECT etiqueta, COUNT(*) AS total
    FROM archivo, unnest(etiquetas) AS etiqueta
    WHERE propietario_id = ${usuario.id}::uuid
    GROUP BY etiqueta
    ORDER BY etiqueta`
  res.json(filas.map((fila) => ({ nombre: fila.etiqueta, total: Number(fila.total) })))
})

rutasArchivos.get('/:id', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoAccesible(esquemaId.parse(req.params.id), usuario.id)
  res.json(formatoArchivo(archivo))
})

rutasArchivos.get('/:id/descarga', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoAccesible(esquemaId.parse(req.params.id), usuario.id)
  await verificarEnDisco(archivo.nombreAlmacenado)
  registrar(req, 'DESCARGAR', { archivoId: archivo.id, detalle: archivo.nombreOriginal })
  res.download(rutaEnDisco(archivo.nombreAlmacenado), archivo.nombreOriginal, {
    headers: { 'Content-Type': archivo.tipoMime, 'X-Content-Type-Options': 'nosniff' },
  })
})

rutasArchivos.get('/:id/vista', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoAccesible(esquemaId.parse(req.params.id), usuario.id)
  if (!tiposConVista.test(archivo.tipoMime)) throw new ErrorHttp(415, 'Este tipo de archivo no tiene vista previa')
  await verificarEnDisco(archivo.nombreAlmacenado)

  res.sendFile(rutaEnDisco(archivo.nombreAlmacenado), {
    headers: {
      'Content-Type': archivo.tipoMime,
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=300',
    },
  })
})

rutasArchivos.patch('/:id', async (req, res) => {
  const usuario = usuarioActual(req)
  const id = esquemaId.parse(req.params.id)
  const { nombre } = z.object({ nombre: esquemaNombre(255) }).parse(req.body)

  const actual = await obtenerArchivoPropio(id, usuario.id)
  const extension = path.extname(actual.nombreOriginal)
  const nombreFinal = extension && path.extname(nombre).toLowerCase() !== extension.toLowerCase()
    ? `${nombre}${extension}`
    : nombre

  const archivo = await prisma.archivo.update({ where: { id }, data: { nombreOriginal: nombreFinal.slice(0, 255) } })
  registrar(req, 'RENOMBRAR', { archivoId: id, detalle: `${actual.nombreOriginal} → ${archivo.nombreOriginal}` })
  res.json(formatoArchivo(archivo))
})

rutasArchivos.delete('/:id', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)

  await prisma.archivo.delete({ where: { id: archivo.id } })
  await borrarDeDisco(archivosEnDisco(archivo))
  registrar(req, 'ELIMINAR', { archivoId: archivo.id, detalle: archivo.nombreOriginal })

  res.status(204).end()
})

rutasArchivos.get('/:id/miniatura', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoAccesible(esquemaId.parse(req.params.id), usuario.id)
  if (!archivo.miniatura) throw new ErrorHttp(404, 'Este archivo no tiene miniatura')
  await verificarEnDisco(archivo.miniatura)

  res.sendFile(rutaEnDisco(archivo.miniatura), {
    headers: { 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=3600' },
  })
})

rutasArchivos.get('/:id/optimizada', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoAccesible(esquemaId.parse(req.params.id), usuario.id)
  if (!archivo.optimizada) throw new ErrorHttp(404, 'Este archivo no tiene versión optimizada')
  await verificarEnDisco(archivo.optimizada)

  const nombreBase = path.parse(archivo.nombreOriginal).name
  res.download(rutaEnDisco(archivo.optimizada), `${nombreBase}-optimizada.webp`, {
    headers: { 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff' },
  })
})

rutasArchivos.get('/:id/texto', async (req, res) => {
  const usuario = usuarioActual(req)
  const { id } = await obtenerArchivoAccesible(esquemaId.parse(req.params.id), usuario.id)
  const archivo = await prisma.archivo.findUniqueOrThrow({ where: { id }, select: { textoExtraido: true, estado: true } })
  if (archivo.estado !== 'LISTO') throw new ErrorHttp(409, 'El archivo todavía se está procesando')
  res.json({ texto: archivo.textoExtraido ?? '' })
})

rutasArchivos.post('/:id/reprocesar', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  if (!necesitaProceso(archivo.tipoMime)) throw new ErrorHttp(400, 'Este tipo de archivo no necesita procesamiento')
  if (archivo.estado === 'EN_COLA' || archivo.estado === 'PROCESANDO') throw new ErrorHttp(409, 'El archivo ya está en proceso')

  await encolarProcesamiento(archivo.id)
  const actualizado = await prisma.archivo.findUniqueOrThrow({ where: { id: archivo.id } })
  res.json(formatoArchivo(actualizado))
})

const formatoEnlace = (enlace: { id: string; token: string; expiraEn: Date; descargas: number; creadoEn: Date }) => ({
  id: enlace.id,
  token: enlace.token,
  expiraEn: enlace.expiraEn,
  descargas: enlace.descargas,
  creadoEn: enlace.creadoEn,
  vigente: enlace.expiraEn > new Date(),
})

async function listarAcceso(archivoId: string) {
  const [compartidos, enlaces] = await Promise.all([
    prisma.compartido.findMany({
      where: { archivoId },
      include: { usuario: { select: { id: true, nombre: true, correo: true } } },
      orderBy: { creadoEn: 'asc' },
    }),
    prisma.enlace.findMany({ where: { archivoId }, orderBy: { creadoEn: 'desc' } }),
  ])
  return {
    personas: compartidos.map((compartido) => ({ ...compartido.usuario, compartidoEn: compartido.creadoEn })),
    enlaces: enlaces.map(formatoEnlace),
  }
}

rutasArchivos.get('/:id/compartir', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  res.json(await listarAcceso(archivo.id))
})

rutasArchivos.post('/:id/compartir', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  const { correo } = z
    .object({ correo: z.email({ error: 'Escribe un correo válido' }).trim().toLowerCase() })
    .parse(req.body)

  const destinatario = await prisma.usuario.findUnique({ where: { correo }, select: { id: true } })
  if (!destinatario) throw new ErrorHttp(404, 'No hay ninguna cuenta registrada con ese correo')
  if (destinatario.id === usuario.id) throw new ErrorHttp(400, 'No puedes compartir un archivo contigo mismo')

  const existente = await prisma.compartido.findUnique({
    where: { archivoId_usuarioId: { archivoId: archivo.id, usuarioId: destinatario.id } },
  })
  if (existente) throw new ErrorHttp(409, 'Ya compartiste este archivo con esa persona')

  await prisma.compartido.create({ data: { archivoId: archivo.id, usuarioId: destinatario.id } })
  registrar(req, 'COMPARTIR', { archivoId: archivo.id, detalle: `${archivo.nombreOriginal} con ${correo}` })
  res.status(201).json(await listarAcceso(archivo.id))
})

rutasArchivos.delete('/:id/compartir/:usuarioId', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  const usuarioId = esquemaId.parse(req.params.usuarioId)

  const { count } = await prisma.compartido.deleteMany({ where: { archivoId: archivo.id, usuarioId } })
  if (count > 0) registrar(req, 'DEJAR_DE_COMPARTIR', { archivoId: archivo.id, detalle: archivo.nombreOriginal })
  res.json(await listarAcceso(archivo.id))
})

const duracionesPermitidas = [1, 24, 168, 720] as const

const esquemaEnlace = z.object({
  duracionHoras: z.union(duracionesPermitidas.map((horas) => z.literal(horas)), {
    error: 'Elige una duración válida',
  }),
})

rutasArchivos.post('/:id/enlaces', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  const { duracionHoras } = esquemaEnlace.parse(req.body)

  await prisma.enlace.create({
    data: {
      token: crypto.randomBytes(24).toString('base64url'),
      archivoId: archivo.id,
      creadoPorId: usuario.id,
      expiraEn: new Date(Date.now() + duracionHoras * 60 * 60 * 1000),
    },
  })
  registrar(req, 'CREAR_ENLACE', { archivoId: archivo.id, detalle: `${archivo.nombreOriginal} (${duracionHoras} h)` })
  res.status(201).json(await listarAcceso(archivo.id))
})

rutasArchivos.delete('/:id/enlaces/:enlaceId', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  const enlaceId = esquemaId.parse(req.params.enlaceId)

  const { count } = await prisma.enlace.deleteMany({ where: { id: enlaceId, archivoId: archivo.id } })
  if (count === 0) throw noEncontrado('El enlace')
  registrar(req, 'ELIMINAR_ENLACE', { archivoId: archivo.id, detalle: archivo.nombreOriginal })
  res.json(await listarAcceso(archivo.id))
})

rutasArchivos.patch('/:id/mover', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  const { carpetaId } = z.object({ carpetaId: esquemaId.nullable() }).parse(req.body)

  const destino = carpetaId ? await obtenerCarpetaPropia(carpetaId, usuario.id) : null
  const actualizado = await prisma.archivo.update({ where: { id: archivo.id }, data: { carpetaId } })
  registrar(req, 'MOVER', { archivoId: archivo.id, detalle: `${archivo.nombreOriginal} → ${destino?.nombre ?? 'Mis archivos'}` })
  res.json(formatoArchivo(actualizado))
})

const esquemaEtiquetas = z.object({
  etiquetas: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .min(1, 'Una etiqueta no puede estar vacía')
        .max(30, 'Cada etiqueta puede tener máximo 30 caracteres')
        .regex(/^[\p{L}\p{N} _-]+$/u, 'Las etiquetas solo pueden tener letras, números, espacios, guiones y guiones bajos'),
    )
    .max(10, 'Máximo 10 etiquetas por archivo'),
})

rutasArchivos.put('/:id/etiquetas', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  const etiquetas = [...new Set(esquemaEtiquetas.parse(req.body).etiquetas)]

  const actualizado = await prisma.archivo.update({ where: { id: archivo.id }, data: { etiquetas } })
  registrar(req, 'ETIQUETAR', { archivoId: archivo.id, detalle: `${archivo.nombreOriginal}: ${etiquetas.join(', ') || 'sin etiquetas'}` })
  res.json(formatoArchivo(actualizado))
})

rutasArchivos.get('/:id/historial', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  const descargas = await prisma.auditoria.findMany({
    where: { archivoId: archivo.id, accion: { in: ['DESCARGAR', 'DESCARGA_PUBLICA'] } },
    include: { usuario: { select: { nombre: true, correo: true } } },
    orderBy: { creadoEn: 'desc' },
    take: 50,
  })
  res.json(
    descargas.map((registro) => ({
      id: registro.id,
      fecha: registro.creadoEn,
      publica: registro.accion === 'DESCARGA_PUBLICA',
      usuario: registro.usuario,
    })),
  )
})
