import { Router } from 'express'
import { prisma } from '../db.js'
import { autenticar, usuarioActual } from '../middlewares/autenticar.js'
import { formatoArchivo } from './archivos.js'

export const rutasCompartidos = Router()
rutasCompartidos.use(autenticar)

rutasCompartidos.get('/', async (req, res) => {
  const usuario = usuarioActual(req)
  const compartidos = await prisma.compartido.findMany({
    where: { usuarioId: usuario.id },
    include: { archivo: { include: { propietario: { select: { nombre: true, correo: true } } } } },
    orderBy: { creadoEn: 'desc' },
  })

  res.json(
    compartidos.map(({ archivo, creadoEn }) => ({
      ...formatoArchivo(archivo),
      propietario: archivo.propietario,
      compartidoEn: creadoEn,
    })),
  )
})
