-- CreateTable
CREATE TABLE "compartido" (
    "id" UUID NOT NULL,
    "archivo_id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compartido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enlace" (
    "id" UUID NOT NULL,
    "token" VARCHAR(64) NOT NULL,
    "archivo_id" UUID NOT NULL,
    "creado_por_id" UUID NOT NULL,
    "expira_en" TIMESTAMP(3) NOT NULL,
    "descargas" INTEGER NOT NULL DEFAULT 0,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enlace_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "compartido_usuario_id_idx" ON "compartido"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "compartido_archivo_id_usuario_id_key" ON "compartido"("archivo_id", "usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "enlace_token_key" ON "enlace"("token");

-- CreateIndex
CREATE INDEX "enlace_archivo_id_idx" ON "enlace"("archivo_id");

-- AddForeignKey
ALTER TABLE "compartido" ADD CONSTRAINT "compartido_archivo_id_fkey" FOREIGN KEY ("archivo_id") REFERENCES "archivo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compartido" ADD CONSTRAINT "compartido_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enlace" ADD CONSTRAINT "enlace_archivo_id_fkey" FOREIGN KEY ("archivo_id") REFERENCES "archivo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enlace" ADD CONSTRAINT "enlace_creado_por_id_fkey" FOREIGN KEY ("creado_por_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
