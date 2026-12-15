/**
 * tests/promo-revert.test.js — Reversión de promo MP vencida (job diario):
 * con la preapproval ya autorizada y promo_hasta pasada, el job hace
 * GET → PUT con el monto de lista restaurado (inverso del descuento guardado),
 * actualiza `suscripciones.monto_ars` y limpia solo `promo_hasta`.
 * Casos borde: futura / pending / límite (=hoy) no llaman a MP; ya revertida
 * no re-PUTea; monto inesperado en MP no se toca; PUT fallido se reintenta
 * al día siguiente y una segunda corrida completa es no-op (idempotencia).
 * MP está stubeado vía parámetro inyectable — cero red, cero cobros.
 * Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/promo-revert.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'
// El job se omite sin token de producción: el test inyecta un token fake
// (la API real nunca se llama: mpRequest va stubeado).
process.env.MP_ACCESS_TOKEN ||= 'APP_USR-fake-para-test'

let pg = null
let procesarPromosVencidas = null
let ensureSubscriptionSchema = null
const iglesiaIds = []

const offsetFecha = (dias) => {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}

async function sembrar({ promoHastaDias, estado = 'authorized', montoArs = 23040, preapprovalId }) {
  const ts = Date.now()
  const igId = (await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Promo Revert Test',$1,NOW()) RETURNING id`, [`PREV-${ts}-${Math.random()}`])).id
  iglesiaIds.push(igId)
  for (const [clave, valor] of [
    ['promo_hasta', offsetFecha(promoHastaDias)],
    ['promo_descuento', '20'],
    ['promo_codigo', 'TEST20'],
    ['promo_meses', '3'],
  ]) {
    await pg.pgExec(`INSERT INTO "Configuracion" ("iglesiaId",clave,"valor") VALUES ($1,$2,$3)`, [igId, clave, valor])
  }
  // El id de suscripciones es UUID en producción pero SERIAL en el fixture
  // efímero de CI (compartido con otros tests): sembrar según el tipo real.
  const tipoId = (await pg.pgOne(
    `SELECT data_type FROM information_schema.columns WHERE table_name='suscripciones' AND column_name='id' LIMIT 1`
  ).catch(() => null))?.data_type
  if (tipoId === 'integer') {
    await pg.pgExec(
      `INSERT INTO suscripciones (iglesia_id, proveedor, preapproval_id, plan, estado, monto_ars, creado_at, actualizado_at)
       VALUES ($1,'mercadopago',$2,'PRO',$3,$4,NOW(),NOW())`,
      [igId, preapprovalId, estado, montoArs]
    )
  } else {
    await pg.pgExec(
      `INSERT INTO suscripciones (id, iglesia_id, proveedor, preapproval_id, plan, estado, monto_ars, creado_at, actualizado_at)
       VALUES ($1,$2,'mercadopago',$3,'PRO',$4,$5,NOW(),NOW())`,
      [crypto.randomUUID(), igId, preapprovalId, estado, montoArs]
    )
  }
  return igId
}

function fakeMp({ montoActual = 23040, montoPorPreapproval = {}, putStatus = 200 } = {}) {
  const calls = []
  const fn = async (method, pathUrl, body) => {
    calls.push({ method, path: pathUrl, body })
    if (method === 'GET') {
      const pid = pathUrl.split('/').pop()
      return { status: 200, data: { id: pid, status: 'authorized', auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: montoPorPreapproval[pid] ?? montoActual, currency_id: 'ARS' } } }
    }
    return { status: putStatus, data: {} }
  }
  return { fn, calls }
}

const cfgDe = async (iglesiaId, clave) =>
  (await pg.pgOne(`SELECT "valor" FROM "Configuracion" WHERE "iglesiaId"=$1 AND clave=$2 LIMIT 1`, [iglesiaId, clave]))?.valor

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
    CREATE TABLE IF NOT EXISTS public."Configuracion" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, clave TEXT, valor TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE public."Configuracion" ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ DEFAULT NOW();
    ALTER TABLE public."Configuracion" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ DEFAULT NOW();
  `)
  await pool.end()
  ;({ procesarPromosVencidas } = await import('../src/lib/jobs.js'))
  ;({ ensureSubscriptionSchema } = await import('../src/routes/subscriptions.js'))
  await ensureSubscriptionSchema()
})

after(async () => {
  if (pg && iglesiaIds.length) {
    await pg.pgExec(`DELETE FROM suscripciones WHERE iglesia_id = ANY($1::int[])`, [iglesiaIds]).catch(() => {})
    await pg.pgExec(`DELETE FROM "Configuracion" WHERE "iglesiaId" = ANY($1::int[])`, [iglesiaIds]).catch(() => {})
    await pg.pgExec(`DELETE FROM "Iglesia" WHERE id = ANY($1::int[])`, [iglesiaIds]).catch(() => {})
  }
})

test('vencida + authorized: PUT restaura el precio de lista, actualiza DB y limpia solo promo_hasta', { skip: !hasDb }, async () => {
  const igId = await sembrar({ promoHastaDias: -1, preapprovalId: 'PREA-OK' })
  const fake = fakeMp({ montoActual: 23040 })
  await procesarPromosVencidas({ mpRequest: fake.fn, now: new Date() })

  const puts = fake.calls.filter(c => c.method === 'PUT')
  assert.equal(puts.length, 1)
  assert.equal(puts[0].body.auto_recurring.transaction_amount, 28800)
  assert.equal(puts[0].body.auto_recurring.frequency, 1)
  assert.equal(puts[0].body.auto_recurring.currency_id, 'ARS')

  const sus = await pg.pgOne(`SELECT monto_ars FROM suscripciones WHERE iglesia_id=$1`, [igId])
  assert.equal(Number(sus.monto_ars), 28800)
  assert.equal(await cfgDe(igId, 'promo_hasta'), '')
  assert.equal(await cfgDe(igId, 'promo_codigo'), 'TEST20')

  // Idempotencia: segunda corrida completa no vuelve a PUTear.
  const fake2 = fakeMp({ montoActual: 28800 })
  await procesarPromosVencidas({ mpRequest: fake2.fn, now: new Date() })
  assert.equal(fake2.calls.filter(c => c.method === 'PUT').length, 0)
})

test('futura, pending y borde (=hoy): cero llamadas a MP', { skip: !hasDb }, async () => {
  await sembrar({ promoHastaDias: 7, preapprovalId: 'PREA-FUT' })
  await sembrar({ promoHastaDias: -1, estado: 'pending', preapprovalId: 'PREA-PEND' })
  await sembrar({ promoHastaDias: 0, preapprovalId: 'PREA-HOY' })

  const fake = fakeMp({})
  await procesarPromosVencidas({ mpRequest: fake.fn, now: new Date() })
  assert.equal(fake.calls.length, 0)
})

test('ya revertida en MP: cero PUTs y limpia el marker; monto inesperado no se toca', { skip: !hasDb }, async () => {
  const igOk = await sembrar({ promoHastaDias: -3, preapprovalId: 'PREA-YA' })
  const igRaro = await sembrar({ promoHastaDias: -3, preapprovalId: 'PREA-RARA' })

  const fake = fakeMp({ montoPorPreapproval: { 'PREA-YA': 28800, 'PREA-RARA': 9999 } })
  await procesarPromosVencidas({ mpRequest: fake.fn, now: new Date() })
  assert.equal(fake.calls.filter(c => c.method === 'PUT').length, 0)
  assert.equal(await cfgDe(igOk, 'promo_hasta'), '')
  // La rara ya quedó intacta en esta misma corrida (monto inesperado):
  assert.equal(await cfgDe(igRaro, 'promo_hasta'), offsetFecha(-3))

  const fakeRaro = fakeMp({ montoPorPreapproval: { 'PREA-RARA': 9999 }, montoActual: 9999 })
  await procesarPromosVencidas({ mpRequest: fakeRaro.fn, now: new Date() })
  assert.equal(fakeRaro.calls.filter(c => c.method === 'PUT').length, 0)
  assert.equal(await cfgDe(igRaro, 'promo_hasta'), offsetFecha(-3))
})

test('PUT con error: no muta nada y la corrida siguiente completa la reversión', { skip: !hasDb }, async () => {
  const igId = await sembrar({ promoHastaDias: -2, preapprovalId: 'PREA-FAIL' })

  const fakeFail = fakeMp({ montoActual: 23040, putStatus: 500 })
  await procesarPromosVencidas({ mpRequest: fakeFail.fn, now: new Date() })
  assert.equal(await cfgDe(igId, 'promo_hasta'), offsetFecha(-2))
  const susAntes = await pg.pgOne(`SELECT monto_ars FROM suscripciones WHERE iglesia_id=$1`, [igId])
  assert.equal(Number(susAntes.monto_ars), 23040)

  const fakeOk = fakeMp({ montoActual: 23040 })
  await procesarPromosVencidas({ mpRequest: fakeOk.fn, now: new Date() })
  const susDespues = await pg.pgOne(`SELECT monto_ars FROM suscripciones WHERE iglesia_id=$1`, [igId])
  assert.equal(Number(susDespues.monto_ars), 28800)
  assert.equal(await cfgDe(igId, 'promo_hasta'), '')
})
