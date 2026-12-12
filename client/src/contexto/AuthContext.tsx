import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { solicitar, token } from '../lib/api'
import type { Uso, Usuario } from '../lib/api'

type RespuestaSesion = { token: string; usuario: Usuario }

type ValorAuth = {
  usuario: Usuario | null
  uso: Uso | null
  cargando: boolean
  iniciarSesion: (correo: string, contrasena: string) => Promise<void>
  registrarse: (nombre: string, correo: string, contrasena: string) => Promise<void>
  cerrarSesion: () => void
  refrescarUso: () => Promise<void>
}

const ContextoAuth = createContext<ValorAuth | null>(null)

export function ProveedorAuth({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [uso, setUso] = useState<Uso | null>(null)
  const [cargando, setCargando] = useState(() => token.leer() !== null)

  const cargarSesion = useCallback(async () => {
    const datos = await solicitar<{ usuario: Usuario; uso: Uso }>('/auth/yo')
    setUsuario(datos.usuario)
    setUso(datos.uso)
  }, [])

  useEffect(() => {
    if (!token.leer()) return
    cargarSesion()
      .catch(() => token.borrar())
      .finally(() => setCargando(false))
  }, [cargarSesion])

  useEffect(() => {
    const alExpirar = () => {
      setUsuario(null)
      setUso(null)
    }
    window.addEventListener('okumi:sesion-expirada', alExpirar)
    return () => window.removeEventListener('okumi:sesion-expirada', alExpirar)
  }, [])

  const guardarSesion = async (respuesta: RespuestaSesion) => {
    token.guardar(respuesta.token)
    setUsuario(respuesta.usuario)
    await cargarSesion()
  }

  const valor: ValorAuth = {
    usuario,
    uso,
    cargando,
    iniciarSesion: async (correo, contrasena) => {
      await guardarSesion(
        await solicitar<RespuestaSesion>('/auth/login', { method: 'POST', body: JSON.stringify({ correo, contrasena }) }),
      )
    },
    registrarse: async (nombre, correo, contrasena) => {
      await guardarSesion(
        await solicitar<RespuestaSesion>('/auth/registro', {
          method: 'POST',
          body: JSON.stringify({ nombre, correo, contrasena }),
        }),
      )
    },
    cerrarSesion: () => {
      token.borrar()
      setUsuario(null)
      setUso(null)
    },
    refrescarUso: async () => {
      const datos = await solicitar<{ usuario: Usuario; uso: Uso }>('/auth/yo')
      setUso(datos.uso)
    },
  }

  return <ContextoAuth.Provider value={valor}>{children}</ContextoAuth.Provider>
}

export function useAuth() {
  const valor = useContext(ContextoAuth)
  if (!valor) throw new Error('useAuth debe usarse dentro de ProveedorAuth')
  return valor
}
