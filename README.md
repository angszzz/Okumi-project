# Okumi

Plataforma de intercambio y procesamiento de archivos en la nube — Proyecto de Programación Web.

## Stack

| Parte | Tecnología |
|---|---|
| Cliente | React 19 + TypeScript + Vite + Tailwind CSS |
| Servidor | Node.js + TypeScript + Express 5 + Zod |
| Base de datos | PostgreSQL + Prisma (siguiente paso) |

## Estructura

```
okumi/
├── package.json      Workspaces y scripts globales
├── client/           Frontend (Vite, puerto 5173)
│   ├── vite.config.ts   Proxy de /api hacia el servidor
│   └── src/
└── server/           API REST (Express, puerto 3000)
    └── src/
        ├── app.ts       Configuración de Express y rutas
        └── index.ts     Arranque del servidor
```

## Requisitos

- Node.js 22 LTS o superior
- Git

## Arranque

```bash
npm install
npm run dev
```

Abre http://localhost:5173. Si ves "API: ok", el cliente y el servidor ya se comunican.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta cliente y servidor a la vez con recarga automática |
| `npm run build` | Compila ambos proyectos |
| `npm run typecheck` | Revisa tipos sin generar archivos |
