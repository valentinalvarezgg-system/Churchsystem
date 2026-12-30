/**
 * tests/godmode-http.test.js — Regresión de la puerta única del owner:
 * POST /godmode/login emite sesión SOLO a superadmins (200 + overview 200);
 * un usuario común con password correcta recibe el mismo 401 genérico que
 * una password mala (sin enumeración), el owner queda bloqueado desde
 * POST /auth/login, y /godmode/overview exige token superadmin (401/403).
 * Monta los routers /auth y /godmode sobre Express en puerto efímero contra
 * DB real (en CI: Postgres efímero). Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/godmode-http.test.js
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
let owner = null
let normal = null
let iglesiaIds = []
let tenantId = null
let dupIds = []
const PASS = 'TestGodMode123!'

async function seedUser(email, rol, plan, esSuperadmin, iglesiaId, rolId) {
  const hash = await bcrypt.hash(PASS, 10)
  return pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","pais","divisa","idioma","rolId","es_superadmin","createdAt","updatedAt")
     VALUES ('GodMode Test',$1,$2,$3,true,true,$4,$5,'AR','ARS','es',$6,$7,NOW(),NOW()) RETURNING id`,
    [email, hash, rol, plan, iglesiaId, rolId, esSuperadmin]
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
      oauth_provider TEXT,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS oauth_provider TEXT;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS es_superadmin BOOLEAN DEFAULT false;
    ALTER TABLE public."Iglesia" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS public."Configuracion" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, clave TEXT, valor TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE public."Configuracion" ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ DEFAULT NOW();
    ALTER TABLE public."Configuracion" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ DEFAULT NOW();
    CREATE TABLE IF NOT EXISTS public.soporte_tickets (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER NOT NULL, "userId" INTEGER, categoria TEXT NOT NULL,
      detalle TEXT NOT NULL, urgencia TEXT NOT NULL DEFAULT 'NORMAL', estado TEXT NOT NULL DEFAULT 'abierto',
      contexto JSONB, posible_duplicado BOOLEAN DEFAULT false, "createdAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."AuditLog" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, "userId" INTEGER, action TEXT, entity TEXT,
      "entityId" TEXT, detail TEXT, "createdAt" TIMESTAMPTZ DEFAULT NOW()
    );
  `)
  await pool.end()

  const baseUser = await pg.pgOne(`SELECT "rolId" FROM "User" WHERE "rolId" IS NOT NULL LIMIT 1`)
  const rolIdBase = baseUser?.rolId ?? 1

  const ts = Date.now()
  const root = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('GodMode Test Root',$1,NOW()) RETURNING id`, [`GMROOT-${ts}`])
  const tenant = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('GodMode Test Tenant',$1,NOW()) RETURNING id`, [`GMTEST-${ts}`])
  iglesiaIds = [root.id, tenant.id]
  tenantId = tenant.id

  // Dos iglesias homónimas: el tag #id de GodMode las distingue en la UI.
  const dup1 = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Mi Iglesia',$1,NOW()) RETURNING id`, [`DUP1-${ts}`])
  const dup2 = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Mi Iglesia',$1,NOW()) RETURNING id`, [`DUP2-${ts}`])
  dupIds = [dup1.id, dup2.id]
  iglesiaIds.push(dup1.id, dup2.id)

  owner = { ...(await seedUser(`owner-${ts}@test.local`, 'GODMODE', 'GODMODE', true, root.id, rolIdBase)), email: `owner-${ts}@test.local` }
  normal = { ...(await seedUser(`normal-${ts}@test.local`, 'PASTOR_GENERAL', 'STARTER', false, tenant.id, rolIdBase)), email: `normal-${ts}@test.local` }

  const express = (await import('express')).default
  const { default: authRouter } = await import('../src/routes/auth.js')
  const { default: godmodeRouter } = await import('../src/routes/godmode.js')
  const app = express()
  app.use(express.json())
  app.use('/auth', authRouter)
  app.use('/godmode', godmodeRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg) {
    const ids = [owner?.id, normal?.id].filter(Boolean)
    if (ids.length) {
      await pg.pgExec(`DELETE FROM sesiones_auth WHERE usuario_id = ANY($1::int[])`, [ids]).catch(() => {})
      await pg.pgExec(`DELETE FROM godmode_audit WHERE usuario_id = ANY($1::int[])`, [ids]).catch(() => {})
      await pg.pgExec(`DELETE FROM "AuditLog" WHERE "userId" = ANY($1::int[])`, [ids]).catch(() => {})
      await pg.pgExec(`DELETE FROM "User" WHERE id = ANY($1::int[])`, [ids]).catch(() => {})
    }
    if (iglesiaIds.length) {
      await pg.pgExec(`DELETE FROM soporte_tickets WHERE "iglesiaId" = ANY($1::int[])`, [iglesiaIds]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Configuracion" WHERE "iglesiaId" = ANY($1::int[])`, [iglesiaIds]).catch(() => {})
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE id = ANY($1::int[])`, [iglesiaIds]).catch(() => {})
    }
  }
})

const postJson = async (pathUrl, body, headers = {}) => {
  const r = await fetch(`${baseUrl}${pathUrl}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}

test('owner entra por /godmode/login y abre /godmode/overview', { skip: !hasDb }, async () => {
  const login = await postJson('/godmode/login', { email: owner.email, password: PASS })
  assert.equal(login.status, 200)
  assert.ok(login.body.token)
  assert.equal(login.body.user.es_superadmin, true)
  assert.equal(login.body.user.rol, 'GODMODE')

  const r = await fetch(`${baseUrl}/godmode/overview`, { headers: { Authorization: `Bearer ${login.body.token}` } })
  assert.equal(r.status, 200)
  const overview = await r.json()
  assert.equal(typeof overview.kpis.totalUsers, 'number')
})

test('usuario común con password correcta: mismo 401 genérico que password mala (sin enumeración)', { skip: !hasDb }, async () => {
  const normalLogin = await postJson('/godmode/login', { email: normal.email, password: PASS })
  assert.equal(normalLogin.status, 401)
  assert.equal(normalLogin.body.code, 'AUTH_INVALID_CREDENTIALS')
  assert.equal(normalLogin.body.token, undefined)

  const wrongPass = await postJson('/godmode/login', { email: owner.email, password: 'password-incorrecta' })
  assert.equal(wrongPass.status, 401)
  assert.deepEqual(wrongPass.body, normalLogin.body)
})

test('el owner queda bloqueado desde /auth/login; el usuario común sí entra', { skip: !hasDb }, async () => {
  const ownerLogin = await postJson('/auth/login', { email: owner.email, password: PASS })
  assert.equal(ownerLogin.status, 401)
  assert.equal(ownerLogin.body.code, 'AUTH_INVALID_CREDENTIALS')
  assert.equal(ownerLogin.body.token, undefined)

  const normalLogin = await postJson('/auth/login', { email: normal.email, password: PASS })
  assert.equal(normalLogin.status, 200)
  assert.ok(normalLogin.body.token)
})

test('overview sin token 401; con token de usuario común 403', { skip: !hasDb }, async () => {
  const sinToken = await fetch(`${baseUrl}/godmode/overview`)
  assert.equal(sinToken.status, 401)

  const normalLogin = await postJson('/auth/login', { email: normal.email, password: PASS })
  assert.equal(normalLogin.status, 200)
  const r = await fetch(`${baseUrl}/godmode/overview`, { headers: { Authorization: `Bearer ${normalLogin.body.token}` } })
  assert.equal(r.status, 403)
})

test('operaciones de iglesias: cambiar plan, extender, suspender/reactivar y bandeja de tickets', { skip: !hasDb }, async () => {
  const login = await postJson('/godmode/login', { email: owner.email, password: PASS })
  assert.equal(login.status, 200)
  const H = { Authorization: `Bearer ${login.body.token}` }
  const cfg = async (clave) => (await pg.pgOne(`SELECT "valor" FROM "Configuracion" WHERE "iglesiaId"=$1 AND clave=$2 LIMIT 1`, [tenantId, clave]))?.valor

  const plan = await postJson('/godmode/iglesias/plan', { iglesiaId: tenantId, plan: 'PRO' }, H)
  assert.equal(plan.status, 200)
  assert.equal(plan.body.plan, 'PRO')
  assert.equal(await cfg('plan'), 'PRO')
  assert.equal(await cfg('suscripcion_activa'), '1')

  const planMalo = await postJson('/godmode/iglesias/plan', { iglesiaId: tenantId, plan: 'INVENTADO' }, H)
  assert.equal(planMalo.status, 400)

  const ext = await postJson('/godmode/iglesias/extender', { iglesiaId: tenantId, dias: 30 }, H)
  assert.equal(ext.status, 200)
  assert.ok(String(ext.body.vence) >= new Date().toISOString().slice(0, 10))

  const sus = await postJson('/godmode/iglesias/suspender', { iglesiaId: tenantId, suspender: true }, H)
  assert.equal(sus.status, 200)
  assert.equal(sus.body.suscripcionActiva, false)
  assert.equal(await cfg('suscripcion_activa'), '0')

  const rea = await postJson('/godmode/iglesias/suspender', { iglesiaId: tenantId, suspender: false }, H)
  assert.equal(rea.status, 200)
  assert.equal(await cfg('suscripcion_activa'), '1')

  const ticket = await pg.pgOne(
    `INSERT INTO soporte_tickets ("iglesiaId","userId",categoria,detalle,urgencia) VALUES ($1,$2,'BUG','Detalle de prueba de la bandeja cross-iglesia, suficientemente largo','ALTA') RETURNING id`,
    [tenantId, normal.id]
  )
  const tickets = await fetch(`${baseUrl}/godmode/soporte-tickets`, { headers: H })
  assert.equal(tickets.status, 200)
  const ticketsBody = await tickets.json()
  assert.ok(Array.isArray(ticketsBody.items))
  assert.ok(ticketsBody.items.some(t => t.id === ticket.id && t.categoria === 'BUG'))

  const normalLogin = await postJson('/auth/login', { email: normal.email, password: PASS })
  const ticketsForbidden = await fetch(`${baseUrl}/godmode/soporte-tickets`, { headers: { Authorization: `Bearer ${normalLogin.body.token}` } })
  assert.equal(ticketsForbidden.status, 403)
})

test('control de cuentas: usuarios con filtros, activar/desactivar, revocar sesiones, pagos y actividad global', { skip: !hasDb }, async () => {
  const login = await postJson('/godmode/login', { email: owner.email, password: PASS })
  assert.equal(login.status, 200)
  const H = { Authorization: `Bearer ${login.body.token}` }

  const todos = await (await fetch(`${baseUrl}/godmode/usuarios`, { headers: H })).json()
  assert.ok(Array.isArray(todos.items))
  assert.ok(todos.items.some(u => u.id === normal.id))
  assert.ok(todos.items.some(u => u.id === owner.id))

  const buscados = await (await fetch(`${baseUrl}/godmode/usuarios?buscar=${encodeURIComponent(normal.email)}`, { headers: H })).json()
  assert.ok(buscados.items.some(u => u.id === normal.id))

  const porIglesia = await (await fetch(`${baseUrl}/godmode/usuarios?iglesiaId=${tenantId}`, { headers: H })).json()
  assert.ok(porIglesia.items.some(u => u.id === normal.id))
  assert.ok(!porIglesia.items.some(u => u.id === owner.id))

  const off = await postJson('/godmode/usuarios/activo', { userId: normal.id, activo: false }, H)
  assert.equal(off.status, 200)
  assert.equal((await pg.pgOne(`SELECT activo FROM "User" WHERE id=$1`, [normal.id])).activo, false)
  const on = await postJson('/godmode/usuarios/activo', { userId: normal.id, activo: true }, H)
  assert.equal(on.status, 200)
  assert.equal((await pg.pgOne(`SELECT activo FROM "User" WHERE id=$1`, [normal.id])).activo, true)

  const noSuper = await postJson('/godmode/usuarios/activo', { userId: owner.id, activo: false }, H)
  assert.equal(noSuper.status, 400)

  const revocar = await postJson('/godmode/usuarios/revocar-sesiones', { userId: normal.id }, H)
  assert.equal(revocar.status, 200)

  await pg.pgExec(`INSERT INTO "Configuracion" ("iglesiaId", clave, valor, "updatedAt") VALUES ($1,'ultimo_pago','2026-12-01',NOW()) ON CONFLICT DO NOTHING`, [tenantId]).catch(() => {})
  const overview = await (await fetch(`${baseUrl}/godmode/overview`, { headers: H })).json()
  assert.ok(Array.isArray(overview.suscripciones))
  assert.ok((overview.recentPayments || []).some(p => Number(p.iglesiaId ?? p.iglesiaid) === tenantId))

  const actividad = await (await fetch(`${baseUrl}/godmode/actividad`, { headers: H })).json()
  assert.ok(Array.isArray(actividad.items))
  assert.ok(actividad.items.some(a => a.action === 'LOGIN'))

  const normalLogin = await postJson('/auth/login', { email: normal.email, password: PASS })
  const forbidden = await fetch(`${baseUrl}/godmode/usuarios`, { headers: { Authorization: `Bearer ${normalLogin.body.token}` } })
  assert.equal(forbidden.status, 403)
})

test('recap de acceso: stats, alertas, tickets graves e ingresos recientes', { skip: !hasDb }, async () => {
  // Token firmado directo: no gasta el rate-limit de POST /godmode/login.
  const jwt = (await import('jsonwebtoken')).default
  const row = await pg.pgOne(`SELECT id, email, rol, plan, "iglesiaId" FROM "User" WHERE id=$1`, [owner.id])
  const token = jwt.sign({ id: row.id, email: row.email, rol: row.rol, nombre: 'Recap Test', plan: row.plan, iglesiaId: row.iglesiaId }, process.env.JWT_SECRET, { expiresIn: '10m' })
  const H = { Authorization: `Bearer ${token}` }

  await pg.pgExec(
    `INSERT INTO soporte_tickets ("iglesiaId","userId",categoria,detalle,urgencia,estado) VALUES ($1,$2,'BUG','Ticket grave de prueba para el recap de acceso del owner','ALTA','abierto')`,
    [tenantId, normal.id]
  )

  const r = await fetch(`${baseUrl}/godmode/recap`, { headers: H })
  assert.equal(r.status, 200)
  const recap = await r.json()
  assert.equal(typeof recap.stats.totalUsers, 'number')
  assert.ok(recap.stats.totalUsers >= 2)
  assert.ok(Array.isArray(recap.alertas))
  assert.ok(recap.ticketsGraves.some(t => t.categoria === 'BUG'))
  assert.ok(recap.alertas.some(a => /ALTA/.test(a.texto)))
  // Los logins de los casos anteriores (registrar → AuditLog) ya existen.
  assert.ok(Array.isArray(recap.ingresos))

  const sinToken = await fetch(`${baseUrl}/godmode/recap`)
  assert.equal(sinToken.status, 401)
})

test('tag #id: overview distingue iglesias homónimas; recap y audit-log resuelven iglesiaId', { skip: !hasDb }, async () => {
  const jwt = (await import('jsonwebtoken')).default
  const row = await pg.pgOne(`SELECT id, email, rol, plan, "iglesiaId" FROM "User" WHERE id=$1`, [owner.id])
  const token = jwt.sign({ id: row.id, email: row.email, rol: row.rol, nombre: 'Tag Test', plan: row.plan, iglesiaId: row.iglesiaId }, process.env.JWT_SECRET, { expiresIn: '10m' })
  const H = { Authorization: `Bearer ${token}` }

  const overview = await (await fetch(`${baseUrl}/godmode/overview`, { headers: H })).json()
  const dups = (overview.billing || []).filter(b => b.iglesia === 'Mi Iglesia' && dupIds.includes(Number(b.iglesiaId)))
  assert.equal(dups.length, 2)
  assert.notEqual(dups[0].iglesiaId, dups[1].iglesiaId)

  const recap = await (await fetch(`${baseUrl}/godmode/recap`, { headers: H })).json()
  assert.ok(recap.altas.every(a => 'iglesiaId' in a))
  assert.ok(recap.altas.some(a => Number(a.iglesiaId) === tenantId))
  assert.ok(recap.ingresos.every(g => 'iglesiaId' in g))

  // Primera llamada: ensureGodModeSchema crea la tabla.
  await fetch(`${baseUrl}/godmode/audit-log`, { headers: H })
  await pg.pgExec(
    `INSERT INTO godmode_audit (usuario_id, accion, detalle, ip) VALUES ($1,'TEST_TAG',$2::jsonb,'')`,
    [owner.id, JSON.stringify({ iglesiaId: tenantId })]
  )
  await pg.pgExec(
    `INSERT INTO godmode_audit (usuario_id, accion, detalle, ip) VALUES ($1,'TEST_TAG',$2::jsonb,'')`,
    [owner.id, JSON.stringify({ otro: 1 })]
  )
  const audit = await (await fetch(`${baseUrl}/godmode/audit-log`, { headers: H })).json()
  const tagItems = (audit.items || []).filter(a => a.accion === 'TEST_TAG')
  const conIglesia = tagItems.find(a => Number(a.iglesiaId) === tenantId)
  assert.ok(conIglesia)
  assert.equal(conIglesia.iglesia, 'GodMode Test Tenant')
  const sinIglesia = tagItems.find(a => a.iglesiaId === null)
  assert.ok(sinIglesia)
})
