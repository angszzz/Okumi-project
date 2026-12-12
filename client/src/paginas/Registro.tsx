import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link } from 'react-router'
import { Campo } from '../componentes/Campo'
import { useAuth } from '../contexto/AuthContext'
import { DisenoAcceso } from './DisenoAcceso'

type Formulario = { nombre: string; correo: string; contrasena: string; confirmacion: string }
type Errores = Partial<Record<keyof Formulario, string>>

const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validar(datos: Formulario): Errores {
  const errores: Errores = {}
  if (datos.nombre.trim().length < 2) errores.nombre = 'El nombre debe tener al menos 2 caracteres'
  if (!formatoCorreo.test(datos.correo.trim())) errores.correo = 'Escribe un correo válido'
  if (datos.contrasena.length < 8) errores.contrasena = 'Debe tener al menos 8 caracteres'
  else if (!/[A-Za-z]/.test(datos.contrasena) || !/\d/.test(datos.contrasena)) errores.contrasena = 'Debe incluir letras y números'
  if (datos.confirmacion !== datos.contrasena) errores.confirmacion = 'Las contraseñas no coinciden'
  return errores
}

export function Registro() {
  const { registrarse } = useAuth()
  const [datos, setDatos] = useState<Formulario>({ nombre: '', correo: '', contrasena: '', confirmacion: '' })
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const cambiar = (campo: keyof Formulario) => (evento: ChangeEvent<HTMLInputElement>) => {
    setDatos({ ...datos, [campo]: evento.target.value })
    if (errores[campo]) setErrores({ ...errores, [campo]: undefined })
  }

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    const nuevosErrores = validar(datos)
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    setEnviando(true)
    setErrorGeneral(null)
    try {
      await registrarse(datos.nombre.trim(), datos.correo.trim(), datos.contrasena)
    } catch (excepcion) {
      setErrorGeneral(excepcion instanceof Error ? excepcion.message : 'No se pudo crear la cuenta')
      setEnviando(false)
    }
  }

  return (
    <DisenoAcceso titulo="Crea tu cuenta" subtitulo="Tendrás 1 GB de espacio para tus archivos">
      <form onSubmit={enviar} noValidate className="space-y-4">
        {errorGeneral && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{errorGeneral}</p>}
        <Campo etiqueta="Nombre" name="nombre" autoComplete="name" value={datos.nombre} onChange={cambiar('nombre')} error={errores.nombre} />
        <Campo etiqueta="Correo" name="correo" type="email" autoComplete="email" value={datos.correo} onChange={cambiar('correo')}
          error={errores.correo} placeholder="tu@correo.com" />
        <Campo etiqueta="Contraseña" name="contrasena" type="password" autoComplete="new-password" value={datos.contrasena}
          onChange={cambiar('contrasena')} error={errores.contrasena} placeholder="Mínimo 8, con letras y números" />
        <Campo etiqueta="Confirmar contraseña" name="confirmacion" type="password" autoComplete="new-password" value={datos.confirmacion}
          onChange={cambiar('confirmacion')} error={errores.confirmacion} />
        <button type="submit" disabled={enviando} className="boton-primario w-full">
          {enviando ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        ¿Ya tienes cuenta? <Link to="/login" className="font-medium text-sky-400 hover:text-sky-300">Inicia sesión</Link>
      </p>
    </DisenoAcceso>
  )
}
