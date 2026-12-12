import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { tiposConVista, verificarEnDisco } from '../lib/acceso.js'
import { rutaEnDisco } from '../lib/almacenamiento.js'
import { registrar } from '../lib/auditoria.js'
import { ErrorHttp } from '../lib/errores.js'

export const rutasPublico = Router()

const esquemaToken = z.string().regex(/^[A-Za-z0-9_-]{20,64}$/, 'Enlace no válido')

async function obtenerEnlaceVigente(tokenRecibido: unknown) {
  const token = esquemaToken.parse(tokenRecibido)
  const enlace = await prisma.enlace.findUnique({
    where: { token },
    include: { archivo: { include: { propietario: { select: { nombre: true } } } } },
  })
  if (!enlace) throw new ErrorHttp(404, 'Este enlace no existe o fue eliminado')
  if (enlace.expiraEn <= new Date()) throw new ErrorHttp(410, 'Este enlace ya expiró')
  return enlace
}

rutasPublico.get('/:token', async (req, res) => {
  const enlace = await obtenerEnlaceVigente(req.params.token)
  res.json({
    nombre: enlace.archivo.nombreOriginal,
    tipoMime: enlace.archivo.tipoMime,
    tamanoBytes: enlace.archivo.tamanoBytes,
    propietario: enlace.archivo.propietario.nombre,
    expiraEn: enlace.expiraEn,
    tieneVista: tiposConVista.test(enlace.archivo.tipoMime),
  })
})

rutasPublico.get('/:token/descarga', async (req, res) => {
  const enlace = await obtenerEnlaceVigente(req.params.token)
  await verificarEnDisco(enlace.archivo.nombreAlmacenado)
  await prisma.enlace.update({ where: { id: enlace.id }, data: { descargas: { increment: 1 } } })
  registrar(req, 'DESCARGA_PUBLICA', { usuarioId: null, archivoId: enlace.archivoId, detalle: enlace.archivo.nombreOriginal })

  res.download(rutaEnDisco(enlace.archivo.nombreAlmacenado), enlace.archivo.nombreOriginal, {
    headers: { 'Content-Type': enlace.archivo.tipoMime, 'X-Content-Type-Options': 'nosniff' },
  })
})

rutasPublico.get('/:token/vista', async (req, res) => {
  const enlace = await obtenerEnlaceVigente(req.params.token)
  if (!tiposConVista.test(enlace.archivo.tipoMime)) throw new ErrorHttp(415, 'Este tipo de archivo no tiene vista previa')
  await verificarEnDisco(enlace.archivo.nombreAlmacenado)

  res.sendFile(rutaEnDisco(enlace.archivo.nombreAlmacenado), {
    headers: {
      'Content-Type': enlace.archivo.tipoMime,
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  })
})
