import { app } from './app.js'
import { config } from './config.js'
import { prisma } from './db.js'
import { prepararCarpetaSubidas } from './lib/almacenamiento.js'

async function iniciar() {
  await prepararCarpetaSubidas()

  try {
    await prisma.$queryRaw`SELECT 1`
  } catch (error) {
    console.error('No se pudo conectar a PostgreSQL. Revisa DATABASE_URL en server/.env y que el servicio esté encendido.')
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  }

  app.listen(config.PORT, () => {
    console.log(`API escuchando en http://localhost:${config.PORT}`)
  })
}

iniciar()
