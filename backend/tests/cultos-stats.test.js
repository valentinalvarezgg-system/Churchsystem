/**
 * tests/cultos-stats.test.js — Regresión de Estadísticas por culto
 * (GET /cultos/stats): comparativo contra el culto anterior/promedio y
 * ausencias habituales (presente en >=3 cultos previos, ausente en el
 * último con asistencia), siempre acotado al tenant. Monta el router real
 * de cultos contra DB real (en CI: Postgres efímero con el fixture
 * compartido). Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/cultos-stats.test.js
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
let cultoBId = null
let habitualSel = null

async function seedUser(iglesiaId, email) {
  const u = await pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Cultos Stats Test',$1,'x','PASTOR_GENERAL',true,true,'PRO',$2,1,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [email, iglesiaId]
  )
  userIds.push(u.id)
  return jwt.sign(
    { id: u.id, email, rol: 'PASTOR_GENERAL', nombre: 'Cultos Stats Test', plan: 'PRO', iglesiaId },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  )
}

async function seedPersona(iglesiaId, nombre, apellido) {
  return (await pg.pgOne(
    `INSERT INTO "Persona" ("iglesiaId", nombre, apellido, telefono, estado, "updatedAt")
     VALUES ($1,$2,$3,'1100000000','ACTIVO',NOW()) RETURNING id`,
    [iglesiaId, nombre, apellido]
  )).id
}

async function seedCulto(iglesiaId, nombre, fecha) {
  return (await pg.pgOne(
    `INSERT INTO "Culto" ("iglesiaId", nombre, fecha, "cultoDia") VALUES ($1,$2,$3,'DOMINGO') RETURNING id`,
    [iglesiaId, nombre, fecha]
  )).id
}

async function seedAsistencia(iglesiaId, cultoId, personaId, presente) {
  await pg.pgExec(
    `INSERT INTO "Asistencia" ("iglesiaId","cultoId","personaId",presente) VALUES ($1,$2,$3,$4)`,
    [iglesiaId, cultoId, personaId, presente]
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
      apellido TEXT, "cultoDia" TEXT, "cultoTurno" INTEGER,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
  `)
  await pool.end()

  const ts = Date.now()
  const igA = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Stats A',$1,NOW()) RETURNING id`, [`STATS-A-${ts}`])
  const igB = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Stats B',$1,NOW()) RETURNING id`, [`STATS-B-${ts}`])
  iglesiaIds.push(igA.id, igB.id)
  tokA = await seedUser(igA.id, `statsadmin-${ts}@test.local`)

  const p1 = await seedPersona(igA.id, 'Habitual', 'Uno')
  const p2 = await seedPersona(igA.id, 'Regular', 'Dos')
  const p3 = await seedPersona(igA.id, 'Ocasional', 'Tres')
  habitualSel = p1

  const fechas = ['2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22', '2026-11-29']
  const cultoIds = []
  for (let i = 0; i < fechas.length; i++) {
    cultoIds.push(await seedCulto(igA.id, `Culto ${i + 1}`, fechas[i]))
  }
  // Habitual: presente c1-c3, ausente (false) c4-c5. Regular: presente siempre.
  // Ocasional: solo c1. El último culto con filas es c5.
  await seedAsistencia(igA.id, cultoIds[0], p1, true)
  await seedAsistencia(igA.id, cultoIds[0], p2, true)
  await seedAsistencia(igA.id, cultoIds[0], p3, true)
  await seedAsistencia(igA.id, cultoIds[1], p1, true)
  await seedAsistencia(igA.id, cultoIds[1], p2, true)
  await seedAsistencia(igA.id, cultoIds[2], p1, true)
  await seedAsistencia(igA.id, cultoIds[2], p2, true)
  await seedAsistencia(igA.id, cultoIds[3], p2, true)
  await seedAsistencia(igA.id, cultoIds[3], p1, false)
  await seedAsistencia(igA.id, cultoIds[4], p2, true)
  await seedAsistencia(igA.id, cultoIds[4], p1, false)

  // Iglesia B con un culto más nuevo: no debe filtrarse en las stats de A.
  cultoBId = await seedCulto(igB.id, 'Culto B', '2026-12-06')
  const pB = await seedPersona(igB.id, 'Ajeno', 'Be')
  await seedAsistencia(igB.id, cultoBId, pB, true)

  const express = (await import('express')).default
  // Mismo parche async que server.js (sin él un throw deja la respuesta abierta).
  const { createRequire } = await import('node:module')
  const _Layer = createRequire(import.meta.url)('express/lib/router/layer')
  const _origHandle = _Layer.prototype.handle_request
  _Layer.prototype.handle_request = function asyncCatch(req, res, next) {
    const origHandler = this.handle
    if (typeof origHandler === 'function' && origHandler.length <= 3) {
      this.handle = function wrappedHandler(...args) {
        try {
          const ret = origHandler.apply(this, args)
          if (ret && typeof ret.catch === 'function') ret.catch(args[2])
          return ret
        } catch (err) { args[2](err); return undefined }
      }
      try { return _origHandle.call(this, req, res, next) } finally { this.handle = origHandler }
    }
    return _origHandle.call(this, req, res, next)
  }
  const { default: cultosRouter } = await import('../src/routes/cultos.js')
  const app = express()
  app.use(express.json())
  app.use('/cultos', cultosRouter)
  app.use((err, _req, res, _next) => res.status(500).json({ error: err.message }))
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
      await pg.pgExec(`DELETE FROM "Asistencia" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Persona" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Culto" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE "id"=$1`, [ig]).catch(() => {})
    }
    for (const uid of userIds) {
      await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [uid]).catch(() => {})
    }
  }
})

test('stats: ausencias habituales solo del tenant y comparativo correcto', { skip: !hasDb }, async () => {
  const res = await fetch(`${baseUrl}/cultos/stats?limit=12`, { headers: { Authorization: `Bearer ${tokA}` } })
  assert.equal(res.status, 200, await res.clone().text())
  const body = await res.json()

  // Aislamiento: el culto de la iglesia B no aparece.
  assert.ok(!body.tendencias.some(c => c.id === cultoBId), 'tendencias sin cultos ajenos')

  // Ausencias: solo la persona habitual (3 previas, ausente en el último).
  assert.equal(body.ausenciasRecientes.length, 1)
  assert.equal(body.ausenciasRecientes[0].id, habitualSel)
  assert.equal(body.ausenciasRecientes[0].presentesPrev, 3)

  // Comparativo: último culto 1/2 (50%), igual que el anterior.
  assert.equal(body.comparativo.presentes, 1)
  assert.equal(body.comparativo.total, 2)
  assert.equal(body.comparativo.pct, 50)
  assert.equal(body.comparativo.deltaPresentes, 0)
  assert.equal(body.comparativo.deltaPct, 0)
  assert.equal(body.comparativo.promedio5.cultos, 4)
})
