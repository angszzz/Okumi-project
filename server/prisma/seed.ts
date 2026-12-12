import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { prisma } from '../src/db.js'
import { guardarEnDisco, prepararCarpetaSubidas } from '../src/lib/almacenamiento.js'

const imagenAzul = 'iVBORw0KGgoAAAANSUhEUgAAAGAAAABACAIAAABqVuVZAAABTUlEQVR4Xu2asW3DQBAEX4aacerItbhAdeEWnLoVhw4ICIIFUSb3dg98zOQ84odDSnj86f3zZ8BjXpCzDoIQpEFBFKRBQRSkQUEUpEFBFKRBQRSkcdYur+H74+3RoNfLV8099nJq3O5Y8XJPl6keQZvU3JLX1PCR3m1nDOnafaQFKXYW9AmbiAqqWlvVnP+QE1S7qtppK4QEOdbjmHlPQpBvJb7JV+yC3Gtwz7cLOjpeQe7HG/jh9wqaAAQ9wSgo83653zKjoDlAUN8rNgcUREEaFERBGhTUV1Byg913LwrqK2gOvAX5yr/FehevoAmwC7I+3jHs8+2CrGtw2x8jIsjkKGAnJ6jcUcZOVFCho5idtKASR0k7DYJER2E7YzQdoFrYtKufV7PQc8LsD5xRPDCJP4qHBkFPQBCCNCiIgjQoiII0KIiCNCiIgjR+AfVcUQt5vJbrAAAAAElFTkSuQmCC'
const imagenMorada = 'iVBORw0KGgoAAAANSUhEUgAAAGAAAABACAIAAABqVuVZAAABTElEQVR4Xu2awU3DQBQFNygFURYF0AUpgA5oh3o4cbAURURxsN9/78urmbu/teOxE6329PXxM+AxL8hZB0EI0qAgCtKgIArSoCAK0qAgCtKgIArSOGuX1/B2eX006PP9u+Yeezk1bneseLmny1SPoE1qbslravhI77YzhnTtPtKCFDsL+oRNRAVVra1qzn/ICapdVe20FUKCHOtxzLwnIci3Et/kK3ZB7jW459sFHR2vIPfjDfzwewVNAIKeYBSUeb/cb5lR0BwgqO8VmwMKoiANCqIgDQrqKyi5we67FwX1FTQH3oJ85d9ivYtX0ATYBVkf7xj2+XZB1jW47Y8REWRyFLCTE1TuKGMnKqjQUcxOWlCJo6SdBkGio7CdMZoOUC1s2tXPq1noOWH2B84oHpjEH8VDg6AnIAhBGhREQRoUREEaFERBGhREQRq/k7hShVazP9kAAAAASUVORK5CYII='

const pdfMinimo = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 55 >> stream
BT /F1 18 Tf 40 70 Td (Documento de prueba Okumi) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
trailer << /Root 1 0 R >>
%%EOF
`

async function crearArchivo(
  propietarioId: string,
  carpetaId: string | null,
  nombre: string,
  tipoMime: string,
  contenido: Buffer,
  etiquetas: string[] = [],
) {
  const nombreAlmacenado = await guardarEnDisco(contenido)
  const necesitaProceso = tipoMime.startsWith('image/') || tipoMime === 'application/pdf'
  return prisma.archivo.create({
    data: {
      etiquetas,
      nombreOriginal: nombre,
      nombreAlmacenado,
      tipoMime,
      tamanoBytes: contenido.length,
      estado: necesitaProceso ? 'EN_COLA' : 'LISTO',
      propietarioId,
      carpetaId,
    },
  })
}

async function main() {
  await prepararCarpetaSubidas()

  const existente = await prisma.usuario.findUnique({ where: { correo: 'demo@okumi.test' } })
  if (existente) {
    console.log('Los datos de prueba ya existen, no se agregó nada.')
    return
  }

  const contrasenaHash = await bcrypt.hash('Demo1234', 10)

  const admin = await prisma.usuario.create({
    data: { nombre: 'Administrador', correo: 'admin@okumi.test', contrasenaHash, rol: 'ADMIN' },
  })

  const demo = await prisma.usuario.create({
    data: { nombre: 'Angel Demo', correo: 'demo@okumi.test', contrasenaHash },
  })

  const escuela = await prisma.carpeta.create({ data: { nombre: 'Escuela', propietarioId: demo.id } })
  const web = await prisma.carpeta.create({
    data: { nombre: 'Programación Web', propietarioId: demo.id, carpetaPadreId: escuela.id },
  })
  const fotos = await prisma.carpeta.create({ data: { nombre: 'Fotos', propietarioId: demo.id } })

  await crearArchivo(demo.id, null, 'notas.txt', 'text/plain',
    Buffer.from('Pendientes de Okumi:\n- Subida reanudable\n- Almacenamiento compatible con S3\n'), ['pendientes'])
  const reporte = await crearArchivo(demo.id, web.id, 'reporte-avance.pdf', 'application/pdf', Buffer.from(pdfMinimo), ['escuela', 'entrega'])
  const requisitos = await crearArchivo(demo.id, web.id, 'requisitos.md', 'text/markdown',
    Buffer.from('# Requisitos\n\n1. Cuentas y roles\n2. Gestión de archivos\n3. Permisos y enlaces\n'), ['escuela'])
  await crearArchivo(demo.id, fotos.id, 'cielo.png', 'image/png', Buffer.from(imagenAzul, 'base64'), ['paisaje'])
  await crearArchivo(demo.id, fotos.id, 'atardecer.png', 'image/png', Buffer.from(imagenMorada, 'base64'), ['paisaje'])

  await prisma.compartido.create({ data: { archivoId: requisitos.id, usuarioId: admin.id } })
  await prisma.enlace.create({
    data: {
      token: crypto.randomBytes(24).toString('base64url'),
      archivoId: reporte.id,
      creadoPorId: demo.id,
      expiraEn: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  })
  await prisma.auditoria.createMany({
    data: [
      { usuarioId: demo.id, accion: 'REGISTRO' },
      { usuarioId: demo.id, accion: 'COMPARTIR', archivoId: requisitos.id, detalle: 'requisitos.md con admin@okumi.test' },
      { usuarioId: demo.id, accion: 'CREAR_ENLACE', archivoId: reporte.id, detalle: 'reporte-avance.pdf (168 h)' },
    ],
  })

  console.log('Datos de prueba creados.')
  console.log('  demo@okumi.test / Demo1234')
  console.log('  admin@okumi.test / Demo1234')
  console.log('Las imágenes y el PDF se procesan al iniciar el servidor.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
