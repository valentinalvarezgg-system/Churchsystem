import { pgOne } from './pg.js'
import { getCommercialPlan } from './billing.js'
import { effectivePlanDetail } from '../middlewares/plan.js'

// Cupo de personas según el plan comercial efectivo de la iglesia.
export async function getPersonaLimit(iglesiaId, userPlan = null) {
  const { commercialPlan } = await effectivePlanDetail(iglesiaId, userPlan)
  const plan = getCommercialPlan(commercialPlan)
  return { plan: commercialPlan, limit: Number(plan?.personas ?? 0) }
}

export async function countPersonas(iglesiaId) {
  const row = await pgOne(
    'SELECT COUNT(*)::int AS n FROM "Persona" WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL',
    [Number(iglesiaId)]
  )
  return Number(row?.n || 0)
}

export function personaLimitError({ plan, limit }) {
  return {
    error: `Alcanzaste el límite de personas de tu plan (${limit}). Mejorá tu plan para seguir agregando.`,
    code: 'PERSONAS_LIMIT',
    limit,
    plan,
  }
}
