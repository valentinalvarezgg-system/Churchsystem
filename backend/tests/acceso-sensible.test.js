/**
 * tests/acceso-sensible.test.js — Flujo de acceso a módulos sensibles:
 * un rol no aprobador recibe 403 ACCESO_SENSIBLE_REQUERIDO hasta que un
 * aprobador aprueba su solicitud; la revocación vuelve a bloquear.
 * Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/acceso-sensible.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import jwt from 'jsonwebtoken'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-acceso-0123456789'

let server = null
let baseUrl = null
let pg = null
let iglesiaId = null
let pastorId = null
let liderId = null
let pastorToken = null
let liderToken = null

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
  // Superset de columnas que usan los demás tests (CREATE TABLE IF NOT EXISTS
  // no agrega columnas si esta tabla ya fue creada acá).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public."User" (
      id SERIAL PRIMARY KEY, nombre TEXT, apellido TEXT DEFAULT '', email TEXT UNIQUE,
      password TEXT, rol TEXT, activo BOOLEAN DEFAULT true, "emailVerificado" BOOLEAN DEFAULT true,
      plan TEXT, expira TIMESTAMPTZ, "iglesiaId" INTEGER, "rolId" INTEGER NOT NULL DEFAULT 1,
      pais TEXT, divisa TEXT, idioma TEXT, es_superadmin BOOLEAN DEFAULT false,
      telefono TEXT DEFAULT '', iglesia TEXT DEFAULT '', "promoCode" TEXT DEFAULT '',
      "promoDescuento" INTEGER DEFAULT 0, "promoMeses" INTEGER DEFAULT 0,
      "promoUsadoAt" TIMESTAMPTZ, "codigoVerif" TEXT, "codigoExpira" TEXT, "codigoContexto" TEXT,
      "cultoDia" TEXT, "cultoTurno" INTEGER, oauth_provider TEXT,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."SolicitudAccesoSensible" (
      "id" SERIAL PRIMARY KEY,
      "iglesiaId" INTEGER NOT NULL,
      "solicitanteId" INTEGER NOT NULL,
      "modulo" TEXT NOT NULL,
      "justificacion" TEXT,
      "aceptaResponsabilidad" BOOLEAN DEFAULT false,
      "estado" TEXT NOT NULL DEFAULT 'pendiente',
      "ip" TEXT,
      "userAgent" TEXT,
      "aprobadorId" INTEGER,
      "fechaAprobacion" TIMESTAMPTZ,
      "motivoRechazo" TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );
  `)
  await pool.end()

  const ts = Date.now()
  const ig = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Acceso Test',$1,NOW()) RETURNING id`, [`ACCESO-${ts}`])
  iglesiaId = ig.id
  const insertUser = (email, rol) => pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ($1,$2,'x',$3,true,true,'PRO',$4,1,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [rol === 'PASTOR_GENERAL' ? 'Pastor Test' : 'Lider Test', email, rol, iglesiaId]
  )
  const pastor = await insertUser(`pastor-${ts}@test.local`, 'PASTOR_GENERAL')
  const lider = await insertUser(`lider-${ts}@test.local`, 'LIDER')
  pastorId = pastor.id
  liderId = lider.id
  const sign = (u, rol) => jwt.sign({ id: u.id, email: u.email, rol, nombre: u.nombre, plan: 'PRO', iglesiaId }, process.env.JWT_SECRET, { expiresIn: '15m' })
  pastorToken = sign(pastor, 'PASTOR_GENERAL')
  liderToken = sign(lider, 'LIDER')

  const express = (await import('express')).default
  const { default: accesoRouter } = await import('../src/routes/acceso-sensible.js')
  const { requireAuth } = await import('../src/middlewares/auth.js')
  const { verificarAccesoSensible } = await import('../src/middlewares/security.js')
  const app = express()
  app.use(express.json())
  app.use('/acceso-sensible', accesoRouter)
  app.use('/finanzas', requireAuth, verificarAccesoSensible, (_req, res) => res.json({ ok: 'finanzas' }))
  app.use('/reportes', requireAuth, verificarAccesoSensible, (_req, res) => res.json({ ok: 'reportes' }))
  app.use('/export', requireAuth, verificarAccesoSensible, (req, res) => res.json({ ok: req.path }))
  app.use((err, _req, res, _next) => res.status(500).json({ error: err.message }))
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg && iglesiaId) {
    await pg.pgExec('DELETE FROM "SolicitudAccesoSensible" WHERE "iglesiaId"=$1', [iglesiaId]).catch(() => {})
    if (liderId) await pg.pgExec('DELETE FROM "User" WHERE id=$1', [liderId]).catch(() => {})
    if (pastorId) await pg.pgExec('DELETE FROM "User" WHERE id=$1', [pastorId]).catch(() => {})
    await pg.pgExec('DELETE FROM "Iglesia" WHERE id=$1', [iglesiaId]).catch(() => {})
  }
})

function req(path, { token, method = 'GET', body } = {}) {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
}

test('los módulos sensibles bloquean a un rol no aprobador con ACCESO_SENSIBLE_REQUERIDO', async (t) => {
  if (!hasDb) return t.skip('DATABASE_URL no configurada')
  for (const path of ['/finanzas/listado', '/reportes/semanal', '/export/personas', '/export/excel/personas', '/export/pdf/membresia']) {
    const res = await req(path, { token: liderToken })
    assert.equal(res.status, 403, path)
    const body = await res.json()
    assert.equal(body.codigo, 'ACCESO_SENSIBLE_REQUERIDO', path)
  }
  const libre = await req('/export/asistencia/1', { token: liderToken })
  assert.equal(libre.status, 200)
})

test('el aprobador accede sin solicitud', async (t) => {
  if (!hasDb) return t.skip('DATABASE_URL no configurada')
  for (const path of ['/finanzas/listado', '/reportes/semanal', '/export/excel/personas']) {
    const res = await req(path, { token: pastorToken })
    assert.equal(res.status, 200, path)
  }
})

test('solicitud exige aceptar responsabilidad y se puede aprobar, revocar y volver a pedir', async (t) => {
  if (!hasDb) return t.skip('DATABASE_URL no configurada')

  const sinAceptar = await req('/acceso-sensible/solicitar', {
    token: liderToken, method: 'POST', body: { modulo: 'finanzas', aceptaResponsabilidad: false },
  })
  assert.equal(sinAceptar.status, 400)

  const solicitud = await req('/acceso-sensible/solicitar', {
    token: liderToken, method: 'POST', body: { modulo: 'finanzas', justificacion: 'Tareas contables', aceptaResponsabilidad: true },
  })
  assert.equal(solicitud.status, 200)

  const duplicada = await req('/acceso-sensible/solicitar', {
    token: liderToken, method: 'POST', body: { modulo: 'finanzas', aceptaResponsabilidad: true },
  })
  assert.equal(duplicada.status, 400)

  const pendientesLider = await req('/acceso-sensible/pendientes', { token: liderToken })
  assert.equal(pendientesLider.status, 403)

  const pendientes = await (await req('/acceso-sensible/pendientes', { token: pastorToken })).json()
  assert.equal(pendientes.solicitudes.length, 1)
  const id = pendientes.solicitudes[0].id
  assert.equal(pendientes.solicitudes[0].modulo, 'finanzas')

  const aprobar = await req(`/acceso-sensible/${id}/aprobar`, { token: pastorToken, method: 'POST' })
  assert.equal(aprobar.status, 200)

  assert.equal((await req('/finanzas/listado', { token: liderToken })).status, 200)
  assert.equal((await req('/reportes/semanal', { token: liderToken })).status, 403)

  const verificar = await (await req('/acceso-sensible/verificar/finanzas', { token: liderToken })).json()
  assert.equal(verificar.acceso, true)

  const aprobadas = await (await req('/acceso-sensible/aprobadas', { token: pastorToken })).json()
  assert.equal(aprobadas.solicitudes.length, 1)

  const revocar = await req(`/acceso-sensible/${id}/revocar`, { token: pastorToken, method: 'POST' })
  assert.equal(revocar.status, 200)
  assert.equal((await req('/finanzas/listado', { token: liderToken })).status, 403)

  const nueva = await req('/acceso-sensible/solicitar', {
    token: liderToken, method: 'POST', body: { modulo: 'finanzas', aceptaResponsabilidad: true },
  })
  assert.equal(nueva.status, 200)
})

test('rechazar deja la solicitud procesada sin conceder acceso', async (t) => {
  if (!hasDb) return t.skip('DATABASE_URL no configurada')
  const pendientes = await (await req('/acceso-sensible/pendientes', { token: pastorToken })).json()
  const id = pendientes.solicitudes[0].id
  const rechazo = await req(`/acceso-sensible/${id}/rechazar`, {
    token: pastorToken, method: 'POST', body: { motivoRechazo: 'No corresponde' },
  })
  assert.equal(rechazo.status, 200)
  assert.equal((await req('/finanzas/listado', { token: liderToken })).status, 403)
})

test('la aprobación vence a los 30 días y se puede renovar', async (t) => {
  if (!hasDb) return t.skip('DATABASE_URL no configurada')
  const old = await pg.pgOne(
    `INSERT INTO "SolicitudAccesoSensible"
       ("iglesiaId","solicitanteId","modulo","aceptaResponsabilidad","estado","aprobadorId","fechaAprobacion")
     VALUES ($1,$2,'reportes',true,'aprobado',$3,NOW() - INTERVAL '31 days') RETURNING id`,
    [iglesiaId, liderId, pastorId]
  )

  const bloqueado = await req('/reportes/semanal', { token: liderToken })
  assert.equal(bloqueado.status, 403)
  assert.equal((await bloqueado.json()).codigo, 'ACCESO_SENSIBLE_REQUERIDO')

  const verificar = await (await req('/acceso-sensible/verificar/reportes', { token: liderToken })).json()
  assert.equal(verificar.acceso, false)
  assert.equal(verificar.needsRenewal, true)

  const aprobadas = await (await req('/acceso-sensible/aprobadas', { token: pastorToken })).json()
  assert.equal(aprobadas.solicitudes.some(s => s.id === old.id), false)

  const renovar = await req('/acceso-sensible/solicitar', {
    token: liderToken, method: 'POST', body: { modulo: 'reportes', aceptaResponsabilidad: true },
  })
  assert.equal(renovar.status, 200)
})
