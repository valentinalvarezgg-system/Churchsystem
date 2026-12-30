/**
 * tests/plan-seats.test.js — Regresión del límite de asientos (usuarios)
 * por plan: POST /users debe frenar con 403 SEATS_LIMIT al alcanzar el
 * seatsLimit del billing (Free 1, Starter 3, Pro 10, Max 25, Church
 * ilimitado). Monta el router real de users contra DB real (en CI:
 * Postgres efímero con el fixture compartido). Requiere DATABASE_URL;
 * sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/plan-seats.test.js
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
let tokStarterFull = null
let tokMax = null
let tokChurchUnpaid = null
let igChurchId = null

async function seedUser(iglesiaId, email, plan) {
  const u = await pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Seats Test',$1,'x','PASTOR_GENERAL',true,true,$2,$3,1,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [email, plan, iglesiaId]
  )
  userIds.push(u.id)
  return jwt.sign(
    { id: u.id, email, rol: 'PASTOR_GENERAL', nombre: 'Seats Test', plan, iglesiaId },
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
      apellido TEXT, "cultoDia" TEXT, "cultoTurno" INTEGER,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "apellido" TEXT;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "cultoDia" TEXT;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "cultoTurno" INTEGER;
    CREATE TABLE IF NOT EXISTS public."Rol" (
      id SERIAL PRIMARY KEY, codigo TEXT UNIQUE, nombre TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."Configuracion" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, clave TEXT, valor TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
  `)
  await pool.end()

  const ts = Date.now()
  // Iglesia Starter al límite: admin + 2 = 3 asientos (seatsLimit Starter = 3).
  const igStarter = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Seats Starter',$1,NOW()) RETURNING id`, [`SEATS-A-${ts}`])
  iglesiaIds.push(igStarter.id)
  tokStarterFull = await seedUser(igStarter.id, `seatsadmin-${ts}@test.local`, 'STARTER')
  await seedUser(igStarter.id, `seats2-${ts}@test.local`, 'STARTER')
  await seedUser(igStarter.id, `seats3-${ts}@test.local`, 'STARTER')

  // Iglesia Max con 1 solo usuario: sin suscripción activa rige el piso efectivo
  // Starter (3 asientos), así que 1 usuario todavía puede sumar otro.
  const igMax = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Seats Max',$1,NOW()) RETURNING id`, [`SEATS-B-${ts}`])
  iglesiaIds.push(igMax.id)
  tokMax = await seedUser(igMax.id, `seatsmax-${ts}@test.local`, 'MAX')

  // Iglesia con plan CHURCH_100 guardado en el usuario pero sin pago activo:
  // no debe heredar asientos ilimitados del plan crudo.
  const igChurch = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Seats Church',$1,NOW()) RETURNING id`, [`SEATS-C-${ts}`])
  iglesiaIds.push(igChurch.id)
  igChurchId = igChurch.id
  tokChurchUnpaid = await seedUser(igChurch.id, `seatschurch-${ts}@test.local`, 'CHURCH_100')
  await seedUser(igChurch.id, `seatschurch2-${ts}@test.local`, 'CHURCH_100')
  await seedUser(igChurch.id, `seatschurch3-${ts}@test.local`, 'CHURCH_100')

  const express = (await import('express')).default
  // Mismo parche async que server.js: sin el, un throw en un handler async
  // deja la respuesta abierta y el test cuelga en vez de fallar.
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
  const { default: usersRouter } = await import('../src/routes/users.js')
  const app = express()
  app.use(express.json())
  app.use('/users', usersRouter)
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
    for (const uid of userIds) {
      await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [uid]).catch(() => {})
    }
    for (const ig of iglesiaIds) {
      await pg.pgExec(`DELETE FROM "Configuracion" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE "id"=$1`, [ig]).catch(() => {})
    }
  }
})

const H = (t) => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${t}` })

test('Starter al límite de asientos (3): crear otro usuario -> 403 SEATS_LIMIT', { skip: !hasDb }, async () => {
  const res = await fetch(`${baseUrl}/users`, {
    method: 'POST',
    headers: H(tokStarterFull),
    body: JSON.stringify({ email: `extra-${Date.now()}@test.local`, password: 'clave12345', rol: 'LIDER' }),
  })
  assert.equal(res.status, 403)
  const body = await res.json()
  assert.equal(body.code, 'SEATS_LIMIT')
  assert.equal(body.seatsLimit, 3)
})

test('Max sin suscripción activa: rige el piso efectivo Starter (3), crear usuario -> 201', { skip: !hasDb }, async () => {
  const res = await fetch(`${baseUrl}/users`, {
    method: 'POST',
    headers: H(tokMax),
    body: JSON.stringify({ email: `maxnuevo-${Date.now()}@test.local`, password: 'clave12345', rol: 'LIDER' }),
  })
  assert.equal(res.status, 201, await res.clone().text())
})

test('CHURCH_100 sin pago activo no da asientos ilimitados: al llegar a 3 -> 403 SEATS_LIMIT', { skip: !hasDb }, async () => {
  const res = await fetch(`${baseUrl}/users`, {
    method: 'POST',
    headers: H(tokChurchUnpaid),
    body: JSON.stringify({ email: `churchextra-${Date.now()}@test.local`, password: 'clave12345', rol: 'LIDER' }),
  })
  assert.equal(res.status, 403)
  const body = await res.json()
  assert.equal(body.code, 'SEATS_LIMIT')
  assert.equal(body.seatsLimit, 3)
})

test('CHURCH_100 con suscripción activa sí tiene asientos ilimitados: crear usuario -> 201', { skip: !hasDb }, async () => {
  await pg.pgExec(
    `INSERT INTO "Configuracion" ("iglesiaId","clave","valor")
     VALUES ($1,'plan','CHURCH_100'),($1,'suscripcion_activa','1'),($1,'suscripcion_vence','2099-12-31')`,
    [igChurchId]
  )
  const res = await fetch(`${baseUrl}/users`, {
    method: 'POST',
    headers: H(tokChurchUnpaid),
    body: JSON.stringify({ email: `churchpaid-${Date.now()}@test.local`, password: 'clave12345', rol: 'LIDER' }),
  })
  assert.equal(res.status, 201, await res.clone().text())
})
