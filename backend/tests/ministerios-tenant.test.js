/**
 * tests/ministerios-tenant.test.js — Regresión de aislamiento multi-tenant
 * en los POST de ministerios agregados después del bloque original
 * (turnos, evaluaciones, recursos, coberturas, onboarding): insertaban con
 * el ministerioId arbitrario de la URL sin checkAcceso(), permitiendo a un
 * usuario de la iglesia A escribir sobre un ministerio de la iglesia B.
 * Monta el router real de ministerios contra una DB real (en CI: Postgres
 * efímero con el fixture compartido). Requiere DATABASE_URL; sin ella se
 * saltea.
 *
 * Ejecutar: node --test backend/tests/ministerios-tenant.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import jwt from 'jsonwebtoken'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'

let server = null
let baseUrl = null
let pg = null
const iglesiaIds = []
const userIds = []
let tokA = null
let minA = null
let minB = null

async function seedUser(iglesiaId, email) {
  const u = await pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Ministerios Test',$1,'x','PASTOR_GENERAL',true,true,'STARTER',$2,1,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [email, iglesiaId]
  )
  userIds.push(u.id)
  return jwt.sign(
    { id: u.id, email, rol: 'PASTOR_GENERAL', nombre: 'Ministerios Test', plan: 'STARTER', iglesiaId },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  )
}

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
      id SERIAL PRIMARY KEY, nombre TEXT, email TEXT UNIQUE, password TEXT, rol TEXT,
      activo BOOLEAN DEFAULT true, "emailVerificado" BOOLEAN DEFAULT true, plan TEXT,
      expira TIMESTAMPTZ, "iglesiaId" INTEGER, "rolId" INTEGER NOT NULL DEFAULT 1,
      pais TEXT, divisa TEXT, idioma TEXT, es_superadmin BOOLEAN DEFAULT false,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."Ministerio" (
      id SERIAL PRIMARY KEY, nombre TEXT, descripcion TEXT, icono TEXT, color TEXT,
      activo BOOLEAN DEFAULT true, orden INTEGER DEFAULT 0, "iglesiaId" INTEGER NOT NULL,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."MinisterioMiembro" (
      id SERIAL PRIMARY KEY, "ministerioId" INTEGER, "personaId" INTEGER, "userId" INTEGER,
      rol TEXT, activo BOOLEAN DEFAULT true
    );
  `)
  await pool.end()

  const ts = Date.now()
  const igA = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Ministerios A',$1,NOW()) RETURNING id`, [`MIN-A-${ts}`])
  const igB = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Ministerios B',$1,NOW()) RETURNING id`, [`MIN-B-${ts}`])
  iglesiaIds.push(igA.id, igB.id)
  tokA = await seedUser(igA.id, `minpg-${ts}@test.local`)
  minA = (await pg.pgOne(`INSERT INTO "Ministerio" (nombre, "iglesiaId") VALUES ('Alabanza A',$1) RETURNING id`, [igA.id])).id
  minB = (await pg.pgOne(`INSERT INTO "Ministerio" (nombre, "iglesiaId") VALUES ('Alabanza B',$1) RETURNING id`, [igB.id])).id

  const express = (await import('express')).default
  const { default: ministeriosRouter } = await import('../src/routes/ministerios.js')
  const app = express()
  app.use(express.json())
  app.use('/ministerios', ministeriosRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg && iglesiaIds.length) {
    for (const ig of iglesiaIds) {
      for (const tabla of ['MinisterioCobertura', 'MinisterioRecurso', 'MinisterioEvaluacion', 'MinisterioTurno', 'MinisterioOnboarding']) {
        await pg.pgExec(`DELETE FROM "${tabla}" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      }
      await pg.pgExec(`DELETE FROM "Ministerio" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE "id"=$1`, [ig]).catch(() => {})
    }
    for (const uid of userIds) {
      await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [uid]).catch(() => {})
    }
  }
})

const H = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${tokA}` })
const post = (path_, body) => fetch(`${baseUrl}${path_}`, { method: 'POST', headers: H(), body: JSON.stringify(body) })

test('POST cross-tenant rechazado: 404 y 0 filas escritas en la iglesia B', { skip: !hasDb }, async () => {
  const turno = await post(`/ministerios/${minB}/turnos`, { miembroId: 1, fecha: '2026-12-20' })
  assert.equal(turno.status, 404)

  const cobertura = await post(`/ministerios/${minB}/coberturas`, { solicitanteId: 1, fecha: '2026-12-20', motivo: 'test ajeno' })
  assert.equal(cobertura.status, 404)

  const recurso = await post(`/ministerios/${minB}/recursos`, { nombre: 'Recurso ajeno' })
  assert.equal(recurso.status, 404)

  // Las tablas de los POST rechazados pueden no existir (el check va antes
  // del init*): contar solo las que existan.
  let total = 0
  for (const tabla of ['MinisterioTurno', 'MinisterioCobertura', 'MinisterioRecurso']) {
    const ex = await pg.pgOne(`SELECT to_regclass($1) AS reg`, [`"${tabla}"`])
    if (!ex?.reg) continue
    const r = await pg.pgOne(`SELECT COUNT(*)::int AS n FROM "${tabla}" WHERE "ministerioId"=$1`, [minB])
    total += r.n
  }
  assert.equal(total, 0)
})

test('POST con ministerio propio sigue creando (201)', { skip: !hasDb }, async () => {
  const turno = await post(`/ministerios/${minA}/turnos`, { miembroId: 1, fecha: '2026-12-20' })
  assert.equal(turno.status, 201)
})
