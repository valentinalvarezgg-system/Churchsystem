/**
 * tests/personas-culto-http.test.js — Regresión multi-día de culto en personas:
 * el editor permite tildar varios días y el backend los normaliza (trim,
 * mayúsculas, dedupe, solo días válidos, orden Lun–Dom) al crear/editar;
 * el filtro ?cultoDia= matchea por token dentro de la lista, no por igualdad
 * exacta. Monta el router /personas sobre Express efímero contra DB real
 * (en CI: Postgres efímero). Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/personas-culto-http.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import jwt from 'jsonwebtoken'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'

let server = null
let baseUrl = null
let pg = null
let pastor = null
let iglesiaId = null
let token = null
let personaId = null

before(async () => {
  if (!hasDb) return
  pg = await import('../src/lib/pg.js')

  const { Pool } = await import('pg')
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  try {
    const sqlPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/checkin-schema.sql')
    await pool.query(readFileSync(sqlPath, 'utf8'))
  } catch (e) {
    if (e.code !== '42P07') throw e
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public."User" (
      id SERIAL PRIMARY KEY, nombre TEXT, apellido TEXT DEFAULT '', email TEXT UNIQUE,
      password TEXT, rol TEXT, activo BOOLEAN DEFAULT true, "emailVerificado" BOOLEAN DEFAULT true,
      plan TEXT, expira TIMESTAMPTZ, "iglesiaId" INTEGER, "rolId" INTEGER NOT NULL DEFAULT 1,
      pais TEXT, divisa TEXT, idioma TEXT, es_superadmin BOOLEAN DEFAULT false,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS es_superadmin BOOLEAN DEFAULT false;
    ALTER TABLE public."Iglesia" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS public."Grupo" (
      id SERIAL PRIMARY KEY, nombre TEXT, "deletedAt" TIMESTAMPTZ,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."Persona" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, nombre TEXT, apellido TEXT DEFAULT '',
      email TEXT DEFAULT '', telefono TEXT DEFAULT '', estado TEXT DEFAULT 'ACTIVO',
      "asignadoAUserId" INTEGER, "cultoDia" TEXT DEFAULT '', "cultoTurno" INTEGER DEFAULT 0,
      "grupoId" INTEGER, notas TEXT DEFAULT '', "fechaIngreso" TEXT, "fechaNacimiento" TEXT,
      "estadoEspiritual" TEXT DEFAULT 'NUEVO_CREYENTE', ocupacion TEXT DEFAULT '',
      "bautizadoAgua" BOOLEAN DEFAULT false, "bautizadoEspiritu" BOOLEAN DEFAULT false,
      "discipuladoCompletado" BOOLEAN DEFAULT false,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE public."Persona" ADD COLUMN IF NOT EXISTS "cultoDia" TEXT DEFAULT '';
    ALTER TABLE public."Persona" ADD COLUMN IF NOT EXISTS "cultoTurno" INTEGER DEFAULT 0;
    ALTER TABLE public."Persona" ADD COLUMN IF NOT EXISTS "asignadoAUserId" INTEGER;
    ALTER TABLE public."Persona" ADD COLUMN IF NOT EXISTS "grupoId" INTEGER;
    ALTER TABLE public."Persona" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS public."AuditLog" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, "userId" INTEGER, action TEXT, entity TEXT,
      "entityId" TEXT, detail TEXT, "createdAt" TIMESTAMPTZ DEFAULT NOW()
    );
  `)
  await pool.end()

  const baseUser = await pg.pgOne(`SELECT "rolId" FROM "User" WHERE "rolId" IS NOT NULL LIMIT 1`)
  const rolIdBase = baseUser?.rolId ?? 1
  const ts = Date.now()
  iglesiaId = (await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Culto Dia Test',$1,NOW()) RETURNING id`, [`CULTODIA-${ts}`])).id

  const hash = await bcrypt.hash('TestCultoDia123!', 10)
  pastor = await pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Culto Pastor',$1,$2,'PASTOR_GENERAL',true,true,'MAX',$3,$4,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [`cultodia-${ts}@test.local`, hash, iglesiaId, rolIdBase]
  )
  token = jwt.sign(
    { id: pastor.id, email: `cultodia-${ts}@test.local`, rol: 'PASTOR_GENERAL', nombre: 'Culto Pastor', plan: 'MAX', iglesiaId },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  )

  const express = (await import('express')).default
  const { default: personasRouter } = await import('../src/routes/personas.js')
  const app = express()
  app.use(express.json())
  app.use('/personas', personasRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg) {
    if (personaId) await pg.pgExec(`DELETE FROM "Persona" WHERE id=$1`, [personaId]).catch(() => {})
    if (pastor?.id) {
      await pg.pgExec(`DELETE FROM "AuditLog" WHERE "userId"=$1`, [pastor.id]).catch(() => {})
      await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [pastor.id]).catch(() => {})
    }
    if (iglesiaId) await pg.pgExec(`DELETE FROM "Iglesia" WHERE id=$1`, [iglesiaId]).catch(() => {})
  }
})

const H = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` })

test('crear con varios días: normaliza (trim/dedupe/válidos) y el filtro matchea por token', { skip: !hasDb }, async () => {
  const creado = await fetch(`${baseUrl}/personas`, {
    method: 'POST', headers: H(),
    body: JSON.stringify({ nombre: 'Multi', cultoDia: 'domingo, miercoles, DOMINGO, INVENTADO' }),
  })
  assert.equal(creado.status, 201)
  personaId = (await creado.json()).id
  assert.ok(personaId)

  const guardada = await (await fetch(`${baseUrl}/personas/${personaId}`, { headers: H() })).json()
  assert.equal(guardada.cultoDia, 'MIERCOLES,DOMINGO')

  const porDomingo = await (await fetch(`${baseUrl}/personas?cultoDia=DOMINGO`, { headers: H() })).json()
  assert.ok((porDomingo.data || []).some(p => p.id === personaId))
  const porMiercoles = await (await fetch(`${baseUrl}/personas?cultoDia=MIERCOLES`, { headers: H() })).json()
  assert.ok((porMiercoles.data || []).some(p => p.id === personaId))
  const porJueves = await (await fetch(`${baseUrl}/personas?cultoDia=JUEVES`, { headers: H() })).json()
  assert.ok(!(porJueves.data || []).some(p => p.id === personaId))
})

test('editar a un solo día: PUT normaliza igual', { skip: !hasDb }, async () => {
  const r = await fetch(`${baseUrl}/personas/${personaId}`, {
    method: 'PUT', headers: H(),
    body: JSON.stringify({ cultoDia: 'sabado' }),
  })
  assert.equal(r.status, 200)
  const guardada = await (await fetch(`${baseUrl}/personas/${personaId}`, { headers: H() })).json()
  assert.equal(guardada.cultoDia, 'SABADO')
})
