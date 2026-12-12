import { z } from 'zod'

const caracteresProhibidos = /[\\/:*?"<>|\u0000-\u001f]/

export const esquemaNombre = (maximo: number) =>
  z
    .string({ error: 'El nombre es obligatorio' })
    .trim()
    .min(1, 'El nombre no puede estar vacío')
    .max(maximo, `El nombre no puede pasar de ${maximo} caracteres`)
    .refine((nombre) => !caracteresProhibidos.test(nombre), 'El nombre no puede contener \\ / : * ? " < > |')
    .refine((nombre) => nombre !== '.' && nombre !== '..', 'Nombre no válido')

export function limpiarNombreArchivo(nombre: string) {
  const sinRuta = nombre.split(/[\\/]/).pop() ?? 'archivo'
  const limpio = sinRuta.replace(/[:*?"<>|\u0000-\u001f]/g, '_').trim()
  return (limpio || 'archivo').slice(0, 255)
}

export const esquemaId = z.uuid({ error: 'Identificador no válido' })
