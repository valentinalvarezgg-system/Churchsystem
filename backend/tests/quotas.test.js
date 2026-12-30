/**
 * tests/quotas.test.js — Plan quota enforcement: persona creation at the
 * effective plan limit and WhatsApp sends through Meta blocked once the
 * plan's monthly included volume is used. Mounts the real routers against a
 * real database and stubs Graph API calls so no network is touched.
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
let sendWhatsAppText = null
let sendWhatsAppTemplate = null
const iglesiaIds = []
const userIds = []
let tokChurch = null
let igChurchId = null
let tokStarter = null
let igStarterId = null
let graphCalls = 0
const realFetch = globalThis.fetch.bind(globalThis)

async function seedUser(iglesiaId, email, plan) {
  const u = await pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Quota Test',$1,'x','PASTOR_GENERAL',true,true,$2,$3,1,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [email, plan, iglesiaId]
  )
  userIds.push(u.id)
  return jwt.sign(
    { id: u.id, email, rol: 'PASTOR_GENERAL', nombre: 'Quota Test', plan, iglesiaId },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  )
}

async function activatePlan(iglesiaId, plan) {
  await pg.pgExec(
    `INSERT INTO "Configuracion" ("iglesiaId","clave","valor")
     VALUES ($1,'plan',$2),($1,'suscripcion_activa','1'),($1,'suscripcion_vence','2099-12-31')`,
    [iglesiaId, plan]
  )
}

before(async () => {
  if (!hasDb) return
  pg = await import('../src/lib/pg.js')
  const sessions = await import('../src/lib/sessions.js')
  await sessions.ensureSessionsSchema()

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
    CREATE TABLE IF NOT EXISTS public."Configuracion" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, clave TEXT, valor TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."AuditLog" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, "userId" INTEGER, action TEXT, entity TEXT,
      "entityId" TEXT, detail TEXT, "createdAt" TIMESTAMPTZ DEFAULT NOW()
    );
  `)
  await pool.end()

  const { ensureWhatsAppSchema } = await import('../src/services/whatsapp.js')
  await ensureWhatsAppSchema()
  const wa = await import('../src/services/whatsapp.js')
  sendWhatsAppText = wa.sendWhatsAppText
  sendWhatsAppTemplate = wa.sendWhatsAppTemplate

  const ts = Date.now()
  const igChurch = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Quota Church',$1,NOW()) RETURNING id`, [`QUOTA-CH-${ts}`])
  iglesiaIds.push(igChurch.id)
  igChurchId = igChurch.id
  await activatePlan(igChurch.id, 'CHURCH_100')
  tokChurch = await seedUser(igChurch.id, `quotachurch-${ts}@test.local`, 'CHURCH_100')
  await pg.pgExec(
    `INSERT INTO "Persona" ("iglesiaId","nombre","apellido","updatedAt")
     SELECT $1, 'Miembro ' || g, '', NOW() FROM generate_series(1, 100) g`,
    [igChurch.id]
  )

  const igStarter = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Quota Starter',$1,NOW()) RETURNING id`, [`QUOTA-ST-${ts}`])
  iglesiaIds.push(igStarter.id)
  igStarterId = igStarter.id
  await activatePlan(igStarter.id, 'STARTER')
  tokStarter = await seedUser(igStarter.id, `quotastarter-${ts}@test.local`, 'STARTER')
  await pg.pgExec(
    `INSERT INTO "WhatsAppConnection" ("iglesiaId","provider","phoneNumberId","accessToken","status")
     VALUES ($1,'meta_cloud',$2,'test-token','connected')`,
    [igStarter.id, `PN-QUOTA-${ts}`]
  )
  await pg.pgExec(
    `INSERT INTO "WhatsAppLog" ("iglesiaId","direction","messageType","recipientPhone","status","payload","createdAt","updatedAt")
     SELECT $1, 'outbound', 'text', '5491100000000', 'sent', '{}'::jsonb, NOW(), NOW()
       FROM generate_series(1, 100) g`,
    [igStarter.id]
  )

  const express = (await import('express')).default
  const { default: personasRouter } = await import('../src/routes/personas.js')
  const { default: whatsappRouter } = await import('../src/whatsapp/whatsapp.router.js')
  const { errorHandler } = await import('../src/middlewares/security.js')
  const app = express()
  app.use(express.json())
  app.use('/personas', personasRouter)
  app.use('/whatsapp', whatsappRouter)
  app.use(errorHandler)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`

  globalThis.fetch = async (url, opts) => {
    if (String(url).startsWith('https://graph.facebook.com')) {
      graphCalls++
      throw new Error('Graph API should not be called when quota is exhausted')
    }
    return realFetch(url, opts)
  }
})

after(async () => {
  globalThis.fetch = realFetch
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg && iglesiaIds.length) {
    for (const uid of userIds) await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [uid]).catch(() => {})
    for (const ig of iglesiaIds) {
      await pg.pgExec(`DELETE FROM "WhatsAppLog" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      await pg.pgExec(`DELETE FROM "WhatsAppConnection" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Configuracion" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Persona" WHERE "iglesiaId"=$1`, [ig]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE "id"=$1`, [ig]).catch(() => {})
    }
  }
})

const H = (t) => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${t}` })

test('POST /personas at the effective CHURCH_100 limit (100) -> 403 PERSONAS_LIMIT', { skip: !hasDb }, async () => {
  const res = await fetch(`${baseUrl}/personas`, {
    method: 'POST',
    headers: H(tokChurch),
    body: JSON.stringify({ nombre: 'Una más' }),
  })
  assert.equal(res.status, 403)
  const body = await res.json()
  assert.equal(body.code, 'PERSONAS_LIMIT')
  assert.equal(body.limit, 100)
  assert.equal(body.plan, 'CHURCH_100')
})

test('Meta send is blocked before Graph API once the monthly STARTER quota (100) is used', { skip: !hasDb }, async () => {
  graphCalls = 0
  const before = await pg.pgOne(
    `SELECT COUNT(*)::int AS n FROM "WhatsAppLog" WHERE "iglesiaId"=$1 AND "direction"='outbound'`,
    [igStarterId]
  )
  for (const send of [
    () => sendWhatsAppText({ iglesiaId: igStarterId, to: '5491111111111', text: 'hola' }),
    () => sendWhatsAppTemplate({ iglesiaId: igStarterId, to: '5491111111111', templateName: 'aviso' }),
  ]) {
    await assert.rejects(send, err => {
      assert.equal(err.code, 'WHATSAPP_QUOTA')
      assert.equal(err.status, 403)
      assert.equal(err.limit, 100)
      assert.equal(err.plan, 'STARTER')
      return true
    })
  }
  assert.equal(graphCalls, 0)
  const after = await pg.pgOne(
    `SELECT COUNT(*)::int AS n FROM "WhatsAppLog" WHERE "iglesiaId"=$1 AND "direction"='outbound'`,
    [igStarterId]
  )
  assert.equal(Number(after.n), Number(before.n))
})

test('WhatsApp HTTP send route maps quota exhaustion to 403 WHATSAPP_QUOTA', { skip: !hasDb }, async () => {
  graphCalls = 0
  const res = await fetch(`${baseUrl}/whatsapp/iglesia/${igStarterId}/send`, {
    method: 'POST',
    headers: H(tokStarter),
    body: JSON.stringify({ to: '5491111111111', text: 'hola' }),
  })
  assert.equal(res.status, 403, await res.clone().text())
  const body = await res.json()
  assert.equal(body.code, 'WHATSAPP_QUOTA')
  assert.equal(body.limit, 100)
  assert.equal(body.plan, 'STARTER')
  assert.equal(graphCalls, 0)
})
