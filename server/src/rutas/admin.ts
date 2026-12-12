import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { registrar } from '../lib/auditoria.js'
import { ErrorHttp, noEncontrado } from '../lib/errores.js'
import { esquemaId } from '../lib/nombres.js'
import { autenticar, usuarioActual } from '../middlewares/autenticar.js'
import { soloAdmin } from '../middlewares/solo-admin.js'

export const rutasAdmin = Router()
rutasAdmin.use(autenticar, soloAdmin)

const MB = 1024 * 1024
export const cuotasPermitidas = [256 * MB, 512 * MB, 1024 * MB, 1536 * MB] as const

rutasAdmin.get('/resumen', async (_req, res) => {
  const [usuarios, archivos, almacenamiento, enlacesVigentes, compartidos, porEstado, descargas] = await Promise.all([
    prisma.usuario.count(),
    prisma.archivo.count(),
    prisma.archivo.aggregate({ _sum: { tamanoBytes: true } }),
    prisma.enlace.count({ where: { expiraEn: { gt: new Date() } } }),
    prisma.compartido.count(),
    prisma.archivo.groupBy({ by: ['estado'], _count: { _all: true } }),
    prisma.auditoria.count({ where: { accion: { in: ['DESCARGAR', 'DESCARGA_PUBLICA'] } } }),
  ])

  res.json({
    usuarios,
    archivos,
    almacenamientoBytes: almacenamiento._sum.tamanoBytes ?? 0,
    enlacesVigentes,
    compartidos,
    descargas,
    porEstado: Object.fromEntries(porEstado.map((fila) => [fila.estado, fila._count._all])),
  })
})

rutasAdmin.get('/usuarios', async (_req, res) => {
  const [usuarios, usoPorUsuario] = await Promise.all([
    prisma.usuario.findMany({
      select: { id: true, nombre: true, correo: true, rol: true, cuotaBytes: true, creadoEn: true, _count: { select: { archivos: true } } },
      orderBy: { creadoEn: 'asc' },
    }),
    prisma.archivo.groupBy({ by: ['propietarioId'], _sum: { tamanoBytes: true } }),
  ])
  const uso = new Map(usoPorUsuario.map((fila) => [fila.propietarioId, fila._sum.tamanoBytes ?? 0]))

  res.json(
    usuarios.map(({ _count, ...usuario }) => ({
      ...usuario,
      archivos: _count.archivos,
      usadoBytes: uso.get(usuario.id) ?? 0,
    })),
  )
})

const esquemaCambioUsuario = z
  .object({
    cuotaBytes: z.union(cuotasPermitidas.map((cuota) => z.literal(cuota)), { error: 'Cuota no válida' }).optional(),
    rol: z.enum(['USUARIO', 'ADMIN'], { error: 'Rol no válido' }).optional(),
  })
  .refine((datos) => datos.cuotaBytes !== undefined || datos.rol !== undefined, 'No hay cambios que guardar')

rutasAdmin.patch('/usuarios/:id', async (req, res) => {
  const admin = usuarioActual(req)
  const id = esquemaId.parse(req.params.id)
  const cambios = esquemaCambioUsuario.parse(req.body)

  if (id === admin.id && cambios.rol === 'USUARIO') throw new ErrorHttp(400, 'No puedes quitarte el rol de administrador a ti mismo')
  const usuario = await prisma.usuario.findUnique({ where: { id } })
  if (!usuario) throw noEncontrado('El usuario')

  const actualizado = await prisma.usuario.update({
    where: { id },
    data: cambios,
    select: { id: true, nombre: true, correo: true, rol: true, cuotaBytes: true },
  })
  const descripcion = [
    cambios.rol && `rol ${cambios.rol}`,
    cambios.cuotaBytes && `cuota ${Math.round(cambios.cuotaBytes / MB)} MB`,
  ].filter(Boolean).join(', ')
  registrar(req, 'CAMBIAR_USUARIO', { detalle: `${usuario.correo}: ${descripcion}` })
  res.json(actualizado)
})

const esquemaFiltroAuditoria = z.object({
  accion: z.string().trim().max(40).optional(),
  q: z.string().trim().max(100).optional(),
})

rutasAdmin.get('/auditoria', async (req, res) => {
  const { accion, q } = esquemaFiltroAuditoria.parse(req.query)
  const registros = await prisma.auditoria.findMany({
    where: {
      ...(accion ? { accion } : {}),
      ...(q
        ? {
            OR: [
              { detalle: { contains: q, mode: 'insensitive' } },
              { usuario: { correo: { contains: q, mode: 'insensitive' } } },
              { usuario: { nombre: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    },
    include: { usuario: { select: { nombre: true, correo: true } } },
    orderBy: { creadoEn: 'desc' },
    take: 200,
  })
  res.json(
    registros.map((registro) => ({
      id: registro.id,
      accion: registro.accion,
      detalle: registro.detalle,
      ip: registro.ip,
      fecha: registro.creadoEn,
      usuario: registro.usuario,
    })),
  )
})
