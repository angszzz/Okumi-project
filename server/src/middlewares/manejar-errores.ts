import type { NextFunction, Request, Response } from 'express'
import multer from 'multer'
import { ZodError } from 'zod'
import { config } from '../config.js'
import { ErrorHttp } from '../lib/errores.js'

export function rutaNoEncontrada(req: Request, _res: Response, next: NextFunction) {
  next(new ErrorHttp(404, `No existe la ruta ${req.method} ${req.originalUrl}`))
}

export function manejarErrores(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: error.issues[0]?.message ?? 'Datos no válidos',
      detalles: error.issues.map((problema) => ({ campo: problema.path.join('.'), mensaje: problema.message })),
    })
    return
  }

  if (error instanceof ErrorHttp) {
    res.status(error.estado).json({ error: error.message })
    return
  }

  if (error instanceof multer.MulterError) {
    const mensaje = error.code === 'LIMIT_FILE_SIZE'
      ? `El archivo pasa del límite de ${config.MAX_TAMANO_MB} MB`
      : 'No se pudo recibir el archivo'
    res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: mensaje })
    return
  }

  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido' })
    return
  }

  console.error(error)
  res.status(500).json({ error: 'Ocurrió un error en el servidor' })
}
