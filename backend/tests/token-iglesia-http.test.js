/**
 * tests/token-iglesia-http.test.js — Church token join regression.
 *
 * Bug (2026-12-17): generated tokens are IGL-XXXX-XXXX (13 chars) but the
 * frontend input capped at maxLength=12, truncating the last char; backend
 * also compared the token byte-exactly, so lowercase/dashless typing failed.
 * Signup-generated legacy tokens use a second format (IGL- + 10 hex chars).
 * Join/validate must normalize (trim, uppercase, strip spaces/dashes) on
 * both sides, so every format works however it was typed.
 *
 * Run: node --test backend/tests/token-iglesia-http.test.js
 * Requires DATABASE_URL (skips without it, like the other HTTP suites).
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
let tokJoiner = null
let joinerId = null
const TOKEN_NUEVO = 'IGL-JMT7-ETGA' // current format: IGL-XXXX-XXXX (13 chars)
const TOKEN_LEGACY = 'IGL-A1B2C3D4E5' // signup format: IGL- + 10 hex (14 chars)

async function seedUser(iglesiaId, email) {
  const u = await pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Token Test',$1,'x','STAFF',true,true,'STARTER',$2,1,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [email, iglesiaId]
  )
  userIds.push(u.id)
  return {
    id: u.id,
    token: jwt.sign(
      { id: u.id, email, rol: 'STAFF', nombre: 'Token Test', plan: 'STARTER', iglesiaId },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    ),
  }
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
  const igA = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Token Nueva',$1,NOW()) RETURNING id`, [TOKEN_NUEVO])
  const igB = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Token Legacy',$1,NOW()) RETURNING id`, [TOKEN_LEGACY])
  const igHome = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Token Home',$1,NOW()) RETURNING id`, [`TOK-HOME-${ts}`])
  iglesiaIds.push(igA.id, igB.id, igHome.id)

  const joiner = await seedUser(igHome.id, `tokjoin-${ts}@test.local`)
  joinerId = joiner.id
  tokJoiner = joiner.token

  const express = (await import('express')).default
  const { default: iglesiaRouter } = await import('../src/routes/iglesia.js')
  const app = express()
  app.use(express.json())
  app.use('/iglesia', iglesiaRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise(r => server.close(r))
  if (pg && iglesiaIds.length) {
    for (const ig of iglesiaIds) {
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE "id"=$1`, [ig]).catch(() => {})
    }
    for (const uid of userIds) {
      await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [uid]).catch(() => {})
    }
  }
})

const post = (path_, body, auth = true) => fetch(`${baseUrl}${path_}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${tokJoiner}` } : {}) },
  body: JSON.stringify(body),
})

test('validar-token accepts current format typed lowercase without dashes', { skip: !hasDb }, async () => {
  const r = await post('/iglesia/validar-token', { token: 'igljmt7etga' }, false)
  assert.equal(r.status, 200)
  const j = await r.json()
  assert.equal(j.valido, true)
  assert.equal(j.iglesia, 'Token Nueva')
})

test('validar-token accepts legacy signup format typed without dashes', { skip: !hasDb }, async () => {
  const r = await post('/iglesia/validar-token', { token: 'IGLA1B2C3D4E5' }, false)
  assert.equal(r.status, 200)
  const j = await r.json()
  assert.equal(j.valido, true)
  assert.equal(j.iglesia, 'Token Legacy')
})

test('unirse joins with the exact 13-char token (control)', { skip: !hasDb }, async () => {
  const r = await post('/iglesia/unirse', { token: TOKEN_NUEVO })
  assert.equal(r.status, 200)
  const u = await pg.pgOne('SELECT "iglesiaId" FROM "User" WHERE id=$1', [joinerId])
  assert.equal(Number(u.iglesiaId), iglesiaIds[0])
})

test('unirse rejects an unknown token', { skip: !hasDb }, async () => {
  const r = await post('/iglesia/unirse', { token: 'IGL-ZZZ9-ZZZ9' })
  assert.equal(r.status, 404)
})
