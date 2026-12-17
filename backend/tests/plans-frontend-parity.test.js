/**
 * Plans parity between backend billing (source of truth) and the frontend
 * catalog helpers. Catches plans missing from the picker/checkout and legacy
 * tier mappings drifting. No database needed.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  COMMERCIAL_PLANS, LEGACY_PLAN_MAP, getPlanCatalog, resolveAccessTier as backendTier,
} from '../src/lib/billing.js'
import {
  COMMERCIAL_PLAN_ORDER, normalizeCommercialPlan, resolveAccessTier as frontendTier,
} from '../../frontend/src/lib/commercialPlans.js'

test('every catalog plan is listed and normalized by the frontend', () => {
  const catalogIds = getPlanCatalog({ country: 'AR' }).map(plan => plan.id)
  assert.deepEqual([...COMMERCIAL_PLAN_ORDER].sort(), [...catalogIds].sort())
  for (const id of catalogIds) {
    assert.equal(normalizeCommercialPlan(id), id, id)
    assert.equal(frontendTier(id), backendTier(id), id)
  }
})

test('legacy plan keys map to the same commercial plan and tier as the backend', () => {
  for (const [legacy, canonical] of Object.entries(LEGACY_PLAN_MAP)) {
    assert.equal(normalizeCommercialPlan(legacy), canonical, legacy)
    assert.equal(frontendTier(legacy), backendTier(canonical), legacy)
  }
  for (const key of Object.keys(COMMERCIAL_PLANS)) {
    assert.equal(frontendTier(key), backendTier(key), key)
  }
})
