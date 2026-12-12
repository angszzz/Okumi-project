import { useCallback, useEffect, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { DialogoConfirmar, DialogoNombre } from '../componentes/Dialogo'
import { Encabezado } from '../componentes/Encabezado'
import { Miniatura } from '../componentes/explorador/Miniatura'
import { PanelSubidas } from '../componentes/explorador/PanelSubidas'
import type { Subida } from '../componentes/explorador/PanelSubidas'
import { DialogoCompartir } from '../componentes/explorador/DialogoCompartir'
import { DialogoEtiquetas } from '../componentes/explorador/DialogoEtiquetas'
import { DialogoMover } from '../componentes/explorador/DialogoMover'
import { MenuAcciones } from '../componentes/MenuAcciones'
import { EstadoProceso } from '../componentes/explorador/EstadoProceso'
import { VistaPrevia } from '../componentes/explorador/VistaPrevia'
import {
  IconoBasura, IconoBuscar, IconoCarpeta, IconoCasa, IconoCompartir, IconoDescargar, IconoEtiqueta, IconoFlecha, IconoLapiz, IconoMas, IconoMover, IconoSubir,
} from '../componentes/Iconos'
import { useAuth } from '../contexto/AuthContext'
import { descargarArchivo, estaProcesando, solicitar, subirArchivo } from '../lib/api'
import type { Archivo, Carpeta, ContenidoCarpeta, EtiquetaResumen } from '../lib/api'
import { formatearBytes, formatearFecha, tieneVistaPrevia, validarNombre } from '../lib/formato'

type Accion =
  | { tipo: 'nueva-carpeta' }
  | { tipo: 'renombrar-carpeta'; carpeta: Carpeta }
  | { tipo: 'renombrar-archivo'; archivo: Archivo }
  | { tipo: 'eliminar-carpeta'; carpeta: Carpeta }
  | { tipo: 'eliminar-archivo'; archivo: Archivo }
  | { tipo: 'vista'; archivo: Archivo }
  | { tipo: 'compartir'; archivo: Archivo }
  | { tipo: 'etiquetas'; archivo: Archivo }
  | { tipo: 'mover'; archivo: Archivo }

type Aviso = { tipo: 'exito' | 'error'; texto: string }

const filtrosTipo = [
  { valor: '', texto: 'Todos los tipos' },
  { valor: 'imagen', texto: 'Imágenes' },
  { valor: 'documento', texto: 'Documentos' },
  { valor: 'audio', texto: 'Audio' },
  { valor: 'video', texto: 'Video' },
  { valor: 'otro', texto: 'Comprimidos' },
]

export function Explorador() {
  const { carpetaId = null } = useParams()
  const navegar = useNavigate()
  const { refrescarUso } = useAuth()

  const [contenido, setContenido] = useState<ContenidoCarpeta | null>(null)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [busquedaAplicada, setBusquedaAplicada] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const [filtroEtiqueta, setFiltroEtiqueta] = useState('')
  const [etiquetas, setEtiquetas] = useState<EtiquetaResumen[]>([])
  const [accion, setAccion] = useState<Accion | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [subidas, setSubidas] = useState<Subida[]>([])
  const [arrastrando, setArrastrando] = useState(false)
  const selectorArchivos = useRef<HTMLInputElement>(null)
  const contadorArrastre = useRef(0)

  const cargar = useCallback(async () => {
    const parametros = new URLSearchParams()
    if (busquedaAplicada) parametros.set('q', busquedaAplicada)
    if (filtroTipo) parametros.set('tipo', filtroTipo)
    if (filtroEtiqueta) parametros.set('etiqueta', filtroEtiqueta)
    if (!busquedaAplicada && !filtroTipo && !filtroEtiqueta && carpetaId) parametros.set('carpetaId', carpetaId)

    try {
      setErrorCarga(null)
      setContenido(await solicitar<ContenidoCarpeta>(`/carpetas/explorar?${parametros}`))
    } catch (excepcion) {
      setErrorCarga(excepcion instanceof Error ? excepcion.message : 'No se pudo cargar')
    } finally {
      setCargando(false)
    }
  }, [carpetaId, busquedaAplicada, filtroTipo, filtroEtiqueta])

  const cargarEtiquetas = useCallback(() => {
    solicitar<EtiquetaResumen[]>('/archivos/etiquetas').then(setEtiquetas).catch(() => setEtiquetas([]))
  }, [])

  useEffect(cargarEtiquetas, [cargarEtiquetas])

  useEffect(() => {
    setCargando(true)
    cargar()
  }, [cargar])

  const hayPendientes = contenido?.archivos.some(estaProcesando) ?? false
  useEffect(() => {
    if (!hayPendientes) return
    const intervalo = setInterval(cargar, 2000)
    return () => clearInterval(intervalo)
  }, [hayPendientes, cargar])

  const reprocesar = async (archivo: Archivo) => {
    try {
      await solicitar(`/archivos/${archivo.id}/reprocesar`, { method: 'POST' })
      await cargar()
    } catch (excepcion) {
      avisar('error', excepcion instanceof Error ? excepcion.message : 'No se pudo reintentar')
    }
  }

  useEffect(() => {
    const temporizador = setTimeout(() => setBusquedaAplicada(busqueda.trim()), 300)
    return () => clearTimeout(temporizador)
  }, [busqueda])

  useEffect(() => {
    if (!aviso) return
    const temporizador = setTimeout(() => setAviso(null), 3500)
    return () => clearTimeout(temporizador)
  }, [aviso])

  const avisar = (tipo: Aviso['tipo'], texto: string) => setAviso({ tipo, texto })
  const actualizarTodo = async () => {
    await Promise.all([cargar(), refrescarUso()])
  }

  const subir = async (archivos: FileList | File[]) => {
    const lista = Array.from(archivos)
    if (lista.length === 0) return
    const destino = contenido?.busqueda ? null : carpetaId

    const nuevas: Subida[] = lista.map((archivo) => ({
      id: crypto.randomUUID(),
      nombre: archivo.name,
      progreso: 0,
      estado: 'subiendo',
    }))
    setSubidas((actuales) => [...actuales.filter((subida) => subida.estado === 'subiendo'), ...nuevas])

    const actualizar = (id: string, cambios: Partial<Subida>) =>
      setSubidas((actuales) => actuales.map((subida) => (subida.id === id ? { ...subida, ...cambios } : subida)))

    for (const [indice, archivo] of lista.entries()) {
      const id = nuevas[indice]!.id
      try {
        await subirArchivo(archivo, destino, (progreso) => actualizar(id, { progreso }))
        actualizar(id, { estado: 'listo', progreso: 100 })
      } catch (excepcion) {
        actualizar(id, { estado: 'error', error: excepcion instanceof Error ? excepcion.message : 'No se pudo subir' })
      }
    }
    await actualizarTodo()
  }

  const alSoltar = (evento: DragEvent) => {
    evento.preventDefault()
    contadorArrastre.current = 0
    setArrastrando(false)
    if (evento.dataTransfer.files.length > 0) subir(evento.dataTransfer.files)
  }

  const abrirArchivo = (archivo: Archivo) => {
    if (tieneVistaPrevia(archivo.tipoMime)) setAccion({ tipo: 'vista', archivo })
    else descargarArchivo(archivo).catch((e: Error) => avisar('error', e.message))
  }

  const limpiarBusqueda = () => {
    setBusqueda('')
    setBusquedaAplicada('')
    setFiltroTipo('')
    setFiltroEtiqueta('')
  }

  const enBusqueda = Boolean(busquedaAplicada || filtroTipo || filtroEtiqueta)
  const vacio = contenido && contenido.subcarpetas.length === 0 && contenido.archivos.length === 0

  return (
    <div
      className="flex min-h-screen flex-col"
      onDragEnter={(evento) => {
        if (!evento.dataTransfer.types.includes('Files')) return
        contadorArrastre.current++
        setArrastrando(true)
      }}
      onDragLeave={() => {
        contadorArrastre.current--
        if (contadorArrastre.current <= 0) setArrastrando(false)
      }}
      onDragOver={(evento) => evento.preventDefault()}
      onDrop={alSoltar}
    >
      <Encabezado alIrInicio={limpiarBusqueda} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row">
            <label className="relative flex-1 sm:max-w-sm">
              <IconoBuscar className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" />
              <input
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                placeholder="Buscar en todos tus archivos"
                aria-label="Buscar archivos"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2.5 pr-3 pl-9 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30"
              />
            </label>
            <select
              value={filtroTipo}
              onChange={(evento) => setFiltroTipo(evento.target.value)}
              aria-label="Filtrar por tipo"
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 outline-none focus:border-sky-500"
            >
              {filtrosTipo.map((filtro) => <option key={filtro.valor} value={filtro.valor}>{filtro.texto}</option>)}
            </select>
            {(etiquetas.length > 0 || filtroEtiqueta) && (
              <select
                value={filtroEtiqueta}
                onChange={(evento) => setFiltroEtiqueta(evento.target.value)}
                aria-label="Filtrar por etiqueta"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 outline-none focus:border-sky-500"
              >
                <option value="">Todas las etiquetas</option>
                {etiquetas.map((etiqueta) => <option key={etiqueta.nombre} value={etiqueta.nombre}>#{etiqueta.nombre} ({etiqueta.total})</option>)}
              </select>
            )}
          </div>
          <div className="flex gap-2">
            <button className="boton-secundario flex-1 lg:flex-none" onClick={() => setAccion({ tipo: 'nueva-carpeta' })} disabled={enBusqueda}>
              <IconoMas className="size-4" /> Nueva carpeta
            </button>
            <button className="boton-primario flex-1 lg:flex-none" onClick={() => selectorArchivos.current?.click()}>
              <IconoSubir className="size-4" /> Subir
            </button>
            <input
              ref={selectorArchivos}
              type="file"
              multiple
              hidden
              onChange={(evento) => {
                if (evento.target.files) subir(evento.target.files)
                evento.target.value = ''
              }}
            />
          </div>
        </div>

        <nav className="mt-6 flex flex-wrap items-center gap-1 text-sm" aria-label="Ruta">
          {enBusqueda ? (
            <>
              <span className="text-slate-300">
                Resultados de búsqueda{filtroEtiqueta && <> con la etiqueta <span className="text-sky-300">#{filtroEtiqueta}</span></>}
              </span>
              <button onClick={limpiarBusqueda} className="ml-2 text-sky-400 hover:text-sky-300">Limpiar</button>
            </>
          ) : (
            <>
              <Link to="/" className="flex items-center gap-1.5 rounded-md px-2 py-1 text-slate-300 hover:bg-slate-800">
                <IconoCasa className="size-4" /> Mis archivos
              </Link>
              {contenido?.ruta.map((parte, indice) => (
                <span key={parte.id} className="flex items-center gap-1">
                  <IconoFlecha className="size-4 text-slate-600" />
                  {indice === contenido.ruta.length - 1 ? (
                    <span className="px-2 py-1 font-medium">{parte.nombre}</span>
                  ) : (
                    <Link to={`/carpeta/${parte.id}`} className="rounded-md px-2 py-1 text-slate-300 hover:bg-slate-800">{parte.nombre}</Link>
                  )}
                </span>
              ))}
            </>
          )}
        </nav>

        <section className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/50">
          <div className="hidden grid-cols-[1fr_7rem_8rem_10rem] gap-4 border-b border-slate-800 px-4 py-2.5 text-xs font-medium tracking-wide text-slate-500 uppercase md:grid">
            <span>Nombre</span><span>Tamaño</span><span>Modificado</span><span className="text-right">Acciones</span>
          </div>

          {cargando && !contenido && (
            <div className="grid place-items-center py-20">
              <div className="size-8 animate-spin rounded-full border-2 border-slate-700 border-t-sky-500" />
            </div>
          )}

          {errorCarga && (
            <div className="px-4 py-16 text-center">
              <p className="text-red-400">{errorCarga}</p>
              <button onClick={() => (carpetaId ? navegar('/') : cargar())} className="boton-secundario mt-4">
                {carpetaId ? 'Volver al inicio' : 'Reintentar'}
              </button>
            </div>
          )}

          {!errorCarga && vacio && (
            <div className="px-4 py-20 text-center text-slate-400">
              <IconoSubir className="mx-auto mb-3 size-10 text-slate-600" />
              {enBusqueda ? 'No se encontraron archivos.' : 'Esta carpeta está vacía. Arrastra archivos aquí o usa el botón Subir.'}
            </div>
          )}

          {!errorCarga && contenido && (
            <ul className={`divide-y divide-slate-800 transition-opacity ${cargando ? 'opacity-60' : ''}`}>
              {contenido.subcarpetas.map((carpeta) => (
                <li key={carpeta.id} className="group grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 hover:bg-slate-800/40 md:grid-cols-[1fr_7rem_8rem_9rem]">
                  <button onClick={() => navegar(`/carpeta/${carpeta.id}`)} className="flex min-w-0 items-center gap-3 text-left">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sky-500/15 text-sky-300">
                      <IconoCarpeta className="size-5" />
                    </span>
                    <span className="truncate font-medium">{carpeta.nombre}</span>
                  </button>
                  <span className="hidden text-sm text-slate-500 md:block">—</span>
                  <span className="hidden text-sm text-slate-400 md:block">{formatearFecha(carpeta.creadoEn)}</span>
                  <div className="flex justify-end gap-1 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
                    <button className="boton-icono" title="Renombrar" aria-label={`Renombrar ${carpeta.nombre}`}
                      onClick={() => setAccion({ tipo: 'renombrar-carpeta', carpeta })}><IconoLapiz className="size-4" /></button>
                    <button className="boton-icono hover:text-red-400" title="Eliminar" aria-label={`Eliminar ${carpeta.nombre}`}
                      onClick={() => setAccion({ tipo: 'eliminar-carpeta', carpeta })}><IconoBasura className="size-4" /></button>
                  </div>
                </li>
              ))}
              {contenido.archivos.map((archivo) => (
                <li key={archivo.id} className="group grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 hover:bg-slate-800/40 md:grid-cols-[1fr_7rem_8rem_9rem]">
                  <button onClick={() => abrirArchivo(archivo)} className="flex min-w-0 items-center gap-3 text-left">
                    <Miniatura archivo={archivo} />
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate">{archivo.nombre}</span>
                        <EstadoProceso archivo={archivo} />
                      </span>
                      {archivo.etiquetas.length > 0 && (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {archivo.etiquetas.map((etiqueta) => (
                            <span
                              key={etiqueta}
                              onClick={(evento) => {
                                evento.stopPropagation()
                                setFiltroEtiqueta(etiqueta)
                              }}
                              className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300 hover:bg-sky-500/20 hover:text-sky-200"
                            >
                              #{etiqueta}
                            </span>
                          ))}
                        </span>
                      )}
                      <span className="block text-xs text-slate-500 md:hidden">
                        {formatearBytes(archivo.tamanoBytes)} · {formatearFecha(archivo.actualizadoEn)}
                      </span>
                    </span>
                  </button>
                  <span className="hidden text-sm text-slate-400 md:block">{formatearBytes(archivo.tamanoBytes)}</span>
                  <span className="hidden text-sm text-slate-400 md:block">{formatearFecha(archivo.actualizadoEn)}</span>
                  <div className="flex justify-end gap-1 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
                    {archivo.estado === 'ERROR' && (
                      <button className="rounded-lg px-2 text-xs text-red-300 hover:bg-slate-800" onClick={() => reprocesar(archivo)}>Reintentar</button>
                    )}
                    <button className="boton-icono" title="Descargar" aria-label={`Descargar ${archivo.nombre}`}
                      onClick={() => descargarArchivo(archivo).catch((e: Error) => avisar('error', e.message))}><IconoDescargar className="size-4" /></button>
                    <button className="boton-icono" title="Compartir" aria-label={`Compartir ${archivo.nombre}`}
                      onClick={() => setAccion({ tipo: 'compartir', archivo })}><IconoCompartir className="size-4" /></button>
                    <MenuAcciones
                      etiqueta={`Más opciones de ${archivo.nombre}`}
                      opciones={[
                        { texto: 'Renombrar', icono: <IconoLapiz className="size-4" />, alElegir: () => setAccion({ tipo: 'renombrar-archivo', archivo }) },
                        { texto: 'Mover', icono: <IconoMover className="size-4" />, alElegir: () => setAccion({ tipo: 'mover', archivo }) },
                        { texto: 'Etiquetas', icono: <IconoEtiqueta className="size-4" />, alElegir: () => setAccion({ tipo: 'etiquetas', archivo }) },
                        { texto: 'Eliminar', icono: <IconoBasura className="size-4" />, alElegir: () => setAccion({ tipo: 'eliminar-archivo', archivo }), peligro: true },
                      ]}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {arrastrando && (
        <div className="pointer-events-none fixed inset-0 z-30 grid place-items-center bg-sky-500/10 backdrop-blur-[2px]">
          <div className="rounded-2xl border-2 border-dashed border-sky-400 bg-slate-900/90 px-10 py-8 text-center">
            <IconoSubir className="mx-auto mb-2 size-10 text-sky-400" />
            <p className="font-medium">Suelta para subir {contenido?.carpeta ? `a "${contenido.carpeta.nombre}"` : 'a Mis archivos'}</p>
          </div>
        </div>
      )}

      {aviso && (
        <div role="status" className={`fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg ${
          aviso.tipo === 'exito' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
          {aviso.texto}
        </div>
      )}

      <PanelSubidas subidas={subidas} alLimpiar={() => setSubidas([])} />

      {accion?.tipo === 'nueva-carpeta' && (
        <DialogoNombre
          titulo="Nueva carpeta"
          textoBoton="Crear"
          validar={(valor) => validarNombre(valor, 100)}
          alCerrar={() => setAccion(null)}
          alGuardar={async (nombre) => {
            await solicitar('/carpetas', { method: 'POST', body: JSON.stringify({ nombre, carpetaPadreId: carpetaId }) })
            avisar('exito', 'Carpeta creada')
            await cargar()
          }}
        />
      )}

      {accion?.tipo === 'renombrar-carpeta' && (
        <DialogoNombre
          titulo="Renombrar carpeta"
          textoBoton="Guardar"
          valorInicial={accion.carpeta.nombre}
          validar={(valor) => validarNombre(valor, 100)}
          alCerrar={() => setAccion(null)}
          alGuardar={async (nombre) => {
            await solicitar(`/carpetas/${accion.carpeta.id}`, { method: 'PATCH', body: JSON.stringify({ nombre }) })
            avisar('exito', 'Carpeta renombrada')
            await cargar()
          }}
        />
      )}

      {accion?.tipo === 'renombrar-archivo' && (
        <DialogoNombre
          titulo="Renombrar archivo"
          textoBoton="Guardar"
          valorInicial={accion.archivo.nombre}
          validar={(valor) => validarNombre(valor, 255)}
          alCerrar={() => setAccion(null)}
          alGuardar={async (nombre) => {
            await solicitar(`/archivos/${accion.archivo.id}`, { method: 'PATCH', body: JSON.stringify({ nombre }) })
            avisar('exito', 'Archivo renombrado')
            await cargar()
          }}
        />
      )}

      {accion?.tipo === 'eliminar-carpeta' && (
        <DialogoConfirmar
          titulo="Eliminar carpeta"
          textoBoton="Eliminar"
          mensaje={<>Se eliminará <strong className="text-slate-100">{accion.carpeta.nombre}</strong> junto con todas sus subcarpetas y archivos. Esta acción no se puede deshacer.</>}
          alCerrar={() => setAccion(null)}
          alConfirmar={async () => {
            await solicitar(`/carpetas/${accion.carpeta.id}`, { method: 'DELETE' })
            avisar('exito', 'Carpeta eliminada')
            await actualizarTodo()
          }}
        />
      )}

      {accion?.tipo === 'eliminar-archivo' && (
        <DialogoConfirmar
          titulo="Eliminar archivo"
          textoBoton="Eliminar"
          mensaje={<>Se eliminará <strong className="text-slate-100">{accion.archivo.nombre}</strong>. Esta acción no se puede deshacer.</>}
          alCerrar={() => setAccion(null)}
          alConfirmar={async () => {
            await solicitar(`/archivos/${accion.archivo.id}`, { method: 'DELETE' })
            avisar('exito', 'Archivo eliminado')
            await actualizarTodo()
            cargarEtiquetas()
          }}
        />
      )}

      {accion?.tipo === 'vista' && <VistaPrevia archivo={accion.archivo} alCerrar={() => setAccion(null)} />}
      {accion?.tipo === 'compartir' && <DialogoCompartir archivo={accion.archivo} alCerrar={() => setAccion(null)} />}
      {accion?.tipo === 'etiquetas' && (
        <DialogoEtiquetas
          archivo={accion.archivo}
          alCerrar={() => setAccion(null)}
          alGuardar={() => {
            avisar('exito', 'Etiquetas guardadas')
            cargar()
            cargarEtiquetas()
          }}
        />
      )}
      {accion?.tipo === 'mover' && (
        <DialogoMover
          archivo={accion.archivo}
          alCerrar={() => setAccion(null)}
          alMover={(destino) => {
            avisar('exito', `Movido a ${destino}`)
            cargar()
          }}
        />
      )}
    </div>
  )
}
