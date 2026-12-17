import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getSeatsLimit } from '../src/lib/billing.js'

test('getSeatsLimit: asientos por plan comercial (Free 1, Starter 3, Pro 10, Max 25, Church ilimitado)', () => {
  assert.equal(getSeatsLimit('FREE'), 1)
  assert.equal(getSeatsLimit('STARTER'), 3)
  assert.equal(getSeatsLimit('PRO'), 10)
  assert.equal(getSeatsLimit('MAX'), 25)
  assert.equal(getSeatsLimit('CHURCH_100'), null)
  assert.equal(getSeatsLimit('CHURCH_500'), null)
  assert.equal(getSeatsLimit('CHURCH_1000'), null)
})
