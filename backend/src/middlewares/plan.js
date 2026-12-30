import { COMMERCIAL_PLANS, LEGACY_PLAN_MAP, resolveAccessTier } from '../lib/billing.js'
import { pgMany } from '../lib/pg.js'

export const PLANES = {
  STARTER: {
    nombre: 'Starter', precio: 29,
    modulos: [
      'dashboard','personas','grupos','perfil','checkin',
      'comunicados','seguimiento','discipulado','users',
    ],
  },
  PRO: {
    nombre: 'Pro', precio: 59,
    modulos: [
      'dashboard','personas','grupos','perfil','checkin',
      'comunicados','seguimiento','discipulado','analytics',
      'asistencia','calendario','mensajes','alertas',
      'reportes','historial','consolidacion','configuracion',
      'users','backup',
    ],
  },
  MAX: {
    nombre: 'Max', precio: 99,
    modulos: [
      'dashboard','personas','grupos','perfil','checkin',
      'comunicados','seguimiento','discipulado','analytics',
      'asistencia','calendario','mensajes','alertas',
      'reportes','historial','consolidacion','configuracion',
      'users','permisos','excel-ia','asistente-ia','backup','premium',
    ],
  },
}

export function resolvePlan(raw = 'STARTER') {
  return resolveAccessTier(raw)
}

// Plan comercial guardado en DB: desconocido o vacío cae al piso indicado
// (normalizePlan por defecto regala PRO, no sirve para valores persistidos).
function storedCommercialPlan(value, fallback = 'STARTER') {
  const raw = String(value || '').trim()
  if (!raw) return fallback
  const key = LEGACY_PLAN_MAP[raw.toLowerCase()] || raw.toUpperCase()
  return COMMERCIAL_PLANS[key] ? key : fallback
}

/**
 * Calcula el plan efectivo de una iglesia considerando:
 *   1. Trial activo  → PRO
 *   2. Suscripción paga vigente → plan suscripto
 *   3. Gracia vigente → plan suscripto
 *   4. Baja explícita a FREE → FREE
 *   5. Sin nada activo → piso STARTER (nunca el plan crudo del signup)
 *
 * Devuelve `plan` (tier de acceso: STARTER/PRO/MAX) y `commercialPlan`
 * (clave comercial: FREE/STARTER/PRO/MAX/CHURCH_*) para cuotas y asientos.
 */
export async function effectivePlanDetail(iglesiaId, userPlan) {
  if (!iglesiaId) {
    const commercialPlan = storedCommercialPlan(userPlan, 'STARTER')
    return {
      plan: resolveAccessTier(commercialPlan),
      commercialPlan,
      enTrial: false,
      trialFin: null,
      source: 'jwt',
    }
  }
  try {
    const rows = await pgMany(
      `SELECT "clave","valor" FROM "Configuracion"
        WHERE "iglesiaId"=$1
          AND "clave" IN ('trial_fin','suscripcion_activa','plan','suscripcion_vence','onboarding_plan')`,
      [iglesiaId]
    )
    const cfg = Object.fromEntries(rows.map(r => [r.clave, r.valor]))
    const hoy = new Date().toISOString().slice(0, 10)

    // Trial activo → acceso al plan elegido al registrarse.
    // Las iglesias antiguas sin onboarding_plan conservan el trial PRO histórico.
    if (cfg.trial_fin && hoy <= cfg.trial_fin) {
      const commercialPlan = storedCommercialPlan(cfg.onboarding_plan, 'PRO')
      return {
        plan: resolveAccessTier(commercialPlan),
        commercialPlan,
        enTrial: true,
        trialFin: cfg.trial_fin,
        source: 'trial',
      }
    }

    // Suscripción paga vigente
    if (cfg.suscripcion_activa === '1' && cfg.suscripcion_vence && hoy <= cfg.suscripcion_vence) {
      const commercialPlan = storedCommercialPlan(cfg.plan, 'STARTER')
      return {
        plan: resolveAccessTier(commercialPlan),
        commercialPlan,
        enTrial: false,
        trialFin: cfg.trial_fin || null,
        source: 'suscripcion',
      }
    }

    // Gracia: buscar en tabla suscripciones
    try {
      const sus = await pgMany(
        `SELECT plan, gracia_hasta FROM suscripciones
          WHERE iglesia_id=$1 AND gracia_hasta > NOW()
          ORDER BY creado_at DESC LIMIT 1`,
        [iglesiaId]
      )
      if (sus.length > 0) {
        const commercialPlan = storedCommercialPlan(sus[0].plan, 'STARTER')
        return {
          plan: resolveAccessTier(commercialPlan),
          commercialPlan,
          enTrial: false,
          trialFin: cfg.trial_fin || null,
          source: 'gracia',
        }
      }
    } catch { /* tabla puede no existir aún */ }

    // Con iglesia y sin trial/suscripción/gracia: NUNCA el plan elegido en el
    // signup (User.plan se guarda antes de pagar; usarlo regala ese plan para siempre).
    // La baja explícita a Free (plan='FREE' escrito por degradarAFree) sí se respeta.
    const commercialPlan = storedCommercialPlan(cfg.plan, '') === 'FREE' ? 'FREE' : 'STARTER'
    return {
      plan: resolveAccessTier(commercialPlan),
      commercialPlan,
      enTrial: false,
      trialFin: cfg.trial_fin || null,
      source: 'jwt',
    }
  } catch {
    return { plan: 'STARTER', commercialPlan: 'STARTER', enTrial: false, trialFin: null, source: 'jwt' }
  }
}

export async function effectivePlan(iglesiaId, userPlan) {
  return (await effectivePlanDetail(iglesiaId, userPlan)).plan
}

export function requirePlan(modulo) {
  return async (req, res, next) => {
    const plan    = await effectivePlan(req.user?.iglesiaId, req.user?.plan)
    const planDef = PLANES[plan]
    if (!planDef || !planDef.modulos.includes(modulo)) {
      return res.status(403).json({ error: 'Módulo no disponible en tu plan', plan, modulo })
    }
    req.effectivePlan = plan
    next()
  }
}

export function injectPlan(req, _res, next) {
  req.plan = resolvePlan(req.user?.plan || 'STARTER')
  next()
}
