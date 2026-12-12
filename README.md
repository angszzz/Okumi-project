# Okumi

Plataforma de intercambio y procesamiento de archivos en la nube — Proyecto integrador de Programación Web.

Los usuarios crean una cuenta, suben archivos, los organizan en carpetas, los buscan, los previsualizan y los descargan. Los archivos se guardan en el disco del servidor sin ruta pública: todo acceso pasa por la API, que verifica que el archivo pertenezca al usuario antes de entregarlo.

## Stack

| Parte | Tecnología |
|---|---|
| Cliente | React 19 + TypeScript + Vite + Tailwind CSS + React Router |
| Servidor | Node.js + TypeScript + Express 5 + Zod |
| Base de datos | PostgreSQL + Prisma |
| Autenticación | JWT + contraseñas cifradas con bcrypt |
| Archivos | Multer + detección del tipo real con file-type |

## Funcionalidades de esta versión

- Registro e inicio de sesión con validación en cliente y servidor.
- Carpetas anidadas: crear, abrir, renombrar y eliminar (borra su contenido).
- Archivos: subir (varios a la vez o arrastrando), listar, previsualizar imágenes, PDF y texto, descargar, renombrar y eliminar.
- Búsqueda por nombre y filtro por tipo en todos los archivos del usuario.
- Validación del tipo real del archivo (no solo la extensión), tamaño máximo de 25 MB y nombres seguros.
- Cuota de 1 GB por usuario con barra de uso.
- Mensajes de error comprensibles y diseño adaptable a celular.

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

Los archivos físicos de prueba solo se crean con `db:seed`; si importas el SQL, los registros existen pero su descarga indica que el contenido no está disponible.

## Ejecución

```bash
npm run dev
```

Abre http://localhost:5173.

| Usuario de prueba | Contraseña |
|---|---|
| demo@okumi.test | Demo1234 |
| admin@okumi.test | Demo1234 |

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
│       ├── componentes/       Diálogos, campos, iconos y piezas del explorador
│       ├── contexto/          Sesión del usuario
│       ├── lib/               Cliente de la API y utilidades
│       └── paginas/           Login, Registro y Explorador
├── server/                    API REST (Express, puerto 3000)
│   ├── prisma/
│   │   ├── schema.prisma      Modelo de datos
│   │   ├── migrations/        SQL generado por Prisma
│   │   └── seed.ts            Datos de prueba
│   └── src/
│       ├── rutas/             auth, carpetas y archivos
│       ├── middlewares/       Autenticación y manejo de errores
│       └── lib/               Almacenamiento, validación de tipos y nombres
└── database/okumi.sql         Estructura y datos de prueba
```

## API

Todas las rutas, excepto registro e inicio de sesión, requieren el encabezado `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/registro` | Crea una cuenta |
| POST | `/api/auth/login` | Inicia sesión |
| GET | `/api/auth/yo` | Usuario actual y uso de almacenamiento |
| GET | `/api/carpetas/explorar` | Contenido de una carpeta (`carpetaId`) o búsqueda (`q`, `tipo`) |
| POST | `/api/carpetas` | Crea una carpeta |
| PATCH | `/api/carpetas/:id` | Renombra una carpeta |
| DELETE | `/api/carpetas/:id` | Elimina una carpeta y su contenido |
| POST | `/api/archivos` | Sube un archivo (multipart, campo `archivo`) |
| GET | `/api/archivos/:id/descarga` | Descarga un archivo |
| GET | `/api/archivos/:id/vista` | Vista previa de imágenes, PDF y texto |
| PATCH | `/api/archivos/:id` | Renombra un archivo |
| DELETE | `/api/archivos/:id` | Elimina un archivo |

## Pendientes

- Compartir archivos con otros usuarios y enlaces con token y fecha de expiración.
- Procesamiento en segundo plano: miniaturas, compresión de imágenes y extracción de texto de PDF.
- Etiquetas, panel de administración, límite de peticiones y registro de auditoría.
