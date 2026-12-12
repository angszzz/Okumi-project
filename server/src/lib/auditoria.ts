import type { Request } from 'express'
import { prisma } from '../db.js'

export type Accion =
  | 'REGISTRO'
  | 'INICIO_SESION'
  | 'INICIO_SESION_FALLIDO'
  | 'SUBIR'
  | 'DESCARGAR'
  | 'DESCARGA_PUBLICA'
  | 'RENOMBRAR'
  | 'MOVER'
  | 'ETIQUETAR'
  | 'ELIMINAR'
  | 'CREAR_CARPETA'
  | 'RENOMBRAR_CARPETA'
  | 'ELIMINAR_CARPETA'
  | 'COMPARTIR'
  | 'DEJAR_DE_COMPARTIR'
  | 'CREAR_ENLACE'
  | 'ELIMINAR_ENLACE'
  | 'CAMBIAR_USUARIO'

type DatosAuditoria = {
  usuarioId?: string | null
  archivoId?: string | null
  detalle?: string
}

export function registrar(req: Request, accion: Accion, datos: DatosAuditoria = {}) {
  prisma.auditoria
    .create({
      data: {
        accion,
        usuarioId: datos.usuarioId === undefined ? (req.usuario?.id ?? null) : datos.usuarioId,
        archivoId: datos.archivoId ?? null,
        detalle: datos.detalle?.slice(0, 255) ?? null,
        ip: req.ip?.slice(0, 45) ?? null,
      },
    })
    .catch((error: Error) => console.error('No se pudo registrar la auditoría:', error.message))
}
