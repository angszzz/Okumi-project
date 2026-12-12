import { PgBoss } from 'pg-boss'
import { config } from '../config.js'
import { prisma } from '../db.js'
import { procesarArchivo } from './procesamiento.js'

const COLA_PROCESAMIENTO = 'procesar-archivo'

const jefe = new PgBoss({ connectionString: config.DATABASE_URL })

export async function iniciarCola() {
  jefe.on('error', (error) => console.error('Error en la cola de trabajos:', error.message))
  await jefe.start()
  await jefe.createQueue(COLA_PROCESAMIENTO, { retryLimit: 0 })

  await jefe.work<{ archivoId: string }>(COLA_PROCESAMIENTO, { batchSize: 1, pollingIntervalSeconds: 1 }, async ([trabajo]) => {
    if (trabajo) await procesarArchivo(trabajo.data.archivoId)
  })

  const pendientes = await prisma.archivo.findMany({
    where: { estado: { in: ['EN_COLA', 'PROCESANDO'] } },
    select: { id: true },
  })
  for (const pendiente of pendientes) await encolarProcesamiento(pendiente.id)
  if (pendientes.length > 0) console.log(`Cola: ${pendientes.length} archivo(s) pendientes reanudados`)
}

export async function encolarProcesamiento(archivoId: string) {
  await prisma.archivo.update({ where: { id: archivoId }, data: { estado: 'EN_COLA', errorProceso: null } })
  await jefe.send(COLA_PROCESAMIENTO, { archivoId })
}

export async function detenerCola() {
  await jefe.stop({ graceful: true })
}
