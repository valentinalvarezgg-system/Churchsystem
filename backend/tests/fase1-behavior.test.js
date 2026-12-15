/**
 * tests/fase1-behavior.test.js — Tests de comportamiento (Fase 1 del plan
 * post-audit). A diferencia de security.test.js (string-match), estos
 * ejecutan lógica real:
 *  1. variation(): bordes 0→0, 0→5, 5→0.
 *  2. mpAmountMatches(): el monto de MP debe coincidir con el esperado.
 *  3. Rotación de refresh con CAS: dos refresh simultáneos con el mismo
 *     token → exactamente un ganador (requiere DATABASE_URL; en CI hay
 *     un Postgres efímero, si no está seteado el test se saltea).
 *
 * Ejecutar: node --test backend/tests/fase1-behavior.test.js
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { variation } from '../src/lib/variation.js'
import { mpAmountMatches, undiscountAmount, applyDiscount, COMMERCIAL_PLANS } from '../src/lib/billing.js'

test('variation: bordes', () => {
  assert.equal(variation(0, 0), 0)
  assert.equal(variation(5, 0), 100)
  assert.equal(variation(10, 5), 100)
  assert.equal(variation(5, 10), -50)
  assert.equal(variation(0, 5), -100)
})

test('mpAmountMatches: monto MP vs esperado', () => {
  assert.equal(mpAmountMatches(15000, 15000), true)
  assert.equal(mpAmountMatches(15000.0, 15000), true)
  assert.equal(mpAmountMatches(1, 15000), false)
  assert.equal(mpAmountMatches(15000, null), false)
  assert.equal(mpAmountMatches(15000, 0), false)
  assert.equal(mpAmountMatches(0, 15000), false)
})

test('undiscountAmount: inverso de applyDiscount y fail-closed', () => {
  assert.equal(undiscountAmount(23040, 20), 28800)
  for (const plan of Object.values(COMMERCIAL_PLANS).filter(p => !p.free)) {
    const ars = Number(plan.prices?.ARS || 0)
    if (ars > 0) assert.equal(undiscountAmount(applyDiscount(ars, 15).amount, 15), ars)
  }
  assert.equal(undiscountAmount(1000, 0), null)
  assert.equal(undiscountAmount(1000, 100), null)
  assert.equal(undiscountAmount(1000, null), null)
  assert.equal(undiscountAmount(0, 20), null)
  assert.equal(undiscountAmount(null, 20), null)
})

const hasDb = Boolean(process.env.DATABASE_URL)

test('refresh CAS: un solo ganador por token', { skip: !hasDb }, async () => {
  const { pgExec } = await import('../src/lib/pg.js')
  const sessions = await import('../src/lib/sessions.js')
  await sessions.ensureSessionsSchema()

  const sessionId = crypto.randomUUID()
  const refreshToken = crypto.randomBytes(48).toString('base64url')
  try {
    await pgExec(
      'INSERT INTO sesiones_auth (id, usuario_id, iglesia_id, scope, token_hash, dispositivo, ip, expira_at) VALUES ($1,$2,NULL,$3,$4,$5,$6,$7)',
      [sessionId, 999000999, 'ADMIN', sessions.hash(refreshToken), 'test', '127.0.0.1', new Date(Date.now() + 3600000).toISOString()]
    )

    const results = await Promise.allSettled([
      sessions.refreshSession(refreshToken),
      sessions.refreshSession(refreshToken),
    ])
    const ok = results.filter(r => r.status === 'fulfilled')
    const bad = results.filter(r => r.status === 'rejected')
    assert.equal(ok.length, 1, 'exactamente un refresh gana')
    assert.equal(bad.length, 1, 'el otro pierde')
    assert.equal(bad[0].reason.code, 'SESION_INVALIDA')

    // El token viejo ya no sirve; el nuevo sí rota.
    await assert.rejects(sessions.refreshSession(refreshToken), /Sesión inválida/)
    const again = await sessions.refreshSession(ok[0].value.refreshToken)
    assert.ok(again.refreshToken)
  } finally {
    await pgExec('DELETE FROM sesiones_auth WHERE id=$1', [sessionId]).catch(() => {})
  }
})
