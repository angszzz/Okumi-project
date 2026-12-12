-- AlterTable
ALTER TABLE "archivo" ADD COLUMN     "error_proceso" VARCHAR(255),
ADD COLUMN     "miniatura" VARCHAR(100),
ADD COLUMN     "optimizada" VARCHAR(100),
ADD COLUMN     "tamano_optimizado_bytes" INTEGER,
ADD COLUMN     "texto_extraido" TEXT;
