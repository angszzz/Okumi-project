import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { Encabezado } from '../componentes/Encabezado'
import { useAuth } from '../contexto/AuthContext'
import { solicitar } from '../lib/api'
import type { RegistroAuditoria, ResumenAdmin, UsuarioAdmin } from '../lib/api'
import { formatearBytes, formatearFecha, formatearFechaHora } from '../lib/formato'

const MB = 1024 * 1024
const cuotas = [256 * MB, 512 * MB, 1024 * MB, 1536 * MB]

const nombresAccion: Record<string, string> = {
  REGISTRO: 'Registro',
  INICIO_SESION: 'Inicio de sesión',
  INICIO_SESION_FALLIDO: 'Inicio fallido',
  SUBIR: 'Subida',
  DESCARGAR: 'Descarga',
  DESCARGA_PUBLICA: 'Descarga pública',
  RENOMBRAR: 'Renombrar',
  MOVER: 'Mover',
  ETIQUETAR: 'Etiquetas',
  ELIMINAR: 'Eliminar archivo',
  CREAR_CARPETA: 'Crear carpeta',
  RENOMBRAR_CARPETA: 'Renombrar carpeta',
  ELIMINAR_CARPETA: 'Eliminar carpeta',
  COMPARTIR: 'Compartir',
  DEJAR_DE_COMPARTIR: 'Dejar de compartir',
  CREAR_ENLACE: 'Crear enlace',
  ELIMINAR_ENLACE: 'Eliminar enlace',
  CAMBIAR_USUARIO: 'Cambio de usuario',
}

const accionesPeligro = new Set(['INICIO_SESION_FALLIDO', 'ELIMINAR', 'ELIMINAR_CARPETA'])

function Tarjeta({ titulo, valor, detalle }: { titulo: string; valor: string | number; detalle?: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{titulo}</p>
      <p className="mt-1 text-2xl font-semibold">{valor}</p>
      {detalle && <p className="mt-0.5 text-xs text-slate-500">{detalle}</p>}
    </div>
  )
}

export function Admin() {
  const { usuario } = useAuth()
  const [resumen, setResumen] = useState<ResumenAdmin | null>(null)
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([])
  const [registros, setRegistros] = useState<RegistroAuditoria[]>([])
  const [filtroAccion, setFiltroAccion] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [error, setError] = useState<string | null>(null)

  const cargarGeneral = useCallback(async () => {
    try {
      const [datosResumen, datosUsuarios] = await Promise.all([
        solicitar<ResumenAdmin>('/admin/resumen'),
        solicitar<UsuarioAdmin[]>('/admin/usuarios'),
      ])
      setResumen(datosResumen)
      setUsuarios(datosUsuarios)
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : 'No se pudo cargar')
    }
  }, [])

  const cargarAuditoria = useCallback(async () => {
    const parametros = new URLSearchParams()
    if (filtroAccion) parametros.set('accion', filtroAccion)
    if (busqueda.trim()) parametros.set('q', busqueda.trim())
    try {
      setRegistros(await solicitar<RegistroAuditoria[]>(`/admin/auditoria?${parametros}`))
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : 'No se pudo cargar la auditoría')
    }
  }, [filtroAccion, busqueda])

  useEffect(() => {
    cargarGeneral()
  }, [cargarGeneral])

  useEffect(() => {
    const temporizador = setTimeout(cargarAuditoria, 300)
    return () => clearTimeout(temporizador)
  }, [cargarAuditoria])

  if (usuario?.rol !== 'ADMIN') return <Navigate to="/" replace />

  const cambiarUsuario = async (id: string, cambios: { cuotaBytes?: number; rol?: string }) => {
    try {
      setError(null)
      await solicitar(`/admin/usuarios/${id}`, { method: 'PATCH', body: JSON.stringify(cambios) })
      await Promise.all([cargarGeneral(), cargarAuditoria()])
    } catch (excepcion) {
      setError(excepcion instanceof Error ? excepcion.message : 'No se pudo guardar el cambio')
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Encabezado />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-6">
        {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

        {resumen && (
          <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <Tarjeta titulo="Usuarios" valor={resumen.usuarios} />
            <Tarjeta titulo="Archivos" valor={resumen.archivos}
              detalle={resumen.porEstado.ERROR ? `${resumen.porEstado.ERROR} con error` : undefined} />
            <Tarjeta titulo="Almacenamiento" valor={formatearBytes(resumen.almacenamientoBytes)} />
            <Tarjeta titulo="Descargas" valor={resumen.descargas} />
            <Tarjeta titulo="Compartidos" valor={resumen.compartidos} />
            <Tarjeta titulo="Enlaces activos" valor={resumen.enlacesVigentes} />
          </section>
        )}

        <section>
          <h2 className="text-lg font-semibold">Usuarios y cuotas</h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/50">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-slate-800 text-left text-xs tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Usuario</th>
                  <th className="px-4 py-2.5 font-medium">Archivos</th>
                  <th className="px-4 py-2.5 font-medium">Uso</th>
                  <th className="px-4 py-2.5 font-medium">Cuota</th>
                  <th className="px-4 py-2.5 font-medium">Rol</th>
                  <th className="px-4 py-2.5 font-medium">Alta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {usuarios.map((fila) => {
                  const porcentaje = Math.min(100, (fila.usadoBytes / fila.cuotaBytes) * 100)
                  return (
                    <tr key={fila.id}>
                      <td className="px-4 py-3">
                        <p>{fila.nombre}</p>
                        <p className="text-xs text-slate-500">{fila.correo}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{fila.archivos}</td>
                      <td className="px-4 py-3">
                        <p className="text-slate-300">{formatearBytes(fila.usadoBytes)}</p>
                        <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                          <div className={`h-full ${porcentaje > 90 ? 'bg-red-500' : 'bg-sky-500'}`} style={{ width: `${Math.max(porcentaje, 1)}%` }} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={fila.cuotaBytes}
                          onChange={(evento) => cambiarUsuario(fila.id, { cuotaBytes: Number(evento.target.value) })}
                          aria-label={`Cuota de ${fila.nombre}`}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 outline-none focus:border-sky-500"
                        >
                          {!cuotas.includes(fila.cuotaBytes) && <option value={fila.cuotaBytes}>{formatearBytes(fila.cuotaBytes)}</option>}
                          {cuotas.map((cuota) => <option key={cuota} value={cuota}>{formatearBytes(cuota)}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={fila.rol}
                          disabled={fila.id === usuario.id}
                          onChange={(evento) => cambiarUsuario(fila.id, { rol: evento.target.value })}
                          aria-label={`Rol de ${fila.nombre}`}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 outline-none focus:border-sky-500 disabled:opacity-60"
                        >
                          <option value="USUARIO">Usuario</option>
                          <option value="ADMIN">Administrador</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-slate-400">{formatearFecha(fila.creadoEn)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Registro de actividad</h2>
              <p className="text-sm text-slate-400">Últimas 200 acciones realizadas en la plataforma.</p>
            </div>
            <div className="flex gap-2">
              <input
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                placeholder="Buscar usuario o detalle"
                aria-label="Buscar en la actividad"
                className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 outline-none focus:border-sky-500"
              />
              <select
                value={filtroAccion}
                onChange={(evento) => setFiltroAccion(evento.target.value)}
                aria-label="Filtrar por acción"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 outline-none focus:border-sky-500"
              >
                <option value="">Todas las acciones</option>
                {Object.entries(nombresAccion).map(([clave, texto]) => <option key={clave} value={clave}>{texto}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/50">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-slate-800 text-left text-xs tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Fecha</th>
                  <th className="px-4 py-2.5 font-medium">Usuario</th>
                  <th className="px-4 py-2.5 font-medium">Acción</th>
                  <th className="px-4 py-2.5 font-medium">Detalle</th>
                  <th className="px-4 py-2.5 font-medium">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {registros.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">No hay registros con ese filtro.</td></tr>
                )}
                {registros.map((registro) => (
                  <tr key={registro.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-400">{formatearFechaHora(registro.fecha)}</td>
                    <td className="px-4 py-2.5">{registro.usuario?.nombre ?? <span className="text-slate-500">Anónimo</span>}</td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-xs whitespace-nowrap ${
                        accionesPeligro.has(registro.accion) ? 'bg-red-500/15 text-red-300' : 'bg-slate-800 text-slate-300'}`}>
                        {nombresAccion[registro.accion] ?? registro.accion}
                      </span>
                    </td>
                    <td className="max-w-80 truncate px-4 py-2.5 text-slate-300" title={registro.detalle ?? undefined}>{registro.detalle ?? '—'}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{registro.ip ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  )
}
