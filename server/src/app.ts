import cors from 'cors'
import express from 'express'
import { manejarErrores, rutaNoEncontrada } from './middlewares/manejar-errores.js'
import { rutasArchivos } from './rutas/archivos.js'
import { rutasAuth } from './rutas/auth.js'
import { rutasCarpetas } from './rutas/carpetas.js'
import { rutasCompartidos } from './rutas/compartidos.js'
import { rutasPublico } from './rutas/publico.js'

export const app = express()

app.disable('x-powered-by')
app.use(cors())
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

app.use('/api/auth', rutasAuth)
app.use('/api/carpetas', rutasCarpetas)
app.use('/api/archivos', rutasArchivos)
app.use('/api/compartidos', rutasCompartidos)
app.use('/api/publico', rutasPublico)

app.use(rutaNoEncontrada)
app.use(manejarErrores)
