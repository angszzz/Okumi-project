import 'dotenv/config'
import path from 'node:path'
import { z } from 'zod'

const esquemaEntorno = z.object({
  DATABASE_URL: z.string().min(1, 'Falta DATABASE_URL en el archivo .env'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET debe tener al menos 16 caracteres'),
  PORT: z.coerce.number().default(3000),
  UPLOADS_DIR: z.string().default('uploads'),
  MAX_TAMANO_MB: z.coerce.number().default(25),
})

const resultado = esquemaEntorno.safeParse(process.env)

if (!resultado.success) {
  console.error('Configuración inválida en .env:')
  for (const problema of resultado.error.issues) {
    console.error(`  - ${problema.path.join('.')}: ${problema.message}`)
  }
  process.exit(1)
}

export const config = {
  ...resultado.data,
  carpetaSubidas: path.resolve(process.cwd(), resultado.data.UPLOADS_DIR),
  maxTamanoBytes: resultado.data.MAX_TAMANO_MB * 1024 * 1024,
}
