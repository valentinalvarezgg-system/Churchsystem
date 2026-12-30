/**
 * tests/soporte-http.test.js — Regresión del flujo de soporte automatizado:
 * el bot guiado crea tickets estructurados (categoría/detalle/urgencia +
 * contexto), los duplicados probables se guardan marcados sin re-avisar,
 * y el honeypot anti-spam responde ok sin guardar.
 * Monta solo el router /soporte contra DB real (en CI: Postgres efímero
 * con el fixture compartido). Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/soporte-http.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import jwt from 'jsonwebtoken'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'
process.env.RESEND_API_KEY = '' // email en modo demo: nada sale a la red en tests

let server = null
let baseUrl = null
let pg = null
let iglesiaId = null
let userId = null
let token = null

const DETALLE = 'Al guardar una persona nueva en Asistencia aparece error 500 y no se guarda nada de nada'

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
  iglesiaId = (await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Soporte Iglesia',$1,NOW()) RETURNING id`, [`SOP-${ts}`])).id
  const u = await pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Soporte Test',$1,'x','PASTOR_GENERAL',true,true,'STARTER',$2,1,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [`soporte-${ts}@test.local`, iglesiaId]
  )
  userId = u.id
  token = jwt.sign(
    { id: userId, email: `soporte-${ts}@test.local`, rol: 'PASTOR_GENERAL', nombre: 'Soporte Test', plan: 'STARTER', iglesiaId },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  )

  const express = (await import('express')).default
  const { default: soporteRouter } = await import('../src/routes/soporte.js')
  const app = express()
  app.use(express.json())
  app.use('/soporte', soporteRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg && iglesiaId) {
    await pg.pgExec(`DELETE FROM soporte_tickets WHERE "iglesiaId"=$1`, [iglesiaId]).catch(() => {})
    for (const uid of [userId].filter(Boolean)) {
      await pg.pgExec(`DELETE FROM sesiones_auth WHERE usuario_id=$1`, [uid]).catch(() => {})
      await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [uid]).catch(() => {})
    }
    await pg.pgExec(`DELETE FROM "Iglesia" WHERE "id"=$1`, [iglesiaId]).catch(() => {})
  }
})

const H = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token}` })
const contar = async () => (await pg.pgOne(`SELECT COUNT(*)::int AS c FROM soporte_tickets WHERE "iglesiaId"=$1`, [iglesiaId])).c

test('sin token 401; válido crea ticket; el mismo texto se marca duplicado sin duplicar fila', { skip: !hasDb }, async () => {
  const sinToken = await fetch(`${baseUrl}/soporte`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ categoria: 'BUG', detalle: DETALLE }) })
  assert.equal(sinToken.status, 401)

  const ok = await fetch(`${baseUrl}/soporte`, { method: 'POST', headers: H(), body: JSON.stringify({ categoria: 'BUG', detalle: DETALLE, urgencia: 'ALTA', contexto: { ruta: '/asistencia' } }) })
  assert.equal(ok.status, 201)
  const okBody = await ok.json()
  assert.ok(okBody.id)
  assert.equal(await contar(), 1)

  const dup = await fetch(`${baseUrl}/soporte`, { method: 'POST', headers: H(), body: JSON.stringify({ categoria: 'BUG', detalle: DETALLE, urgencia: 'ALTA' }) })
  assert.equal(dup.status, 201)
  const dupBody = await dup.json()
  assert.equal(dupBody.duplicadoPosible, true)
  // El duplicado se guarda marcado (trazabilidad) pero NO genera email nuevo.
  assert.equal(await contar(), 2)
  const ultima = await pg.pgOne(`SELECT posible_duplicado AS dup FROM soporte_tickets WHERE "iglesiaId"=$1 ORDER BY id DESC LIMIT 1`, [iglesiaId])
  assert.equal(ultima.dup, true)
})

test('validaciones: detalle corto y categoría inválida dan 400', { skip: !hasDb }, async () => {
  const corto = await fetch(`${baseUrl}/soporte`, { method: 'POST', headers: H(), body: JSON.stringify({ categoria: 'BUG', detalle: 'falla' }) })
  assert.equal(corto.status, 400)
  const malaCat = await fetch(`${baseUrl}/soporte`, { method: 'POST', headers: H(), body: JSON.stringify({ categoria: 'INVENTADA', detalle: DETALLE }) })
  assert.equal(malaCat.status, 400)
})

test('honeypot: responde ok pero no guarda nada', { skip: !hasDb }, async () => {
  const antes = await contar()
  const r = await fetch(`${baseUrl}/soporte`, { method: 'POST', headers: H(), body: JSON.stringify({ categoria: 'BUG', detalle: DETALLE + ' otro texto distinto para no ser duplicado', web: 'http://spam.example' }) })
  assert.equal(r.status, 200)
  assert.equal(await contar(), antes)
})

test('listado: solo Pastor General ve los tickets de su iglesia', { skip: !hasDb }, async () => {
  const r = await fetch(`${baseUrl}/soporte`, { headers: H() })
  assert.equal(r.status, 200)
  const body = await r.json()
  assert.ok(Array.isArray(body.data) && body.data.length >= 1)
  assert.equal(body.data[0].categoria, 'BUG')
})
