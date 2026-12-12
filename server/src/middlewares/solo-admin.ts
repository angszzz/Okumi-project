import type { NextFunction, Request, Response } from 'express'
import { ErrorHttp } from '../lib/errores.js'
import { usuarioActual } from './autenticar.js'

export function soloAdmin(req: Request, _res: Response, next: NextFunction) {
  if (usuarioActual(req).rol !== 'ADMIN') throw new ErrorHttp(403, 'Esta sección es solo para administradores')
  next()
}
