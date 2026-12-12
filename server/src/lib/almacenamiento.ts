import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { config } from '../config.js'

export async function prepararCarpetaSubidas() {
  await fs.mkdir(config.carpetaSubidas, { recursive: true })
}

export function rutaEnDisco(nombreAlmacenado: string) {
  return path.join(config.carpetaSubidas, nombreAlmacenado)
}

export async function guardarEnDisco(contenido: Buffer) {
  const nombreAlmacenado = crypto.randomUUID()
  await fs.writeFile(rutaEnDisco(nombreAlmacenado), contenido, { flag: 'wx' })
  return nombreAlmacenado
}

export async function borrarDeDisco(nombresAlmacenados: string[]) {
  await Promise.all(
    nombresAlmacenados.map((nombre) => fs.rm(rutaEnDisco(nombre), { force: true })),
  )
}
