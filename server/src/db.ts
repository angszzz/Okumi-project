import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/prisma/client.js'
import { config } from './config.js'

const adaptador = new PrismaPg({ connectionString: config.DATABASE_URL })

export const prisma = new PrismaClient({
  adapter: adaptador,
  omit: { archivo: { textoExtraido: true } },
})
