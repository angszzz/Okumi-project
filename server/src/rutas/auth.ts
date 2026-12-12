import bcrypt from 'bcryptjs'
import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { ErrorHttp } from '../lib/errores.js'
import { registrar } from '../lib/auditoria.js'
import { calcularUso } from '../lib/uso.js'
import { autenticar, firmarToken, usuarioActual } from '../middlewares/autenticar.js'

export const rutasAuth = Router()

const esquemaCorreo = z
  .email({ error: 'Escribe un correo válido' })
  .trim()
  .toLowerCase()
  .max(120, 'El correo es demasiado largo')

const esquemaRegistro = z.object({
  nombre: z
    .string({ error: 'El nombre es obligatorio' })
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(80, 'El nombre no puede pasar de 80 caracteres'),
  correo: esquemaCorreo,
  contrasena: z
    .string({ error: 'La contraseña es obligatoria' })
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña no puede pasar de 72 caracteres')
    .regex(/[A-Za-z]/, 'La contraseña debe incluir al menos una letra')
    .regex(/\d/, 'La contraseña debe incluir al menos un número'),
})

const esquemaLogin = z.object({
  correo: esquemaCorreo,
  contrasena: z.string({ error: 'La contraseña es obligatoria' }).min(1, 'La contraseña es obligatoria'),
})

const datosPublicos = { id: true, nombre: true, correo: true, rol: true } as const

rutasAuth.post('/registro', async (req, res) => {
  const datos = esquemaRegistro.parse(req.body)

  const existente = await prisma.usuario.findUnique({ where: { correo: datos.correo } })
  if (existente) throw new ErrorHttp(409, 'Ya existe una cuenta con ese correo')

  const usuario = await prisma.usuario.create({
    data: {
      nombre: datos.nombre,
      correo: datos.correo,
      contrasenaHash: await bcrypt.hash(datos.contrasena, 10),
    },
    select: datosPublicos,
  })

  registrar(req, 'REGISTRO', { usuarioId: usuario.id })
  res.status(201).json({ token: firmarToken(usuario.id), usuario })
})

rutasAuth.post('/login', async (req, res) => {
  const datos = esquemaLogin.parse(req.body)

  const usuario = await prisma.usuario.findUnique({ where: { correo: datos.correo } })
  const contrasenaCorrecta = usuario && (await bcrypt.compare(datos.contrasena, usuario.contrasenaHash))
  if (!usuario || !contrasenaCorrecta) {
    registrar(req, 'INICIO_SESION_FALLIDO', { usuarioId: usuario?.id ?? null, detalle: datos.correo })
    throw new ErrorHttp(401, 'Correo o contraseña incorrectos')
  }

  registrar(req, 'INICIO_SESION', { usuarioId: usuario.id })

  res.json({
    token: firmarToken(usuario.id),
    usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol },
  })
})

rutasAuth.get('/yo', autenticar, async (req, res) => {
  const usuario = usuarioActual(req)
  res.json({ usuario, uso: await calcularUso(usuario.id) })
})
