import { prisma } from '../db.js'

export async function calcularUso(usuarioId: string) {
  const [suma, usuario] = await Promise.all([
    prisma.archivo.aggregate({ where: { propietarioId: usuarioId }, _sum: { tamanoBytes: true } }),
    prisma.usuario.findUniqueOrThrow({ where: { id: usuarioId }, select: { cuotaBytes: true } }),
  ])
  return { usadoBytes: suma._sum.tamanoBytes ?? 0, cuotaBytes: usuario.cuotaBytes }
}
