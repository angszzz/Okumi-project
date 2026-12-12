const CLAVE_TOKEN = 'okumi_token'

export type Rol = 'USUARIO' | 'ADMIN'
export type EstadoArchivo = 'EN_COLA' | 'PROCESANDO' | 'LISTO' | 'ERROR'

export type Usuario = { id: string; nombre: string; correo: string; rol: Rol }
export type Uso = { usadoBytes: number; cuotaBytes: number }
export type Carpeta = { id: string; nombre: string; carpetaPadreId: string | null; creadoEn: string }
export type Archivo = {
  id: string
  nombre: string
  tipoMime: string
  tamanoBytes: number
  estado: EstadoArchivo
  errorProceso: string | null
  tieneMiniatura: boolean
  tamanoOptimizado: number | null
  tieneTexto: boolean
  etiquetas: string[]
  carpetaId: string | null
  creadoEn: string
  actualizadoEn: string
}
export type ContenidoCarpeta = {
  carpeta: { id: string; nombre: string } | null
  ruta: { id: string; nombre: string }[]
  subcarpetas: Carpeta[]
  archivos: Archivo[]
  busqueda: boolean
}

export class ErrorApi extends Error {
  estado: number
  constructor(estado: number, mensaje: string) {
    super(mensaje)
    this.estado = estado
  }
}

export const token = {
  leer: () => localStorage.getItem(CLAVE_TOKEN),
  guardar: (valor: string) => localStorage.setItem(CLAVE_TOKEN, valor),
  borrar: () => localStorage.removeItem(CLAVE_TOKEN),
}

function avisarSesionExpirada() {
  token.borrar()
  window.dispatchEvent(new Event('okumi:sesion-expirada'))
}

async function leerError(respuesta: Response) {
  try {
    const datos = await respuesta.json()
    return new ErrorApi(respuesta.status, datos.error ?? `Error ${respuesta.status}`)
  } catch {
    return new ErrorApi(respuesta.status, `Error ${respuesta.status}`)
  }
}

async function solicitarRespuesta(ruta: string, opciones: RequestInit = {}) {
  const encabezados = new Headers(opciones.headers)
  const tokenActual = token.leer()
  if (tokenActual) encabezados.set('Authorization', `Bearer ${tokenActual}`)
  if (opciones.body && !(opciones.body instanceof FormData)) encabezados.set('Content-Type', 'application/json')

  let respuesta: Response
  try {
    respuesta = await fetch(`/api${ruta}`, { ...opciones, headers: encabezados })
  } catch {
    throw new ErrorApi(0, 'No hay conexión con el servidor')
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401 && tokenActual) avisarSesionExpirada()
    throw await leerError(respuesta)
  }
  return respuesta
}

export async function solicitar<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const respuesta = await solicitarRespuesta(ruta, opciones)
  if (respuesta.status === 204) return undefined as T
  return respuesta.json() as Promise<T>
}

export async function obtenerBlob(ruta: string) {
  const respuesta = await solicitarRespuesta(ruta)
  return respuesta.blob()
}

export function subirArchivo(archivo: File, carpetaId: string | null, alProgresar: (porcentaje: number) => void) {
  return new Promise<Archivo>((resolver, rechazar) => {
    const formulario = new FormData()
    formulario.append('archivo', archivo)
    if (carpetaId) formulario.append('carpetaId', carpetaId)

    const peticion = new XMLHttpRequest()
    peticion.open('POST', '/api/archivos')
    const tokenActual = token.leer()
    if (tokenActual) peticion.setRequestHeader('Authorization', `Bearer ${tokenActual}`)

    peticion.upload.onprogress = (evento) => {
      if (evento.lengthComputable) alProgresar(Math.round((evento.loaded / evento.total) * 100))
    }
    peticion.onload = () => {
      let datos: { error?: string } & Partial<Archivo> = {}
      try {
        datos = JSON.parse(peticion.responseText)
      } catch {
        datos = {}
      }
      if (peticion.status >= 200 && peticion.status < 300) {
        resolver(datos as Archivo)
      } else {
        if (peticion.status === 401) avisarSesionExpirada()
        rechazar(new ErrorApi(peticion.status, datos.error ?? `Error ${peticion.status}`))
      }
    }
    peticion.onerror = () => rechazar(new ErrorApi(0, 'No hay conexión con el servidor'))
    peticion.send(formulario)
  })
}

export async function descargarArchivo(archivo: Archivo, variante: 'descarga' | 'optimizada' = 'descarga') {
  const blob = await obtenerBlob(`/archivos/${archivo.id}/${variante}`)
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = variante === 'optimizada' ? `${archivo.nombre.replace(/\.[^.]+$/, '')}-optimizada.webp` : archivo.nombre
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export type PersonaConAcceso = { id: string; nombre: string; correo: string; compartidoEn: string }
export type EnlaceCompartido = { id: string; token: string; expiraEn: string; descargas: number; creadoEn: string; vigente: boolean }
export type AccesoArchivo = { personas: PersonaConAcceso[]; enlaces: EnlaceCompartido[] }
export type ArchivoCompartido = Archivo & { propietario: { nombre: string; correo: string }; compartidoEn: string }
export type ArchivoPublico = {
  nombre: string
  tipoMime: string
  tamanoBytes: number
  propietario: string
  expiraEn: string
  tieneVista: boolean
}

export const urlEnlacePublico = (token: string) => `${window.location.origin}/e/${token}`

export const estaProcesando = (archivo: Archivo) => archivo.estado === 'EN_COLA' || archivo.estado === 'PROCESANDO'

export type EtiquetaResumen = { nombre: string; total: number }
export type CarpetaPlana = { id: string; ruta: string }
export type RegistroDescarga = { id: string; fecha: string; publica: boolean; usuario: { nombre: string; correo: string } | null }
export type ResumenAdmin = {
  usuarios: number
  archivos: number
  almacenamientoBytes: number
  enlacesVigentes: number
  compartidos: number
  descargas: number
  porEstado: Partial<Record<EstadoArchivo, number>>
}
export type UsuarioAdmin = Usuario & { cuotaBytes: number; creadoEn: string; archivos: number; usadoBytes: number }
export type RegistroAuditoria = {
  id: string
  accion: string
  detalle: string | null
  ip: string | null
  fecha: string
  usuario: { nombre: string; correo: string } | null
}
