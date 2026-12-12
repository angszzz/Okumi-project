import fs from 'node:fs/promises'
import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { config } from '../config.js'
import { prisma } from '../db.js'
import type { Archivo } from '../generated/prisma/client.js'
import { borrarDeDisco, guardarEnDisco, rutaEnDisco } from '../lib/almacenamiento.js'
import { ErrorHttp, noEncontrado } from '../lib/errores.js'
import { esquemaId, esquemaNombre, limpiarNombreArchivo } from '../lib/nombres.js'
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

export const formatoArchivo = (archivo: Archivo) => ({
  id: archivo.id,
  nombre: archivo.nombreOriginal,
  tipoMime: archivo.tipoMime,
  tamanoBytes: archivo.tamanoBytes,
  estado: archivo.estado,
  carpetaId: archivo.carpetaId,
  creadoEn: archivo.creadoEn,
  actualizadoEn: archivo.actualizadoEn,
})

async function obtenerArchivoPropio(archivoId: string, usuarioId: string) {
  const archivo = await prisma.archivo.findFirst({ where: { id: archivoId, propietarioId: usuarioId } })
  if (!archivo) throw noEncontrado('El archivo')
  return archivo
}

async function verificarEnDisco(nombreAlmacenado: string) {
  try {
    await fs.access(rutaEnDisco(nombreAlmacenado))
  } catch {
    throw new ErrorHttp(410, 'El contenido de este archivo ya no está disponible en el servidor')
  }
}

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
        propietarioId: usuario.id,
        carpetaId: carpetaId ?? null,
      },
    })
    res.status(201).json(formatoArchivo(archivo))
  } catch (error) {
    await borrarDeDisco([nombreAlmacenado])
    throw error
  }
})

rutasArchivos.get('/:id', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  res.json(formatoArchivo(archivo))
})

rutasArchivos.get('/:id/descarga', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
  await verificarEnDisco(archivo.nombreAlmacenado)
  res.download(rutaEnDisco(archivo.nombreAlmacenado), archivo.nombreOriginal, {
    headers: { 'Content-Type': archivo.tipoMime, 'X-Content-Type-Options': 'nosniff' },
  })
})

const tiposConVista = /^(image\/|application\/pdf$|text\/plain$)/

rutasArchivos.get('/:id/vista', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)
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
  res.json(formatoArchivo(archivo))
})

rutasArchivos.delete('/:id', async (req, res) => {
  const usuario = usuarioActual(req)
  const archivo = await obtenerArchivoPropio(esquemaId.parse(req.params.id), usuario.id)

  await prisma.archivo.delete({ where: { id: archivo.id } })
  await borrarDeDisco([archivo.nombreAlmacenado])

  res.status(204).end()
})
