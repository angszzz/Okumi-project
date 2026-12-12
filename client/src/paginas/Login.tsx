import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { Campo } from '../componentes/Campo'
import { useAuth } from '../contexto/AuthContext'
import { DisenoAcceso } from './DisenoAcceso'

const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function Login() {
  const { iniciarSesion } = useAuth()
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [errores, setErrores] = useState<{ correo?: string; contrasena?: string }>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    const nuevosErrores: typeof errores = {}
    if (!formatoCorreo.test(correo.trim())) nuevosErrores.correo = 'Escribe un correo válido'
    if (!contrasena) nuevosErrores.contrasena = 'Escribe tu contraseña'
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return

    setEnviando(true)
    setErrorGeneral(null)
    try {
      await iniciarSesion(correo.trim(), contrasena)
    } catch (excepcion) {
      setErrorGeneral(excepcion instanceof Error ? excepcion.message : 'No se pudo iniciar sesión')
      setEnviando(false)
    }
  }

  return (
    <DisenoAcceso titulo="Inicia sesión" subtitulo="Entra para ver y compartir tus archivos">
      <form onSubmit={enviar} noValidate className="space-y-4">
        {errorGeneral && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{errorGeneral}</p>}
        <Campo etiqueta="Correo" name="correo" type="email" autoComplete="email" value={correo}
          onChange={(e) => setCorreo(e.target.value)} error={errores.correo} placeholder="tu@correo.com" />
        <Campo etiqueta="Contraseña" name="contrasena" type="password" autoComplete="current-password" value={contrasena}
          onChange={(e) => setContrasena(e.target.value)} error={errores.contrasena} />
        <button type="submit" disabled={enviando} className="boton-primario w-full">
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-400">
        ¿No tienes cuenta? <Link to="/registro" className="font-medium text-sky-400 hover:text-sky-300">Regístrate</Link>
      </p>
    </DisenoAcceso>
  )
}
