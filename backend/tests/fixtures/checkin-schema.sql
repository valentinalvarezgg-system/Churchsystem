DROP TABLE IF EXISTS public."Asistencia";
--
-- PostgreSQL database dump
--


-- Dumped from database version 19.0 (Postgres.app)
-- Dumped by pg_dump version 19.0 (Postgres.app)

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

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Asistencia; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Asistencia" (
    id integer NOT NULL,
    "iglesiaId" integer NOT NULL,
    "cultoId" integer NOT NULL,
    "personaId" integer NOT NULL,
    presente boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);



--
-- Name: Asistencia_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Asistencia_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: Asistencia_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Asistencia_id_seq" OWNED BY public."Asistencia".id;


--
-- Name: Culto; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Culto" (
    id integer NOT NULL,
    "iglesiaId" integer NOT NULL,
    nombre text NOT NULL,
    fecha text NOT NULL,
    "cultoDia" text DEFAULT ''::text,
    "cultoTurno" integer DEFAULT 0,
    observaciones text DEFAULT ''::text,
    "deletedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);



--
-- Name: Culto_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Culto_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: Culto_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Culto_id_seq" OWNED BY public."Culto".id;


--
-- Name: Familiar; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Familiar" (
    id integer NOT NULL,
    "iglesiaId" integer NOT NULL,
    "personaId" integer NOT NULL,
    "familiarId" integer NOT NULL,
    relacion text DEFAULT 'otro'::text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);



--
-- Name: Familiar_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Familiar_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: Familiar_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Familiar_id_seq" OWNED BY public."Familiar".id;


--
-- Name: Iglesia; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Iglesia" (
    id integer NOT NULL,
    nombre text NOT NULL,
    token text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "deletedAt" timestamp(3) without time zone,
    trial_hasta timestamp with time zone
);



--
-- Name: Iglesia_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Iglesia_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: Iglesia_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Iglesia_id_seq" OWNED BY public."Iglesia".id;


--
-- Name: Persona; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."Persona" (
    id integer NOT NULL,
    "iglesiaId" integer NOT NULL,
    nombre text NOT NULL,
    apellido text,
    email text,
    telefono text,
    estado text DEFAULT 'ACTIVO'::text NOT NULL,
    "asignadoAUserId" integer,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "deletedAt" timestamp(3) without time zone,
    "cultoDia" text DEFAULT ''::text,
    "cultoTurno" integer DEFAULT 0,
    "grupoId" integer,
    notas text DEFAULT ''::text,
    "fechaIngreso" text,
    "fechaNacimiento" text,
    "estadoEspiritual" text DEFAULT 'NUEVO_CREYENTE'::text,
    "bautizadoAgua" boolean DEFAULT false,
    "bautizadoEspiritu" boolean DEFAULT false,
    "discipuladoCompletado" boolean DEFAULT false,
    ocupacion text DEFAULT ''::text,
    "fotoUrl" text
);



--
-- Name: Persona_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public."Persona_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- Name: Persona_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public."Persona_id_seq" OWNED BY public."Persona".id;


--
-- Name: Asistencia id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Asistencia" ALTER COLUMN id SET DEFAULT nextval('public."Asistencia_id_seq"'::regclass);


--
-- Name: Culto id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Culto" ALTER COLUMN id SET DEFAULT nextval('public."Culto_id_seq"'::regclass);


--
-- Name: Familiar id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Familiar" ALTER COLUMN id SET DEFAULT nextval('public."Familiar_id_seq"'::regclass);


--
-- Name: Iglesia id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Iglesia" ALTER COLUMN id SET DEFAULT nextval('public."Iglesia_id_seq"'::regclass);


--
-- Name: Persona id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Persona" ALTER COLUMN id SET DEFAULT nextval('public."Persona_id_seq"'::regclass);


--
-- Name: Asistencia Asistencia_cultoId_personaId_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Asistencia"
    ADD CONSTRAINT "Asistencia_cultoId_personaId_key" UNIQUE ("cultoId", "personaId");


--
-- Name: Asistencia Asistencia_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Asistencia"
    ADD CONSTRAINT "Asistencia_pkey" PRIMARY KEY (id);


--
-- Name: Culto Culto_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Culto"
    ADD CONSTRAINT "Culto_pkey" PRIMARY KEY (id);


--
-- Name: Familiar Familiar_personaId_familiarId_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Familiar"
    ADD CONSTRAINT "Familiar_personaId_familiarId_key" UNIQUE ("personaId", "familiarId");


--
-- Name: Familiar Familiar_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Familiar"
    ADD CONSTRAINT "Familiar_pkey" PRIMARY KEY (id);


--
-- Name: Iglesia Iglesia_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Iglesia"
    ADD CONSTRAINT "Iglesia_pkey" PRIMARY KEY (id);


--
-- Name: Persona Persona_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Persona"
    ADD CONSTRAINT "Persona_pkey" PRIMARY KEY (id);


--
-- Name: Asistencia_cultoId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Asistencia_cultoId_idx" ON public."Asistencia" USING btree ("cultoId");


--
-- Name: Asistencia_iglesiaId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Asistencia_iglesiaId_idx" ON public."Asistencia" USING btree ("iglesiaId");


--
-- Name: Asistencia_personaId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Asistencia_personaId_idx" ON public."Asistencia" USING btree ("personaId");


--
-- Name: Culto_iglesiaId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Culto_iglesiaId_idx" ON public."Culto" USING btree ("iglesiaId");


--
-- Name: Familiar_iglesiaId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Familiar_iglesiaId_idx" ON public."Familiar" USING btree ("iglesiaId");


--
-- Name: Familiar_personaId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Familiar_personaId_idx" ON public."Familiar" USING btree ("personaId");


--
-- Name: Iglesia_token_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "Iglesia_token_key" ON public."Iglesia" USING btree (token);


--
-- Name: Persona_asignadoAUserId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Persona_asignadoAUserId_idx" ON public."Persona" USING btree ("asignadoAUserId");


--
-- Name: Persona_grupoId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Persona_grupoId_idx" ON public."Persona" USING btree ("grupoId");


--
-- Name: Persona_iglesiaId_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "Persona_iglesiaId_idx" ON public."Persona" USING btree ("iglesiaId");


--
-- Name: Asistencia Asistencia_cultoId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Asistencia"
    ADD CONSTRAINT "Asistencia_cultoId_fkey" FOREIGN KEY ("cultoId") REFERENCES public."Culto"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Asistencia Asistencia_iglesiaId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Asistencia"
    ADD CONSTRAINT "Asistencia_iglesiaId_fkey" FOREIGN KEY ("iglesiaId") REFERENCES public."Iglesia"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Asistencia Asistencia_personaId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Asistencia"
    ADD CONSTRAINT "Asistencia_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES public."Persona"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Culto Culto_iglesiaId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Culto"
    ADD CONSTRAINT "Culto_iglesiaId_fkey" FOREIGN KEY ("iglesiaId") REFERENCES public."Iglesia"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Familiar Familiar_iglesiaId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Familiar"
    ADD CONSTRAINT "Familiar_iglesiaId_fkey" FOREIGN KEY ("iglesiaId") REFERENCES public."Iglesia"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Familiar Familiar_personaId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Familiar"
    ADD CONSTRAINT "Familiar_personaId_fkey" FOREIGN KEY ("personaId") REFERENCES public."Persona"(id) ON UPDATE CASCADE ON DELETE CASCADE;


-- (FK a "User" omitida a propósito: la tabla User no forma parte del fixture del check-in.)

--
-- Name: Persona Persona_iglesiaId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."Persona"
    ADD CONSTRAINT "Persona_iglesiaId_fkey" FOREIGN KEY ("iglesiaId") REFERENCES public."Iglesia"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--


