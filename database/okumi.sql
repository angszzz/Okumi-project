-- Okumi: estructura de la base de datos y datos de prueba
-- Importar en una base vacía: psql -U postgres -d okumi -f database/okumi.sql
-- Usuarios de prueba: demo@okumi.test y admin@okumi.test, contraseña Demo1234

--
-- PostgreSQL database dump
--


-- Dumped from database version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: EstadoArchivo; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."EstadoArchivo" AS ENUM (
    'EN_COLA',
    'PROCESANDO',
    'LISTO',
    'ERROR'
);


--
-- Name: Rol; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Rol" AS ENUM (
    'USUARIO',
    'ADMIN'
);


SET default_tablespace = '';


--
-- Name: archivo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.archivo (
    id uuid NOT NULL,
    nombre_original character varying(255) NOT NULL,
    nombre_almacenado character varying(100) NOT NULL,
    tipo_mime character varying(120) NOT NULL,
    tamano_bytes integer NOT NULL,
    estado public."EstadoArchivo" DEFAULT 'LISTO'::public."EstadoArchivo" NOT NULL,
    propietario_id uuid NOT NULL,
    carpeta_id uuid,
    creado_en timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    actualizado_en timestamp(3) without time zone NOT NULL,
    error_proceso character varying(255),
    miniatura character varying(100),
    optimizada character varying(100),
    tamano_optimizado_bytes integer,
    texto_extraido text,
    etiquetas text[] DEFAULT ARRAY[]::text[]
);


--
-- Name: auditoria; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auditoria (
    id uuid NOT NULL,
    usuario_id uuid,
    accion character varying(40) NOT NULL,
    archivo_id uuid,
    detalle character varying(255),
    ip character varying(45),
    creado_en timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: carpeta; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.carpeta (
    id uuid NOT NULL,
    nombre character varying(100) NOT NULL,
    propietario_id uuid NOT NULL,
    carpeta_padre_id uuid,
    creado_en timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: compartido; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.compartido (
    id uuid NOT NULL,
    archivo_id uuid NOT NULL,
    usuario_id uuid NOT NULL,
    creado_en timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: enlace; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.enlace (
    id uuid NOT NULL,
    token character varying(64) NOT NULL,
    archivo_id uuid NOT NULL,
    creado_por_id uuid NOT NULL,
    expira_en timestamp(3) without time zone NOT NULL,
    descargas integer DEFAULT 0 NOT NULL,
    creado_en timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: usuario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuario (
    id uuid NOT NULL,
    nombre character varying(80) NOT NULL,
    correo character varying(120) NOT NULL,
    contrasena_hash text NOT NULL,
    rol public."Rol" DEFAULT 'USUARIO'::public."Rol" NOT NULL,
    cuota_bytes integer DEFAULT 1073741824 NOT NULL,
    creado_en timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    actualizado_en timestamp(3) without time zone NOT NULL
);


--
-- Data for Name: archivo; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.archivo VALUES
	('d8fd1f41-e018-4687-b8a8-e6b3bda2cf83', 'notas.txt', 'aaf984b4-acda-4272-affb-f789eee4517d', 'text/plain', 76, 'LISTO', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', NULL, '2026-12-12 17:03:25.388', '2026-12-12 17:03:25.388', NULL, NULL, NULL, NULL, NULL, '{pendientes}'),
	('bb7aa00c-64e9-4cb6-a963-33b1f101a28f', 'reporte-avance.pdf', '1fb7c736-a323-47af-b496-27cfc74df347', 'application/pdf', 448, 'EN_COLA', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', '6d6c0c4f-7d7c-48c6-9603-36d609a16664', '2026-12-12 17:03:25.392', '2026-12-12 17:03:25.392', NULL, NULL, NULL, NULL, NULL, '{escuela,entrega}'),
	('c1675865-d027-45a6-b7fb-4b5f76f272c2', 'requisitos.md', 'b501c96a-ba31-4921-961d-f34c8355895d', 'text/markdown', 79, 'LISTO', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', '6d6c0c4f-7d7c-48c6-9603-36d609a16664', '2026-12-12 17:03:25.395', '2026-12-12 17:03:25.395', NULL, NULL, NULL, NULL, NULL, '{escuela}'),
	('d5f26f9e-807a-4d05-a3b1-44c486013fd4', 'cielo.png', '3a201416-90d9-415b-9aee-b196c4267917', 'image/png', 390, 'EN_COLA', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', 'f8d068ac-4c06-4830-bfd0-e47f20c48fbc', '2026-12-12 17:03:25.398', '2026-12-12 17:03:25.398', NULL, NULL, NULL, NULL, NULL, '{paisaje}'),
	('ed6ee9f9-e013-4f58-9fda-ce7e20a59e03', 'atardecer.png', '76dc15f8-4f2b-4cef-a4ab-fd5aff74dc71', 'image/png', 389, 'EN_COLA', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', 'f8d068ac-4c06-4830-bfd0-e47f20c48fbc', '2026-12-12 17:03:25.4', '2026-12-12 17:03:25.4', NULL, NULL, NULL, NULL, NULL, '{paisaje}');


--
-- Data for Name: auditoria; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.auditoria VALUES
	('2950ea8d-ce3b-422f-8168-e17e7eb48975', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', 'REGISTRO', NULL, NULL, NULL, '2026-12-12 17:03:25.409'),
	('011b857b-26aa-4d10-ad73-d827ed4792a7', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', 'COMPARTIR', 'c1675865-d027-45a6-b7fb-4b5f76f272c2', 'requisitos.md con admin@okumi.test', NULL, '2026-12-12 17:03:25.409'),
	('d9f52dc9-0cbd-4500-9948-c001d760ea18', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', 'CREAR_ENLACE', 'bb7aa00c-64e9-4cb6-a963-33b1f101a28f', 'reporte-avance.pdf (168 h)', NULL, '2026-12-12 17:03:25.409');


--
-- Data for Name: carpeta; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.carpeta VALUES
	('87e1ba7a-15d6-4cd6-a039-afadcd366eb7', 'Escuela', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', NULL, '2026-12-12 17:03:25.38'),
	('6d6c0c4f-7d7c-48c6-9603-36d609a16664', 'Programación Web', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', '87e1ba7a-15d6-4cd6-a039-afadcd366eb7', '2026-12-12 17:03:25.383'),
	('f8d068ac-4c06-4830-bfd0-e47f20c48fbc', 'Fotos', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', NULL, '2026-12-12 17:03:25.384');


--
-- Data for Name: compartido; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.compartido VALUES
	('98cc3e6a-ac69-4950-9f47-e2ec963bb719', 'c1675865-d027-45a6-b7fb-4b5f76f272c2', '39b2cb8b-4f88-4eeb-a518-da458c8bd721', '2026-12-12 17:03:25.401');


--
-- Data for Name: enlace; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.enlace VALUES
	('b77e7568-9220-49e8-8027-8efea382a2ba', 'Ns6bw4yXARsO73fR1efsfDlbJy-lbtWJ', 'bb7aa00c-64e9-4cb6-a963-33b1f101a28f', '7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', '2026-12-19 17:03:25.404', 0, '2026-12-12 17:03:25.405');


--
-- Data for Name: usuario; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.usuario VALUES
	('39b2cb8b-4f88-4eeb-a518-da458c8bd721', 'Administrador', 'admin@okumi.test', '$2b$10$bBAXT5B9b89MZ08X7oMbHudQ6zz0SDBZy.ce5CWuuHqdhEBuG.KT.', 'ADMIN', 1073741824, '2026-12-12 17:03:25.373', '2026-12-12 17:03:25.373'),
	('7e61fbbb-ef9b-48b5-8fc2-a0bdd18660e0', 'Angel Demo', 'demo@okumi.test', '$2b$10$bBAXT5B9b89MZ08X7oMbHudQ6zz0SDBZy.ce5CWuuHqdhEBuG.KT.', 'USUARIO', 1073741824, '2026-12-12 17:03:25.377', '2026-12-12 17:03:25.377');


--
-- Name: archivo archivo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.archivo
    ADD CONSTRAINT archivo_pkey PRIMARY KEY (id);


--
-- Name: auditoria auditoria_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_pkey PRIMARY KEY (id);


--
-- Name: carpeta carpeta_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carpeta
    ADD CONSTRAINT carpeta_pkey PRIMARY KEY (id);


--
-- Name: compartido compartido_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compartido
    ADD CONSTRAINT compartido_pkey PRIMARY KEY (id);


--
-- Name: enlace enlace_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enlace
    ADD CONSTRAINT enlace_pkey PRIMARY KEY (id);


--
-- Name: usuario usuario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_pkey PRIMARY KEY (id);


--
-- Name: archivo_nombre_almacenado_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX archivo_nombre_almacenado_key ON public.archivo USING btree (nombre_almacenado);


--
-- Name: archivo_propietario_id_carpeta_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX archivo_propietario_id_carpeta_id_idx ON public.archivo USING btree (propietario_id, carpeta_id);


--
-- Name: auditoria_archivo_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auditoria_archivo_id_idx ON public.auditoria USING btree (archivo_id);


--
-- Name: auditoria_creado_en_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auditoria_creado_en_idx ON public.auditoria USING btree (creado_en);


--
-- Name: auditoria_usuario_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auditoria_usuario_id_idx ON public.auditoria USING btree (usuario_id);


--
-- Name: carpeta_propietario_id_carpeta_padre_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX carpeta_propietario_id_carpeta_padre_id_idx ON public.carpeta USING btree (propietario_id, carpeta_padre_id);


--
-- Name: compartido_archivo_id_usuario_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX compartido_archivo_id_usuario_id_key ON public.compartido USING btree (archivo_id, usuario_id);


--
-- Name: compartido_usuario_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX compartido_usuario_id_idx ON public.compartido USING btree (usuario_id);


--
-- Name: enlace_archivo_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX enlace_archivo_id_idx ON public.enlace USING btree (archivo_id);


--
-- Name: enlace_token_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX enlace_token_key ON public.enlace USING btree (token);


--
-- Name: usuario_correo_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX usuario_correo_key ON public.usuario USING btree (correo);


--
-- Name: archivo archivo_carpeta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.archivo
    ADD CONSTRAINT archivo_carpeta_id_fkey FOREIGN KEY (carpeta_id) REFERENCES public.carpeta(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: archivo archivo_propietario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.archivo
    ADD CONSTRAINT archivo_propietario_id_fkey FOREIGN KEY (propietario_id) REFERENCES public.usuario(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: auditoria auditoria_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuario(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: carpeta carpeta_carpeta_padre_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carpeta
    ADD CONSTRAINT carpeta_carpeta_padre_id_fkey FOREIGN KEY (carpeta_padre_id) REFERENCES public.carpeta(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: carpeta carpeta_propietario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carpeta
    ADD CONSTRAINT carpeta_propietario_id_fkey FOREIGN KEY (propietario_id) REFERENCES public.usuario(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: compartido compartido_archivo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compartido
    ADD CONSTRAINT compartido_archivo_id_fkey FOREIGN KEY (archivo_id) REFERENCES public.archivo(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: compartido compartido_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.compartido
    ADD CONSTRAINT compartido_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuario(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: enlace enlace_archivo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enlace
    ADD CONSTRAINT enlace_archivo_id_fkey FOREIGN KEY (archivo_id) REFERENCES public.archivo(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: enlace enlace_creado_por_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.enlace
    ADD CONSTRAINT enlace_creado_por_id_fkey FOREIGN KEY (creado_por_id) REFERENCES public.usuario(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


