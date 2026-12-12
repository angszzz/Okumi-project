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
    actualizado_en timestamp(3) without time zone NOT NULL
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
	('206a2dc8-5c34-4409-89d4-2895d3ac9348', 'notas.txt', '5620b405-bd23-4bb0-a45c-611dd0a8ec69', 'text/plain', 80, 'LISTO', 'e3c1d56f-dbac-4f2e-8584-c685015c99e1', NULL, '2026-12-12 09:59:44.332', '2026-12-12 09:59:44.332'),
	('2f75e48d-407e-4bd6-96e5-efdd4f924778', 'reporte-avance.pdf', '742d3eb7-2e30-4914-adc2-e97bed3134e9', 'application/pdf', 448, 'LISTO', 'e3c1d56f-dbac-4f2e-8584-c685015c99e1', 'b581c0da-8b0a-40de-b77a-fb8ace3e4221', '2026-12-12 09:59:44.334', '2026-12-12 09:59:44.334'),
	('abb6041d-11d3-4c9a-9923-08c1a95c1ed1', 'requisitos.md', '0fd1454d-3f2a-45dc-9ea3-6a0938af8595', 'text/markdown', 57, 'LISTO', 'e3c1d56f-dbac-4f2e-8584-c685015c99e1', 'b581c0da-8b0a-40de-b77a-fb8ace3e4221', '2026-12-12 09:59:44.336', '2026-12-12 09:59:44.336'),
	('83cf8ce9-5ec9-409e-a1c1-c69548b87ebc', 'cielo.png', 'b3c830e6-99c0-49ba-aaec-a7a00f3aefd3', 'image/png', 390, 'LISTO', 'e3c1d56f-dbac-4f2e-8584-c685015c99e1', '992282c9-269d-459b-af36-a10cdd9cad83', '2026-12-12 09:59:44.338', '2026-12-12 09:59:44.338'),
	('c589bf16-3751-470f-a518-c7eb2eddbb30', 'atardecer.png', 'cf3ea5d0-d262-422b-aa95-b858ba7c0003', 'image/png', 389, 'LISTO', 'e3c1d56f-dbac-4f2e-8584-c685015c99e1', '992282c9-269d-459b-af36-a10cdd9cad83', '2026-12-12 09:59:44.339', '2026-12-12 09:59:44.339');


--
-- Data for Name: carpeta; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.carpeta VALUES
	('d9ed44a6-f64a-4dbc-b485-87fde796904c', 'Escuela', 'e3c1d56f-dbac-4f2e-8584-c685015c99e1', NULL, '2026-12-12 09:59:44.326'),
	('b581c0da-8b0a-40de-b77a-fb8ace3e4221', 'Programación Web', 'e3c1d56f-dbac-4f2e-8584-c685015c99e1', 'd9ed44a6-f64a-4dbc-b485-87fde796904c', '2026-12-12 09:59:44.328'),
	('992282c9-269d-459b-af36-a10cdd9cad83', 'Fotos', 'e3c1d56f-dbac-4f2e-8584-c685015c99e1', NULL, '2026-12-12 09:59:44.329');


--
-- Data for Name: usuario; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.usuario VALUES
	('a1825f19-39c9-40fc-975c-6ad512079833', 'Administrador', 'admin@okumi.test', '$2b$10$YoHDtJF01RFNh.W/YwtCXeJc6Y9JiN5S1Po.NdMG8QfnneSXmAZjK', 'ADMIN', 1073741824, '2026-12-12 09:59:44.32', '2026-12-12 09:59:44.32'),
	('e3c1d56f-dbac-4f2e-8584-c685015c99e1', 'Angel Demo', 'demo@okumi.test', '$2b$10$YoHDtJF01RFNh.W/YwtCXeJc6Y9JiN5S1Po.NdMG8QfnneSXmAZjK', 'USUARIO', 1073741824, '2026-12-12 09:59:44.324', '2026-12-12 09:59:44.324');


--
-- Name: archivo archivo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.archivo
    ADD CONSTRAINT archivo_pkey PRIMARY KEY (id);


--
-- Name: carpeta carpeta_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.carpeta
    ADD CONSTRAINT carpeta_pkey PRIMARY KEY (id);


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
-- Name: carpeta_propietario_id_carpeta_padre_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX carpeta_propietario_id_carpeta_padre_id_idx ON public.carpeta USING btree (propietario_id, carpeta_padre_id);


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
-- PostgreSQL database dump complete
--


