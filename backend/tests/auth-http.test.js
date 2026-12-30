/**
 * tests/auth-http.test.js — Regresión HTTP de auth (P8 del plan post-audit).
 * Monta los routers /auth y /plan sobre Express en puerto efímero contra
 * DB real (en CI: Postgres efímero). Cubre: login rechazado/aceptado,
 * rotación de refresh (un solo ganador vía cookie), replay del token viejo
 * → 401, y que cada usuario ve SU iglesia/plan (aislamiento por tenant).
 * Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/auth-http.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'

let server = null
let baseUrl = null
let pg = null
let userA = null
let userB = null
const PASS = 'TestAuth123!'
let cookieRefresh = null
let tokenA = null

async function seedUser(pg, iglesiaId, email, rolId) {
  const hash = await bcrypt.hash(PASS, 10)
  return pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","pais","divisa","idioma","rolId","createdAt","updatedAt")
     VALUES ('Auth Test',$1,$2,'PASTOR_GENERAL',true,true,'STARTER',$3,'AR','ARS','es',$4,NOW(),NOW()) RETURNING id`,
    [email, hash, iglesiaId, rolId]
  )
}

before(async () => {
  if (!hasDb) return
  pg = await import('../src/lib/pg.js')
  const sessions = await import('../src/lib/sessions.js')
  await sessions.ensureSessionsSchema()

  // Schema mínimo para DB fresca (CI): mismo fixture del check-in para
  // Iglesia + tablas mínimas que tocan auth/plan/auditoría.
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
    CREATE TABLE IF NOT EXISTS public."Configuracion" (id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, clave TEXT, valor TEXT);
    CREATE TABLE IF NOT EXISTS public."AuditLog" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, "userId" INTEGER, action TEXT, entity TEXT,
      "entityId" TEXT, detail TEXT, "createdAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public.suscripciones (id SERIAL PRIMARY KEY, iglesia_id INTEGER, plan TEXT, gracia_hasta TIMESTAMPTZ);
  `)
  await pool.end()

  const baseUser = await pg.pgOne(`SELECT "rolId" FROM "User" WHERE "rolId" IS NOT NULL LIMIT 1`)
  const rolIdBase = baseUser?.rolId ?? 1

  const ts = Date.now()
  const igA = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Auth Iglesia A',$1,NOW()) RETURNING id`, [`AUTH-A-${ts}`])
  const igB = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Auth Iglesia B',$1,NOW()) RETURNING id`, [`AUTH-B-${ts}`])
  userA = { ...(await seedUser(pg, igA.id, `autha-${ts}@test.local`, rolIdBase)), iglesiaId: igA.id, email: `autha-${ts}@test.local` }
  userB = { ...(await seedUser(pg, igB.id, `authb-${ts}@test.local`, rolIdBase)), iglesiaId: igB.id, email: `authb-${ts}@test.local` }

  const express = (await import('express')).default
  const { default: authRouter } = await import('../src/routes/auth.js')
  const { default: planRouter } = await import('../src/routes/plan.js')
  const app = express()
  app.use(express.json())
  app.use('/auth', authRouter)
  app.use('/plan', planRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg && userA && userB) {
    for (const u of [userA, userB]) {
      await pg.pgExec(`DELETE FROM sesiones_auth WHERE usuario_id=$1`, [u.id]).catch(() => {})
      try { await pg.pgExec(`DELETE FROM "Historial" WHERE "userId"=$1`, [u.id]) } catch {}
      await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [u.id]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE "id"=$1`, [u.iglesiaId]).catch(() => {})
    }
  }
})

test('login: password incorrecta 401, correcta 200 con cookie de refresh', { skip: !hasDb }, async () => {
  const bad = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: userA.email, password: 'wrong-pass' }),
  })
  assert.equal(bad.status, 401)

  const ok = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: userA.email, password: PASS, rememberMe: true }),
  })
  assert.equal(ok.status, 200)
  const body = await ok.json()
  assert.ok(body.token)
  tokenA = body.token
  const setCookie = ok.headers.getSetCookie ? ok.headers.getSetCookie().join('; ') : (ok.headers.get('set-cookie') || '')
  const m = setCookie.match(/church_refresh=([^;]+)/)
  assert.ok(m, 'cookie church_refresh presente')
  cookieRefresh = decodeURIComponent(m[1])
})

test('refresh rota: la cookie nueva sirve y la vieja ya no (replay 401)', { skip: !hasDb }, async () => {
  const vieja = cookieRefresh
  const r1 = await fetch(`${baseUrl}/auth/refresh`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: `church_refresh=${encodeURIComponent(cookieRefresh)}` },
  })
  assert.equal(r1.status, 200)
  const body = await r1.json()
  assert.ok(body.token)
  const setCookie = r1.headers.getSetCookie ? r1.headers.getSetCookie().join('; ') : ''
  const m = setCookie.match(/church_refresh=([^;]+)/)
  assert.ok(m, 'cookie rotada presente')
  cookieRefresh = decodeURIComponent(m[1])
  tokenA = body.token

  const replay = await fetch(`${baseUrl}/auth/refresh`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: `church_refresh=${encodeURIComponent(vieja)}` },
  })
  assert.equal(replay.status, 401)
})

test('me/plan devuelven la iglesia y el plan propios (aislamiento)', { skip: !hasDb }, async () => {
  const me = await fetch(`${baseUrl}/auth/me`, { headers: { Authorization: `Bearer ${tokenA}` } })
  assert.equal(me.status, 200)
  const meBody = await me.json()
  assert.equal(Number(meBody.iglesiaId), Number(userA.iglesiaId))

  const plan = await fetch(`${baseUrl}/plan/me`, { headers: { Authorization: `Bearer ${tokenA}` } })
  assert.equal(plan.status, 200)
  const planBody = await plan.json()
  assert.ok('plan' in planBody && 'modulos' in planBody)
})

test('sin token: /auth/me responde 401', { skip: !hasDb }, async () => {
  const res = await fetch(`${baseUrl}/auth/me`)
  assert.equal(res.status, 401)
})
