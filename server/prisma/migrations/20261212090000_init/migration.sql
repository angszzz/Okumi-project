-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('USUARIO', 'ADMIN');

-- CreateEnum
CREATE TYPE "EstadoArchivo" AS ENUM ('EN_COLA', 'PROCESANDO', 'LISTO', 'ERROR');

-- CreateTable
CREATE TABLE "usuario" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "correo" VARCHAR(120) NOT NULL,
    "contrasena_hash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL DEFAULT 'USUARIO',
    "cuota_bytes" INTEGER NOT NULL DEFAULT 1073741824,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carpeta" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "propietario_id" UUID NOT NULL,
    "carpeta_padre_id" UUID,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "carpeta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archivo" (
    "id" UUID NOT NULL,
    "nombre_original" VARCHAR(255) NOT NULL,
    "nombre_almacenado" VARCHAR(100) NOT NULL,
    "tipo_mime" VARCHAR(120) NOT NULL,
    "tamano_bytes" INTEGER NOT NULL,
    "estado" "EstadoArchivo" NOT NULL DEFAULT 'LISTO',
    "propietario_id" UUID NOT NULL,
    "carpeta_id" UUID,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "archivo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_correo_key" ON "usuario"("correo");

-- CreateIndex
CREATE INDEX "carpeta_propietario_id_carpeta_padre_id_idx" ON "carpeta"("propietario_id", "carpeta_padre_id");

-- CreateIndex
CREATE UNIQUE INDEX "archivo_nombre_almacenado_key" ON "archivo"("nombre_almacenado");

-- CreateIndex
CREATE INDEX "archivo_propietario_id_carpeta_id_idx" ON "archivo"("propietario_id", "carpeta_id");

-- AddForeignKey
ALTER TABLE "carpeta" ADD CONSTRAINT "carpeta_propietario_id_fkey" FOREIGN KEY ("propietario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carpeta" ADD CONSTRAINT "carpeta_carpeta_padre_id_fkey" FOREIGN KEY ("carpeta_padre_id") REFERENCES "carpeta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivo" ADD CONSTRAINT "archivo_propietario_id_fkey" FOREIGN KEY ("propietario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archivo" ADD CONSTRAINT "archivo_carpeta_id_fkey" FOREIGN KEY ("carpeta_id") REFERENCES "carpeta"("id") ON DELETE CASCADE ON UPDATE CASCADE;
