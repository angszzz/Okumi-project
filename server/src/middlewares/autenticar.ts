import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { prisma } from '../db.js'
import { ErrorHttp } from '../lib/errores.js'

export type UsuarioSesion = {
  id: string
  nombre: string
  correo: string
  rol: 'USUARIO' | 'ADMIN'
}

declare module 'express-serve-static-core' {
  interface Request {
    usuario?: UsuarioSesion
  }
}

export function firmarToken(usuarioId: string) {
  return jwt.sign({ sub: usuarioId }, config.JWT_SECRET, { expiresIn: '7d' })
}

export async function autenticar(req: Request, _res: Response, next: NextFunction) {
  const encabezado = req.headers.authorization
  if (!encabezado?.startsWith('Bearer ')) {
    throw new ErrorHttp(401, 'Necesitas iniciar sesión')
  }

  let usuarioId: string
  try {
    const datos = jwt.verify(encabezado.slice(7), config.JWT_SECRET)
    if (typeof datos === 'string' || !datos.sub) throw new Error()
    usuarioId = datos.sub
  } catch {
    throw new ErrorHttp(401, 'Tu sesión expiró, vuelve a iniciar sesión')
  }

  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: { id: true, nombre: true, correo: true, rol: true },
  })
  if (!usuario) throw new ErrorHttp(401, 'Tu cuenta ya no existe')

  req.usuario = usuario
  next()
}

export function usuarioActual(req: Request) {
  if (!req.usuario) throw new ErrorHttp(401, 'Necesitas iniciar sesión')
  return req.usuario
}
