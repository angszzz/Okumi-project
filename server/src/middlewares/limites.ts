import { rateLimit } from 'express-rate-limit'

const responder = (mensaje: string) => ({
  standardHeaders: 'draft-8' as const,
  legacyHeaders: false,
  handler: (_req: unknown, res: { status: (codigo: number) => { json: (cuerpo: object) => void } }) => {
    res.status(429).json({ error: mensaje })
  },
})

export const limiteGeneral = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  ...responder('Demasiadas peticiones. Espera un momento e inténtalo de nuevo.'),
})

export const limiteAcceso = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  ...responder('Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.'),
})

export const limitePublico = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  ...responder('Demasiadas peticiones a este enlace. Espera un minuto.'),
})
