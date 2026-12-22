import { Router } from 'express'
import { requireAuth } from '../middlewares/auth.js'
import { PLANES, effectivePlanDetail } from '../middlewares/plan.js'
import { pgOne } from '../lib/pg.js'
import { getCommercialPlan, getPlanCatalog, normalizePlan } from '../lib/billing.js'

const router = Router()

// GET /plan/me — plan activo del usuario + datos de suscripción si existen
router.get('/me', requireAuth, async (req, res) => {
  const rawPlan = req.user?.plan || 'STARTER'
  // Plan efectivo trial-aware (misma lógica que requirePlan): sin esto el
  // front bloquea módulos PRO durante el trial aunque el banner diga PRO.
  const detail = await effectivePlanDetail(req.user?.iglesiaId, rawPlan)
  const plan = detail.plan
  const commercialPlan = normalizePlan(detail.source === 'jwt' ? rawPlan : plan)
  const p = PLANES[plan] || PLANES.STARTER
  const commercial = getCommercialPlan(commercialPlan)

  // Buscar suscripción activa de la iglesia (puede no existir aún)
  let suscripcion = null
  try {
    suscripcion = await pgOne(
      `SELECT id, platform, plan_name, status, amount, currency, created_at, updated_at
         FROM payments
        WHERE iglesia_id = $1
          AND status IN ('active','authorized','approved','ACTIVE')
        ORDER BY created_at DESC
        LIMIT 1`,
      [Number(req.user.iglesiaId)]
    )
  } catch {
    // La tabla payments puede no existir aún — no es un error
  }

  res.json({
    commercialPlan,
    commercialMeta: commercial ? {
      key: commercial.key,
      audience: commercial.audience,
      featured: commercial.featured,
      free: commercial.free,
      brandingRequired: commercial.brandingRequired,
      personas: commercial.personas,
      includedWhatsApp: commercial.includedWhatsApp,
      includedSms: commercial.includedSms,
      labels: commercial.labels,
      descriptions: commercial.descriptions,
    } : null,
    plan,
    effectivePlan: plan,
    enTrial: detail.enTrial,
    trialFin: detail.trialFin,
    nombre: p.nombre,
    precio: p.precio,
    modulos: p.modulos,
    // Módulos legalmente ocultos (misma regla que server.js): el menú los
    // esconde en vez de dejar ítems que llevan a un callejón sin salida.
    modulosLegales: (() => {
      const env = process.env.LEGAL_HIDE_FINANZAS_ORACION
      return typeof env === 'string' ? env.toLowerCase() !== 'true' : process.env.NODE_ENV !== 'production'
    })(),
    suscripcion: suscripcion || null,
  })
})

// GET /plan/lista — lista pública de planes con precios (sin auth)
router.get('/lista', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  res.json(getPlanCatalog({
    country: req.query.country || 'AR',
    language: req.query.lang || req.headers['accept-language'] || 'es',
  }))
})

export default router
