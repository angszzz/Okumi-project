# Okumi

Plataforma de intercambio y procesamiento de archivos en la nube — Proyecto integrador de Programación Web.

Los usuarios crean una cuenta, suben archivos, los organizan en carpetas y etiquetas, los comparten con otras personas o mediante enlaces temporales, y la plataforma los procesa en segundo plano (miniaturas, compresión de imágenes y extracción de texto de PDF). Los archivos se guardan en el disco del servidor sin ruta pública: todo acceso pasa por la API, que verifica los permisos antes de entregarlos.

## Stack

| Parte | Tecnología |
|---|---|
| Cliente | React 19 + TypeScript + Vite + Tailwind CSS + React Router |
| Servidor | Node.js + TypeScript + Express 5 + Zod |
| Base de datos | PostgreSQL + Prisma |
| Autenticación | JWT + contraseñas cifradas con bcrypt |
| Archivos | Multer + detección del tipo real con file-type |
| Procesamiento | pg-boss (cola de trabajos sobre PostgreSQL) + sharp + unpdf |
| Seguridad | express-rate-limit, validación con Zod en cliente y servidor |

## Funcionalidades

**Cuentas y roles**
- Registro e inicio de sesión con validación en cliente y servidor; contraseñas cifradas con bcrypt y sesión con JWT.
- Roles de usuario y administrador.

**Gestión de archivos**
- Carpetas anidadas: crear, abrir, renombrar y eliminar (borra su contenido).
- Archivos: subir (varios a la vez o arrastrando), listar, previsualizar imágenes, PDF y texto, descargar, renombrar, mover y eliminar.
- Etiquetas por archivo y búsqueda por nombre, contenido de PDF, tipo y etiqueta.

**Permisos y enlaces**
- Compartir un archivo con otros usuarios por correo; ellos lo ven en "Compartidos conmigo".
- Enlaces públicos con token aleatorio y expiración (1 hora, 1 día, 7 días o 30 días), con contador de descargas.

**Validación y seguridad**
- Verificación del tipo real del archivo (no solo la extensión), tamaño máximo de 25 MB y nombres seguros en disco.
- Límite de peticiones: 300 por minuto en la API, 30 por minuto en enlaces públicos y 10 intentos fallidos de inicio de sesión cada 15 minutos.

**Procesamiento en segundo plano**
- Cola de trabajos con pg-boss: miniaturas y versión optimizada (WebP) de las imágenes, y extracción de texto de los PDF.
- Estado visible en la interfaz: en cola, procesando, listo o con error, con opción de reintentar.

**Control y auditoría**
- Cuota de almacenamiento por usuario con barra de uso.
- Historial de descargas de cada archivo.
- Registro de acciones (inicios de sesión, subidas, descargas, cambios, permisos) consultable desde el panel de administración.
- Panel de administración: estadísticas generales, cuotas y roles de los usuarios.

## Requisitos

- Node.js 22 LTS o superior
- PostgreSQL 16 o superior
- Git

## Instalación

```bash
git clone https://github.com/angszzz/Okumi-project.git
cd Okumi-project
npm install
```

## Configuración

1. Copia el archivo de ejemplo de variables de entorno:

   ```bash
   cp server/.env.example server/.env
   ```

   En Windows (PowerShell): `Copy-Item server/.env.example server/.env`

2. Abre `server/.env` y cambia `tu_contraseña` por la contraseña de tu usuario `postgres`. Cambia también `JWT_SECRET` por una cadena larga y aleatoria.

3. Crea la base de datos y sus tablas:

   ```bash
   npm run db:migrate -w server
   ```

4. Carga los datos de prueba (usuarios, carpetas y archivos de ejemplo):

   ```bash
   npm run db:seed -w server
   ```

### Alternativa: importar el SQL

`database/okumi.sql` contiene la estructura completa y los datos de prueba. Para importarlo en una base vacía llamada `okumi`:

```bash
psql -U postgres -c "CREATE DATABASE okumi"
psql -U postgres -d okumi -f database/okumi.sql
```

Los archivos físicos de prueba solo se crean con `db:seed`; si importas el SQL, los registros existen pero su descarga indica que el contenido no está disponible. Por eso se recomienda la instalación con `db:migrate` y `db:seed`.

## Ejecución

```bash
npm run dev
```

Abre http://localhost:5173.

| Usuario de prueba | Contraseña | Rol |
|---|---|---|
| demo@okumi.test | Demo1234 | Usuario con carpetas, archivos, un archivo compartido y un enlace público |
| admin@okumi.test | Demo1234 | Administrador; tiene acceso al panel de administración |

Al arrancar, el servidor procesa las imágenes y el PDF de prueba que estén en cola.

> Si npm muestra avisos de `install-scripts` al instalar, aprueba los paquetes que indique con `npm install-scripts approve <paquete>` y ejecuta `npm rebuild <paquete>`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta cliente y servidor con recarga automática |
| `npm run build` | Compila ambos proyectos |
| `npm run typecheck` | Revisa tipos sin generar archivos |
| `npm run db:migrate -w server` | Aplica las migraciones de Prisma |
| `npm run db:seed -w server` | Carga los datos de prueba |
| `npm run db:studio -w server` | Abre Prisma Studio para ver las tablas |

## Estructura

```
Okumi-project/
├── client/                    Frontend (Vite, puerto 5173)
│   └── src/
│       ├── componentes/       Encabezado, diálogos, menús, iconos y piezas del explorador
│       ├── contexto/          Sesión del usuario
│       ├── lib/               Cliente de la API y utilidades
│       └── paginas/           Login, Registro, Explorador, Compartidos, Enlace público y Admin
├── server/                    API REST (Express, puerto 3000)
│   ├── prisma/
│   │   ├── schema.prisma      Modelo de datos
│   │   ├── migrations/        SQL generado por Prisma
│   │   └── seed.ts            Datos de prueba
│   └── src/
│       ├── rutas/             auth, carpetas, archivos, compartidos, publico y admin
│       ├── middlewares/       Autenticación, solo admin, límites y manejo de errores
│       └── lib/               Almacenamiento, permisos, cola, procesamiento, auditoría y validación
└── database/okumi.sql         Estructura y datos de prueba
```

## API

Todas las rutas, excepto registro, inicio de sesión y enlaces públicos, requieren el encabezado `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/registro` | Crea una cuenta |
| POST | `/api/auth/login` | Inicia sesión |
| GET | `/api/auth/yo` | Usuario actual y uso de almacenamiento |
| GET | `/api/carpetas/explorar` | Contenido de una carpeta (`carpetaId`) o búsqueda (`q`, `tipo`, `etiqueta`) |
| GET | `/api/carpetas/todas` | Todas las carpetas del usuario con su ruta |
| POST | `/api/carpetas` | Crea una carpeta |
| PATCH | `/api/carpetas/:id` | Renombra una carpeta |
| DELETE | `/api/carpetas/:id` | Elimina una carpeta y su contenido |
| POST | `/api/archivos` | Sube un archivo (multipart, campo `archivo`) |
| GET | `/api/archivos/etiquetas` | Etiquetas del usuario con su conteo |
| GET | `/api/archivos/:id/descarga` | Descarga un archivo (propio o compartido) |
| GET | `/api/archivos/:id/vista` | Vista previa de imágenes, PDF y texto |
| GET | `/api/archivos/:id/miniatura` | Miniatura generada |
| GET | `/api/archivos/:id/optimizada` | Versión optimizada de una imagen |
| GET | `/api/archivos/:id/texto` | Texto extraído de un PDF |
| POST | `/api/archivos/:id/reprocesar` | Vuelve a encolar el procesamiento |
| PATCH | `/api/archivos/:id` | Renombra un archivo |
| PATCH | `/api/archivos/:id/mover` | Mueve un archivo a otra carpeta |
| PUT | `/api/archivos/:id/etiquetas` | Reemplaza las etiquetas de un archivo |
| GET | `/api/archivos/:id/historial` | Historial de descargas |
| GET / POST | `/api/archivos/:id/compartir` | Personas y enlaces con acceso / compartir con un usuario |
| DELETE | `/api/archivos/:id/compartir/:usuarioId` | Quita el acceso a un usuario |
| POST | `/api/archivos/:id/enlaces` | Crea un enlace público con expiración |
| DELETE | `/api/archivos/:id/enlaces/:enlaceId` | Elimina un enlace público |
| DELETE | `/api/archivos/:id` | Elimina un archivo |
| GET | `/api/compartidos` | Archivos compartidos con el usuario |
| GET | `/api/publico/:token` | Datos de un enlace público (sin sesión) |
| GET | `/api/publico/:token/descarga` | Descarga por enlace público |
| GET | `/api/admin/resumen` | Estadísticas generales (admin) |
| GET | `/api/admin/usuarios` | Usuarios con uso y cuota (admin) |
| PATCH | `/api/admin/usuarios/:id` | Cambia cuota o rol (admin) |
| GET | `/api/admin/auditoria` | Registro de acciones (admin) |

## Pendientes

Extensiones opcionales de la propuesta:

- Subida por partes reanudable para archivos grandes.
- Almacenamiento compatible con S3.
- Cifrado de los archivos en reposo.
