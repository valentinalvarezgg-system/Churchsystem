/**
 * stripe.js — Checkout con tarjeta vía Stripe
 *
 * Rutas:
 *   POST /stripe/crear-sesion   → Stripe Checkout session (hosted)
 *   POST /stripe/webhook        → webhook de Stripe (payment_intent / checkout)
 */
import { Router } from 'express'
import Stripe from 'stripe'
import logger from '../lib/logger.js'
import { requireAuth, requireRol } from '../middlewares/auth.js'
import { pgExec, pgMany, pgOne } from '../lib/pg.js'
import { upsertTenantConfig } from '../lib/tenant-config.js'
import { applyDiscount, getPlanPrice, normalizePlan, PLANES } from '../lib/billing.js'
import { getPromoDisponible as getPromo } from './promo-codes.js'

const router = Router()

const STRIPE_SK  = process.env.STRIPE_SECRET_KEY || ''
const STRIPE_WHK = process.env.STRIPE_WEBHOOK_SECRET || ''
const PUBLIC_URL = process.env.PUBLIC_URL || ''

function safePublicUrl() {
  const raw = String(PUBLIC_URL || '').trim()
  if (!raw) return null
  try {
    const u = new URL(raw)
    return `${u.protocol}//${u.host}`
  } catch { return null }
}

async function getCfg(iglesiaId) {
  const rows = await pgMany(
    'SELECT "clave","valor" FROM "Configuracion" WHERE "iglesiaId"=$1 OR "iglesiaId" IS NULL ORDER BY "iglesiaId" NULLS FIRST',
    [iglesiaId]
  )
  return Object.fromEntries(rows.map(r => [r.clave, r.valor]))
}

async function setCfg(iglesiaId, clave, valor) {
  await upsertTenantConfig(iglesiaId, { [clave]: String(valor ?? '') }, { allowEmpty: true })
}

// getPromo: compartido en promo-codes.js (getPromoDisponible)

// ── POST /stripe/crear-sesion ─────────────────────────────────────
router.post('/crear-sesion', requireAuth, requireRol('PASTOR_GENERAL'), async (req, res) => {
  if (!STRIPE_SK)
    return res.status(503).json({ error: 'Stripe no configurado. Agregá STRIPE_SECRET_KEY en el servidor.' })
  const base = safePublicUrl()
  if (!base)
    return res.status(503).json({ error: 'PUBLIC_URL no configurado para checkout.' })

  const stripe = new Stripe(STRIPE_SK, { apiVersion: '2024-04-10' })

  const { plan = 'PRO', currency, promo } = req.body || {}
  const cfgAll = await getCfg(req.user.iglesiaId)
  const planKey = normalizePlan(plan)
  if (planKey === 'FREE') {
    return res.status(400).json({ error: 'El plan Free no requiere checkout.' })
  }
  const planInfo = PLANES[planKey]
  const selectedCurrency = String(currency || cfgAll.divisa || 'USD').toUpperCase()
  const price = getPlanPrice(planKey, selectedCurrency)
  const promoCode = await getPromo(promo || cfgAll.promoCode)
  const discount = promoCode ? applyDiscount(price.amount, promoCode.descuento_porcentaje) : { amount: price.amount, discountAmount: 0 }
  const nombreIglesia = cfgAll.nombre_iglesia || 'Iglesia'
  const checkoutRef = `${req.user.id}|${req.user.iglesiaId}|${planKey}|${promoCode?.code || ''}|${Date.now()}`

  // Stripe expects amount in smallest currency unit (cents for USD)
  // For zero-decimal currencies (CLP, COP etc) use amount directly
  const ZERO_DECIMAL = ['CLP','COP','ARS','UYU','BRL']
  const unitAmount = ZERO_DECIMAL.includes(price.currency)
    ? Math.round(discount.amount)
    : Math.round(discount.amount * 100)

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{
        price_data: {
          currency: price.currency.toLowerCase(),
          product_data: {
            name: `Church System ${planInfo.label.es} — ${nombreIglesia}`,
            description: promoCode
              ? `Suscripción mensual con ${promoCode.descuento_porcentaje}% OFF`
              : `Suscripción mensual — hasta ${planInfo.personas === 99999 ? 'ilimitadas' : planInfo.personas} personas`,
          },
          unit_amount: unitAmount,
        },
        quantity: 1,
      }],
      success_url: `${base}/app/configuracion?pago=ok&metodo=stripe`,
      cancel_url: `${base}/app/configuracion?pago=error`,
      metadata: { checkoutRef, iglesiaId: String(req.user.iglesiaId), userId: String(req.user.id), planKey },
      client_reference_id: checkoutRef,
    })

    await setCfg(req.user.iglesiaId, 'plan_pendiente', planKey)
    await setCfg(req.user.iglesiaId, 'checkout_reference', checkoutRef)
    await setCfg(req.user.iglesiaId, 'stripe_session_id', session.id)
    await setCfg(req.user.iglesiaId, 'stripe_expected_amount', String(discount.amount))
    await setCfg(req.user.iglesiaId, 'stripe_expected_currency', price.currency)
    await setCfg(req.user.iglesiaId, 'stripe_last_checkout_at', new Date().toISOString())

    res.json({
      ok: true,
      sessionId: session.id,
      url: session.url,
      plan: { id: planKey, label: planInfo.label.es },
      currency: price.currency,
      originalPrice: price.amount,
      finalPrice: discount.amount,
      discount: promoCode ? { code: promoCode.code, percentage: promoCode.descuento_porcentaje } : null,
    })
  } catch (err) {
    logger.error({ err: err.message }, 'Stripe crear-sesion error')
    res.status(500).json({ error: err.message })
  }
})

// ── POST /stripe/webhook ──────────────────────────────────────────
// Stripe llama este endpoint cuando el pago se completa
router.post('/webhook', async (req, res) => {
  // Fail-closed y en orden: firma primero, proceso, recién ahí el 200.
  // (Ackear antes dejaba pagos sin activar y sin reintento de Stripe.)
  if (!STRIPE_WHK) {
    logger.warn('Stripe webhook recibido sin STRIPE_WEBHOOK_SECRET — ignorando')
    return res.status(400).json({ error: 'Webhook no configurado' })
  }
  if (!STRIPE_SK) return res.status(503).json({ error: 'Stripe no configurado' })

  const stripe = new Stripe(STRIPE_SK, { apiVersion: '2024-04-10' })

  let event
  try {
    const sig = req.headers['stripe-signature']
    event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WHK)
  } catch (err) {
    logger.warn({ err: err.message }, 'Stripe webhook signature error')
    return res.status(400).json({ error: 'Invalid signature' })
  }

  // Observabilidad 3DS/SCA: un fallo de autenticación o una sesión expirada
  // nunca activan el plan (solo checkout.session.completed activa, abajo),
  // pero quedan registrados para diagnóstico.
  if (event.type === 'payment_intent.authentication_failure' || event.type === 'checkout.session.expired') {
    logger.warn({ eventType: event.type, objectId: event.data?.object?.id || null }, 'Stripe: autenticación fallida o sesión expirada (sin activación)')
    return res.status(200).json({ ok: true })
  }

  if (event.type !== 'checkout.session.completed') return res.status(200).json({ ok: true })

  try {
    const session = event.data.object
    const { iglesiaId, userId, planKey } = session.metadata || {}
    if (!iglesiaId || !planKey) return res.status(200).json({ ok: true })

    if (session.payment_status !== 'paid') {
      logger.info({ sessionId: session.id, paymentStatus: session.payment_status }, 'Stripe webhook: sesión no pagada, ignorada')
      return res.status(200).json({ ok: true })
    }

    const resolvedPlan = normalizePlan(planKey)
    if (!PLANES[resolvedPlan]) return res.status(200).json({ ok: true })

    const cfg = await getCfg(Number(iglesiaId))

    // Dedup: este pago ya activó (un reenvío de Stripe no extiende el plan).
    if (cfg.stripe_payment_id && session.payment_intent && cfg.stripe_payment_id === String(session.payment_intent)) {
      logger.info({ sessionId: session.id }, 'Stripe webhook duplicado ignorado')
      return res.status(200).json({ ok: true })
    }

    // Monto/moneda contra lo congelado al crear la sesión (fallback: lista menos promo del ref).
    const monedaEsp0 = String(cfg.stripe_expected_currency || session.currency || 'USD').toUpperCase()
    const precioLista = getPlanPrice(resolvedPlan, monedaEsp0)
    const promoDelRef = String(session.metadata?.checkoutRef || '').split('|')[3] || ''
    const promoSess = promoDelRef ? await getPromo(promoDelRef).catch(() => null) : null
    const esperadoBase = cfg.stripe_expected_amount
      ? Number(cfg.stripe_expected_amount)
      : (promoSess ? applyDiscount(precioLista.amount, promoSess.descuento_porcentaje).amount : precioLista.amount)
    const monedaEsp = String(cfg.stripe_expected_currency || precioLista.currency || session.currency || '').toUpperCase()
    const monedaSes = String(session.currency || '').toUpperCase()
    const ZERO_DECIMAL = ['CLP', 'COP', 'ARS', 'UYU', 'BRL']
    const esperadoMinor = ZERO_DECIMAL.includes(monedaEsp) ? Math.round(esperadoBase) : Math.round(esperadoBase * 100)
    if (monedaSes !== monedaEsp || Number(session.amount_total) !== esperadoMinor) {
      logger.error({ iglesiaId, amountTotal: session.amount_total, monedaSes, esperadoMinor, monedaEsp }, 'Stripe webhook: monto/moneda no coincide — no se activa')
      return res.status(200).json({ ok: true })
    }

    const planInfo = PLANES[resolvedPlan]
    const vence = new Date()
    vence.setMonth(vence.getMonth() + 1)

    const updates = {
      plan:               resolvedPlan,
      plan_label:         planInfo.label.es,
      plan_personas_max:  String(planInfo.personas),
      suscripcion_activa: '1',
      suscripcion_vence:  vence.toISOString().slice(0, 10),
      ultimo_pago:        new Date().toISOString().slice(0, 10),
      stripe_payment_id:  session.payment_intent || session.id,
      stripe_session_id:  '',
      plan_pendiente:     '',
      metodo_pago:        'stripe',
    }

    await upsertTenantConfig(Number(iglesiaId), updates, { allowEmpty: true })

    logger.info({ plan: resolvedPlan, iglesiaId, userId, sessionId: session.id }, 'Stripe pago aprobado')
    return res.status(200).json({ ok: true })
  } catch (err) {
    logger.error({ err: err.message }, 'Stripe webhook processing error')
    return res.status(500).json({ error: 'Processing failed' })
  }
})

export default router
