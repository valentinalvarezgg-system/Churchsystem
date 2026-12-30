/**
 * tests/promo-codes-http.test.js — Regresión de promo-codes:
 * el router crea su tabla si falta (schema perezoso, DB fresca), listar/
 * crear exigen rol GODMODE, toggle activo/desactivar funciona y
 * /validar refleja la disponibilidad. Monta solo el router sobre Express
 * en puerto efímero contra DB real (en CI: Postgres efímero).
 * Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/promo-codes-http.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import jwt from 'jsonwebtoken'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'

let server = null
let baseUrl = null
let pg = null
let owner = null
let normal = null
let iglesiaId = null
let ownerToken = null
let normalToken = null
let promoId = null
let promoCode = null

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
  `)
  await pool.end()

  const baseUser = await pg.pgOne(`SELECT "rolId" FROM "User" WHERE "rolId" IS NOT NULL LIMIT 1`)
  const rolIdBase = baseUser?.rolId ?? 1
  const ts = Date.now()
  promoCode = `TESTPROMO${ts}`
  iglesiaId = (await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Promo Test Iglesia',$1,NOW()) RETURNING id`, [`PROMO-${ts}`])).id

  const hash = await bcrypt.hash('TestPromo123!', 10)
  const mk = async (email, rol, plan, esSuper) => pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","es_superadmin","createdAt","updatedAt")
     VALUES ('Promo Test',$1,$2,$3,true,true,$4,$5,$6,'AR','ARS','es',$7,NOW(),NOW()) RETURNING id`,
    [email, hash, rol, plan, iglesiaId, rolIdBase, esSuper]
  )
  owner = await mk(`promo-owner-${ts}@test.local`, 'GODMODE', 'GODMODE', true)
  normal = await mk(`promo-normal-${ts}@test.local`, 'PASTOR_GENERAL', 'STARTER', false)

  const sign = (u, email, rol, plan) => jwt.sign({ id: u.id, email, rol, nombre: 'Promo Test', plan, iglesiaId }, process.env.JWT_SECRET, { expiresIn: '15m' })
  ownerToken = sign(owner, `promo-owner-${ts}@test.local`, 'GODMODE', 'GODMODE')
  normalToken = sign(normal, `promo-normal-${ts}@test.local`, 'PASTOR_GENERAL', 'STARTER')

  const express = (await import('express')).default
  const { default: promoRouter } = await import('../src/routes/promo-codes.js')
  const app = express()
  app.use(express.json())
  app.use('/promo-codes', promoRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg) {
    if (promoCode) await pg.pgExec(`DELETE FROM promo_codes WHERE code=$1`, [promoCode]).catch(() => {})
    const ids = [owner?.id, normal?.id].filter(Boolean)
    if (ids.length) await pg.pgExec(`DELETE FROM "User" WHERE id = ANY($1::int[])`, [ids]).catch(() => {})
    if (iglesiaId) await pg.pgExec(`DELETE FROM "Iglesia" WHERE id=$1`, [iglesiaId]).catch(() => {})
  }
})

const H = (t) => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${t}` })

test('schema perezoso + crear/listar/validar código (solo GODMODE)', { skip: !hasDb }, async () => {
  const lista0 = await fetch(`${baseUrl}/promo-codes`, { headers: H(ownerToken) })
  assert.equal(lista0.status, 200)
  assert.ok(Array.isArray(await lista0.json()))

  const creado = await fetch(`${baseUrl}/promo-codes`, {
    method: 'POST', headers: H(ownerToken),
    body: JSON.stringify({ code: promoCode, descuento_porcentaje: 20, duracion_meses: 2, max_usos: 2 }),
  })
  assert.equal(creado.status, 200)

  const lista = await (await fetch(`${baseUrl}/promo-codes`, { headers: H(ownerToken) })).json()
  const fila = lista.find(c => c.code === promoCode)
  assert.ok(fila)
  promoId = fila.id
  assert.equal(fila.disponible, true)
  assert.equal(Number(fila.descuento_porcentaje), 20)

  const valida = await (await fetch(`${baseUrl}/promo-codes/validar/${promoCode}`)).json()
  assert.equal(valida.valido, true)
  assert.equal(valida.descuento_porcentaje, 20)

  const sinToken = await fetch(`${baseUrl}/promo-codes`)
  assert.equal(sinToken.status, 401)
  const forb = await fetch(`${baseUrl}/promo-codes`, { headers: H(normalToken) })
  assert.equal(forb.status, 403)
})

test('toggle desactivar/activar refleja disponibilidad en validar', { skip: !hasDb }, async () => {
  const off = await fetch(`${baseUrl}/promo-codes/toggle`, {
    method: 'POST', headers: H(ownerToken), body: JSON.stringify({ id: promoId, activo: false }),
  })
  assert.equal(off.status, 200)
  const validaOff = await fetch(`${baseUrl}/promo-codes/validar/${promoCode}`)
  assert.equal(validaOff.status, 404)

  const on = await fetch(`${baseUrl}/promo-codes/toggle`, {
    method: 'POST', headers: H(ownerToken), body: JSON.stringify({ id: promoId, activo: true }),
  })
  assert.equal(on.status, 200)
  const validaOn = await (await fetch(`${baseUrl}/promo-codes/validar/${promoCode}`)).json()
  assert.equal(validaOn.valido, true)
})
