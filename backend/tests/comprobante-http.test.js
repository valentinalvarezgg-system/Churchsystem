/**
 * tests/comprobante-http.test.js — Regresión del comprobante de pago:
 * GET /subscriptions/ultimo-comprobante devuelve el recibo del último pago
 * (plan, monto de lista en USD, método y referencia) para la iglesia del
 * pastor; sin pagos registrados responde 404 y sin token 401.
 * Monta el router de suscripciones sobre Express en puerto efímero contra
 * DB real (en CI: Postgres efímero). Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/comprobante-http.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import jwt from 'jsonwebtoken'
import { getPlanPrice } from '../src/lib/billing.js'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'

let server = null
let baseUrl = null
let pg = null
let pastorA = null
let pastorB = null
let iglesiaA = null
let iglesiaB = null
let tokenA = null
let tokenB = null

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
    CREATE TABLE IF NOT EXISTS public."Configuracion" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, clave TEXT, valor TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE public."Configuracion" ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ DEFAULT NOW();
    ALTER TABLE public."Configuracion" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ DEFAULT NOW();
  `)
  await pool.end()

  const baseUser = await pg.pgOne(`SELECT "rolId" FROM "User" WHERE "rolId" IS NOT NULL LIMIT 1`)
  const rolIdBase = baseUser?.rolId ?? 1
  const ts = Date.now()
  iglesiaA = (await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Comprobante Iglesia A',$1,NOW()) RETURNING id`, [`COMP-A-${ts}`])).id
  iglesiaB = (await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Comprobante Iglesia B',$1,NOW()) RETURNING id`, [`COMP-B-${ts}`])).id

  const hash = await bcrypt.hash('TestComprobante123!', 10)
  const mkPastor = async (email, iglesiaId) => pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Comprobante Pastor',$1,$2,'PASTOR_GENERAL',true,true,'CHURCH_1000',$3,$4,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [email, hash, iglesiaId, rolIdBase]
  )
  pastorA = await mkPastor(`comp-a-${ts}@test.local`, iglesiaA)
  pastorB = await mkPastor(`comp-b-${ts}@test.local`, iglesiaB)

  for (const [clave, valor] of [
    ['plan', 'CHURCH_1000'],
    ['ultimo_pago', '2026-12-15'],
    ['suscripcion_activa', '1'],
    ['suscripcion_vence', '2027-01-15'],
    ['metodo_pago', 'paypal'],
    ['paypal_order_id', 'TESTORDER123'],
  ]) {
    await pg.pgExec(`INSERT INTO "Configuracion" ("iglesiaId",clave,valor) VALUES ($1,$2,$3)`, [iglesiaA, clave, valor])
  }

  tokenA = jwt.sign({ id: pastorA.id, email: `comp-a-${ts}@test.local`, rol: 'PASTOR_GENERAL', nombre: 'Comprobante Pastor', plan: 'CHURCH_1000', iglesiaId: iglesiaA }, process.env.JWT_SECRET, { expiresIn: '15m' })
  tokenB = jwt.sign({ id: pastorB.id, email: `comp-b-${ts}@test.local`, rol: 'PASTOR_GENERAL', nombre: 'Comprobante Pastor', plan: 'CHURCH_1000', iglesiaId: iglesiaB }, process.env.JWT_SECRET, { expiresIn: '15m' })

  const express = (await import('express')).default
  const { default: subscriptionsRouter } = await import('../src/routes/subscriptions.js')
  const app = express()
  app.use(express.json())
  app.use('/', subscriptionsRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg) {
    const ids = [pastorA?.id, pastorB?.id].filter(Boolean)
    if (ids.length) await pg.pgExec(`DELETE FROM "User" WHERE id = ANY($1::int[])`, [ids]).catch(() => {})
    const igs = [iglesiaA, iglesiaB].filter(Boolean)
    if (igs.length) {
      await pg.pgExec(`DELETE FROM suscripciones WHERE iglesia_id = ANY($1::int[])`, [igs]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Configuracion" WHERE "iglesiaId" = ANY($1::int[])`, [igs]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE id = ANY($1::int[])`, [igs]).catch(() => {})
    }
  }
})

test('ultimo-comprobante: recibo completo con pago; 404 sin pagos; 401 sin token', { skip: !hasDb }, async () => {
  const r = await fetch(`${baseUrl}/subscriptions/ultimo-comprobante`, { headers: { Authorization: `Bearer ${tokenA}` } })
  assert.equal(r.status, 200)
  const body = await r.json()
  const c = body.comprobante
  assert.ok(c)
  assert.equal(c.plan, 'CHURCH_1000')
  assert.equal(c.metodoPago, 'paypal')
  assert.equal(c.referencia, 'TESTORDER123')
  assert.equal(c.fechaPago, '2026-12-15')
  assert.equal(c.monto.final, getPlanPrice('CHURCH_1000', 'USD').amount)
  assert.equal(c.estado, 'Pagado')

  const sinPago = await fetch(`${baseUrl}/subscriptions/ultimo-comprobante`, { headers: { Authorization: `Bearer ${tokenB}` } })
  assert.equal(sinPago.status, 404)

  const sinToken = await fetch(`${baseUrl}/subscriptions/ultimo-comprobante`)
  assert.equal(sinToken.status, 401)
})

test('historial: sintético desde config cuando no hay fila en payments, y filas reales si existen', { skip: !hasDb }, async () => {
  const h1 = await fetch(`${baseUrl}/subscriptions/historial`, { headers: { Authorization: `Bearer ${tokenA}` } })
  assert.equal(h1.status, 200)
  const b1 = await h1.json()
  assert.ok(Array.isArray(b1.historial))
  // Sin filas en payments, el último pago de config aparece sintetizado.
  assert.ok(b1.historial.some(p => p.metodo === 'paypal' && String(p.fecha).slice(0, 10) === '2026-12-15'))

  await pg.pgExec(
    `INSERT INTO payments (user_id, iglesia_id, platform, subscription_id, plan_name, amount, currency, status)
     VALUES ($1,$2,'mercadopago','TESTSUB1','PRO',14400,'ARS','pending')`,
    [pastorA.id, iglesiaA]
  )
  const h2 = await (await fetch(`${baseUrl}/subscriptions/historial`, { headers: { Authorization: `Bearer ${tokenA}` } })).json()
  assert.ok(h2.historial.some(p => p.metodo === 'mercadopago' && p.plan === 'PRO'))

  const vacio = await (await fetch(`${baseUrl}/subscriptions/historial`, { headers: { Authorization: `Bearer ${tokenB}` } })).json()
  assert.equal(vacio.historial.length, 0)
})

test('bajar-a-free: plan pasa a FREE y suscripcion se apaga; sin token 401', { skip: !hasDb }, async () => {
  const r = await fetch(`${baseUrl}/subscriptions/bajar-a-free`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` }, body: '{}',
  })
  assert.equal(r.status, 200)
  const body = await r.json()
  assert.equal(body.plan, 'FREE')
  const cfg = Object.fromEntries((await pg.pgMany(`SELECT clave, valor FROM "Configuracion" WHERE "iglesiaId"=$1 AND clave IN ('plan','suscripcion_activa')`, [iglesiaA])).map(x => [x.clave, x.valor]))
  assert.equal(cfg.plan, 'FREE')
  assert.equal(cfg.suscripcion_activa, '0')

  const sinToken = await fetch(`${baseUrl}/subscriptions/bajar-a-free`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  assert.equal(sinToken.status, 401)
})
