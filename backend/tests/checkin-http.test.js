/**
 * tests/checkin-http.test.js — Regresión HTTP del check-in público (Fase 3
 * del plan post-audit). Monta SOLO el router de check-in sobre Express en
 * un puerto efímero, contra una DB real (en CI: Postgres efímero; el
 * schema viene de fixtures/checkin-schema.sql, dump schema-only de las
 * tablas del check-in). Cubre los dos bugs cerrados en Fase 0:
 *  1. El match por primer nombre ya no secuestra a otra persona ni le
 *     sobrescribe teléfono/email: modo nuevo crea visitante nuevo.
 *  2. El QR vence fuera de la ventana del culto (±1 día): info 403.
 *
 * Requiere DATABASE_URL; sin ella los tests se saltean.
 * Ejecutar: node --test backend/tests/checkin-http.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.QR_SECRET ||= 'test-qr-secret-fase3'

let server = null
let baseUrl = null
let pg = null
let iglesiaId = null
let existingId = null
let cultoHoyId = null
let cultoPasadoId = null
const EXISTING_TEL = '1100000000'

function fechaLocal(offsetDias = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDias)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function tokenDe(id) {
  return createHash('sha256').update(`${id}:${process.env.QR_SECRET}`).digest('hex').slice(0, 16)
}

before(async () => {
  if (!hasDb) return
  pg = await import('../src/lib/pg.js')
  const sqlPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/checkin-schema.sql')
  // Simple query sin parámetros: pgExec pasa [] y node-pg usa protocolo
  // extendido, que rechaza lotes con múltiples sentencias en DB fresca.
  const { Pool } = await import('pg')
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  try {
    await pool.query(readFileSync(sqlPath, 'utf8'))
  } catch (e) {
    if (e.code !== '42P07') throw e // tablas ya existentes (corrida local contra DB real)
  } finally {
    await pool.end()
  }

  const ig = await pg.pgOne(
    `INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Test Iglesia', 'TEST-TOKEN', NOW()) RETURNING id`
  )
  iglesiaId = ig.id
  const per = await pg.pgOne(
    `INSERT INTO "Persona" ("iglesiaId", nombre, apellido, telefono, estado, "updatedAt")
     VALUES ($1, 'Juan', 'Perez', $2, 'ACTIVO', NOW()) RETURNING id`,
    [iglesiaId, EXISTING_TEL]
  )
  existingId = per.id
  cultoHoyId = (await pg.pgOne(
    `INSERT INTO "Culto" ("iglesiaId", nombre, fecha) VALUES ($1, 'Hoy', $2) RETURNING id`,
    [iglesiaId, fechaLocal(0)]
  )).id
  cultoPasadoId = (await pg.pgOne(
    `INSERT INTO "Culto" ("iglesiaId", nombre, fecha) VALUES ($1, 'Pasado', $2) RETURNING id`,
    [iglesiaId, fechaLocal(-3)]
  )).id

  const express = (await import('express')).default
  const { default: checkinRouter } = await import('../src/routes/checkin.js')
  const app = express()
  app.use(express.json())
  app.use('/checkin', checkinRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise(r => server.close(r))
  if (pg && iglesiaId) {
    await pg.pgExec(`DELETE FROM "Asistencia" WHERE "iglesiaId"=$1`, [iglesiaId]).catch(() => {})
    await pg.pgExec(`DELETE FROM "Persona" WHERE "iglesiaId"=$1`, [iglesiaId]).catch(() => {})
    await pg.pgExec(`DELETE FROM "Culto" WHERE "iglesiaId"=$1`, [iglesiaId]).catch(() => {})
    await pg.pgExec(`DELETE FROM "Iglesia" WHERE "id"=$1`, [iglesiaId]).catch(() => {})
  }
})

test('QR vencido: info de culto pasado 403, de hoy 200', { skip: !hasDb }, async () => {
  const past = await fetch(`${baseUrl}/checkin/info/${cultoPasadoId}/${tokenDe(cultoPasadoId)}`)
  assert.equal(past.status, 403)
  const today = await fetch(`${baseUrl}/checkin/info/${cultoHoyId}/${tokenDe(cultoHoyId)}`)
  assert.equal(today.status, 200)
})

test('registrar nuevo con mismo primer nombre NO toca a la persona existente', { skip: !hasDb }, async () => {
  const res = await fetch(`${baseUrl}/checkin/registrar/${cultoHoyId}/${tokenDe(cultoHoyId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ modo: 'nuevo', nombre: 'Juan', apellido: 'FaseTest', telefono: '1198765439' }),
  })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.notEqual(body.persona.id, existingId)
  const afterRow = await pg.pgOne(`SELECT telefono FROM "Persona" WHERE id=$1`, [existingId])
  assert.equal(afterRow.telefono, EXISTING_TEL)
})

test('registrar existente sin match: 400 y no crea persona', { skip: !hasDb }, async () => {
  const before = (await pg.pgOne(`SELECT COUNT(*)::int AS c FROM "Persona" WHERE "iglesiaId"=$1`, [iglesiaId])).c
  const res = await fetch(`${baseUrl}/checkin/registrar/${cultoHoyId}/${tokenDe(cultoHoyId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ modo: 'existente', nombre: 'Nadie', apellido: 'Nada' }),
  })
  assert.equal(res.status, 400)
  const afterCount = (await pg.pgOne(`SELECT COUNT(*)::int AS c FROM "Persona" WHERE "iglesiaId"=$1`, [iglesiaId])).c
  assert.equal(afterCount, before)
})
