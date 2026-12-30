/**
 * tests/terminos-http.test.js — Regresión del gate de términos versionados
 * (módulos Finanzas/Oración). Monta el router real de /terminos más una
 * ruta dummy protegida con requireTerminos, contra DB real (en CI:
 * Postgres efímero con el fixture compartido):
 *  1. Sin aceptación → 403 TERMINOS_PENDIENTES.
 *  2. Solo PASTOR_GENERAL puede aceptar (STAFF → 403).
 *  3. Tras aceptar, la ruta gateada responde 200; la aceptación es por
 *     iglesia (otra iglesia sigue bloqueada) y por módulo (oración sigue
 *     pendiente aunque finanzas esté aceptado).
 * Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/terminos-http.test.js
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
let tokPgA = null
let tokStaffA = null
let tokPgB = null

async function seedUser(rol, iglesiaId, email) {
  const u = await pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Terminos Test',$1,'x',$2,true,true,'STARTER',$3,1,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [email, rol, iglesiaId]
  )
  userIds.push(u.id)
  const token = jwt.sign(
    { id: u.id, email, rol, nombre: 'Terminos Test', plan: 'STARTER', iglesiaId },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  )
  return { id: u.id, token }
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
  `)
  await pool.end()

  const ts = Date.now()
  const igA = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Terminos A',$1,NOW()) RETURNING id`, [`TERM-A-${ts}`])
  const igB = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Terminos B',$1,NOW()) RETURNING id`, [`TERM-B-${ts}`])
  iglesiaIds.push(igA.id, igB.id)
  tokPgA = (await seedUser('PASTOR_GENERAL', igA.id, `termpg-${ts}@test.local`)).token
  tokStaffA = (await seedUser('STAFF', igA.id, `termstaff-${ts}@test.local`)).token
  tokPgB = (await seedUser('PASTOR_GENERAL', igB.id, `termpgb-${ts}@test.local`)).token

  const express = (await import('express')).default
  const { default: terminosRouter } = await import('../src/routes/terminos.js')
  const { requireAuth } = await import('../src/middlewares/auth.js')
  const { requireTerminos } = await import('../src/middlewares/terminos.js')
  const app = express()
  app.use(express.json())
  app.use('/terminos', terminosRouter)
  app.get('/finanzas-test', requireAuth, requireTerminos('finanzas'), (_req, res) => res.json({ ok: true }))
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg && iglesiaIds.length) {
    await pg.pgExec(`DELETE FROM aceptacion_terminos WHERE "iglesiaId" = ANY($1::int[])`, [iglesiaIds]).catch(() => {})
    for (const uid of userIds) {
      await pg.pgExec(`DELETE FROM sesiones_auth WHERE usuario_id=$1`, [uid]).catch(() => {})
      await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [uid]).catch(() => {})
    }
    for (const ig of iglesiaIds) {
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE "id"=$1`, [ig]).catch(() => {})
    }
  }
})

const H = (t) => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${t}` })

test('sin aceptación: 403 TERMINOS_PENDIENTES y estado refleja el texto vigente', { skip: !hasDb }, async () => {
  const gated = await fetch(`${baseUrl}/finanzas-test`, { headers: H(tokPgA) })
  assert.equal(gated.status, 403)
  const gatedBody = await gated.json()
  assert.equal(gatedBody.code, 'TERMINOS_PENDIENTES')

  const est = await (await fetch(`${baseUrl}/terminos/estado?modulo=finanzas`, { headers: H(tokPgA) })).json()
  assert.equal(est.aceptado, false)
  assert.equal(est.version, '1.0')
  assert.ok(Array.isArray(est.secciones) && est.secciones.length >= 5)
})

test('solo PASTOR_GENERAL acepta; la aceptación es por iglesia y por módulo', { skip: !hasDb }, async () => {
  const asStaff = await fetch(`${baseUrl}/terminos/aceptar`, { method: 'POST', headers: H(tokStaffA), body: JSON.stringify({ modulo: 'finanzas' }) })
  assert.equal(asStaff.status, 403)

  const asPg = await fetch(`${baseUrl}/terminos/aceptar`, { method: 'POST', headers: H(tokPgA), body: JSON.stringify({ modulo: 'finanzas' }) })
  assert.equal(asPg.status, 200)

  const gatedA = await fetch(`${baseUrl}/finanzas-test`, { headers: H(tokPgA) })
  assert.equal(gatedA.status, 200)

  const gatedB = await fetch(`${baseUrl}/finanzas-test`, { headers: H(tokPgB) })
  assert.equal(gatedB.status, 403)

  const estOracion = await (await fetch(`${baseUrl}/terminos/estado?modulo=oracion`, { headers: H(tokPgA) })).json()
  assert.equal(estOracion.aceptado, false)
})
