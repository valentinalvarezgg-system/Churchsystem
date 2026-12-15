import { Router } from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import { pgExec, pgMany, pgOne } from '../lib/pg.js'
import { issueSession, revocarTodas } from '../lib/sessions.js'
import { requireAuth } from '../middlewares/auth.js'
import { normalizePlan, PLANES } from '../lib/billing.js'
import { getContactMailStatus, runContactMailSmoke } from '../lib/contact-mail.js'
import { upsertTenantConfig } from '../lib/tenant-config.js'
import logger from '../lib/logger.js'

const router = Router()

// ── Schema bootstrap (idempotente) ───────────────────────────────────────────
let schemaReadyPromise = null
async function ensureGodModeSchema() {
  if (schemaReadyPromise) return schemaReadyPromise
  schemaReadyPromise = (async () => {
    await pgExec(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "es_superadmin" BOOLEAN NOT NULL DEFAULT false`).catch(() => {})
    await pgExec(`
      CREATE TABLE IF NOT EXISTS godmode_audit (
        id         SERIAL PRIMARY KEY,
        usuario_id INTEGER NOT NULL,
        accion     TEXT    NOT NULL,
        detalle    JSONB   NOT NULL DEFAULT '{}',
        ip         TEXT,
        creado_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `).catch(err => logger.error({ err: err.message }, 'godmode_audit: fallo al crear tabla (no-fatal)'))
    await pgExec(`CREATE INDEX IF NOT EXISTS idx_godmode_audit_usuario ON godmode_audit(usuario_id)`).catch(() => {})
  })().catch(err => {
    schemaReadyPromise = null
    throw err
  })
  return schemaReadyPromise
}

// ── Audit log ─────────────────────────────────────────────────────────────────
async function auditLog(userId, accion, detalle, ip) {
  await pgExec(
    `INSERT INTO godmode_audit (usuario_id, accion, detalle, ip, creado_at)
     VALUES ($1,$2,$3::jsonb,$4,CURRENT_TIMESTAMP)`,
    [userId, accion, JSON.stringify(detalle || {}), String(ip || '')]
  ).catch(err => logger.warn({ err: err.message }, 'godmode_audit write failed (non-fatal)'))
}

// ── Middleware: es_superadmin verificado contra DB en cada request ───────────
// No confiar en el JWT — releer de DB explícitamente.
async function requiereSuperadmin(req, res, next) {
  if (!req.user?.id) return res.status(401).json({ error: 'No autenticado' })
  await ensureGodModeSchema()
  const u = await pgOne(
    `SELECT "es_superadmin","activo" FROM "User"
      WHERE "id"=$1 AND "deletedAt" IS NULL LIMIT 1`,
    [req.user.id]
  ).catch(() => null)
  if (!u || !u.activo || !u.es_superadmin) {
    logger.warn({ userId: req.user.id, path: req.path }, 'GodMode: acceso denegado (es_superadmin=false)')
    return res.status(403).json({ error: 'Acceso superadmin requerido' })
  }
  return next()
}

// ── Stack de protección ──────────────────────────────────────────────────────
// El acceso GodMode se otorga solo via script offline: node scripts/make-superadmin.mjs <email>
// El login usa el flujo normal /auth/login — este stack valida es_superadmin en DB en cada request.
const gdProtect = [requireAuth, requiereSuperadmin]

// ── POST /godmode/login — puerta única del owner ──────────────────────────────
// La sesión owner SOLO la emite este endpoint (y el filtro es_superadmin va en
// la misma decisión server-side). Cualquier otro caso (no existe, no es owner,
// password mala) recibe el mismo 401 genérico que /auth/login: sin enumeración.
// El login normal rechaza a los superadmin (ver routes/auth.js).
const godmodeLoginLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => String(req.body?.email || '').trim().toLowerCase() || req.ip,
  message: { code: 'AUTH_RATE_LIMITED', error: 'Demasiados intentos. Esperá un rato y volvé a intentar.' },
})

const esSuper = (u) => u?.es_superadmin === true || u?.es_superadmin === 1 || u?.es_superadmin === '1'
const DUMMY_HASH = bcrypt.hashSync('godmode-login-dummy', 10)

router.post('/login', godmodeLoginLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  const genericDenied = async (userId) => {
    await ensureGodModeSchema().catch(() => {})
    await auditLog(userId || 0, 'LOGIN_DENIED', { email }, req.ip)
    return res.status(401).json({ code: 'AUTH_INVALID_CREDENTIALS', error: 'Credenciales inválidas' })
  }
  if (!email || !password) {
    return res.status(400).json({ code: 'AUTH_MISSING_CREDENTIALS', error: 'Email y contraseña requeridos' })
  }
  await new Promise(r => setTimeout(r, 50 + Math.random() * 100))
  try {
    await ensureGodModeSchema()
    const user = await pgOne(
      'SELECT * FROM "User" WHERE lower("email")=lower($1) AND "activo"=true AND "deletedAt" IS NULL LIMIT 1',
      [email]
    )
    // Compare siempre (dummy si no hay usuario/hash) para no filtrar
    // existencia de la cuenta por timing.
    const passwordHash = String(user?.password || '').trim()
    const passwordOk = await bcrypt.compare(password, passwordHash || DUMMY_HASH).catch(() => false)
    if (!user || !passwordHash || !passwordOk) return genericDenied(user?.id || 0)
    if (!esSuper(user)) return genericDenied(user.id)
    const session = await issueSession({ ...user, scope: 'GODMODE' }, req, res, { persistent: false })
    await auditLog(user.id, 'LOGIN_OK', {}, req.ip)
    return res.json({ token: session.accessToken, refreshToken: session.refreshToken, expiresIn: session.expiresIn, user: session.user })
  } catch (error) {
    logger.error({ err: error?.message }, 'Error en godmode login')
    return res.status(500).json({ code: 'AUTH_UNEXPECTED', error: 'Error de autenticación' })
  }
})

// Salud de servicios sin secretos: solo booleanos/modo, jamás valores.
function servicesStatus() {
  const mpToken = String(process.env.MP_ACCESS_TOKEN || '')
  return {
    resend: Boolean(process.env.RESEND_API_KEY),
    fcm: Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS)
      || existsSync(path.join(process.env.HOME || '', '.config/church-system/firebase-service-account.json')),
    mercadoPago: !mpToken ? 'none' : mpToken.startsWith('TEST-') ? 'test' : 'live',
    backupR2: existsSync(path.join(process.env.HOME || '', '.config/church-system/backup-r2.env')),
  }
}

// ── GET /godmode/overview ─────────────────────────────────────────────────────
router.get('/overview', ...gdProtect, async (_req, res) => {
  const [users, churches, plans, payments, oauth, mailCfg, suscripcionesRecientes] = await Promise.all([
    pgOne('SELECT COUNT(*)::int AS total FROM "User" WHERE "deletedAt" IS NULL'),
    pgOne('SELECT COUNT(*)::int AS total FROM "Iglesia" WHERE "deletedAt" IS NULL'),
    pgMany('SELECT "plan", COUNT(*)::int AS total FROM "User" WHERE "deletedAt" IS NULL GROUP BY "plan" ORDER BY total DESC'),
    pgMany(
      `SELECT c."iglesiaId", i."nombre" AS iglesia, c."valor" AS ultimoPago
         FROM "Configuracion" c
         LEFT JOIN "Iglesia" i ON i."id" = c."iglesiaId"
        WHERE c."clave"='ultimo_pago'
        ORDER BY c."updatedAt" DESC LIMIT 20`
    ),
    pgMany(
      `SELECT u."id", u."email", u."nombre", u."iglesiaId", i."nombre" AS iglesia,
              u."oauth_provider", u."createdAt"
         FROM "User" u
         LEFT JOIN "Iglesia" i ON i."id" = u."iglesiaId"
        WHERE u."deletedAt" IS NULL
          AND u."oauth_provider" IS NOT NULL AND u."oauth_provider" <> ''
        ORDER BY u."createdAt" DESC LIMIT 50`
    ),
    pgMany(
      `SELECT c."iglesiaId", i."nombre" AS iglesia, c."clave", c."valor", c."updatedAt"
         FROM "Configuracion" c
         LEFT JOIN "Iglesia" i ON i."id" = c."iglesiaId"
        WHERE c."clave" IN ('email_from','resend_key','resend_status')
        ORDER BY c."updatedAt" DESC LIMIT 100`
    ),
    pgMany(
      `SELECT s.id, s.iglesia_id, i."nombre" AS iglesia, s.proveedor, s.plan, s.estado,
              s.monto_usd, s.monto_ars, s.proximo_cobro_at, s.gracia_hasta, s.creado_at
         FROM suscripciones s
         LEFT JOIN "Iglesia" i ON i.id = s.iglesia_id
        ORDER BY s.creado_at DESC LIMIT 50`
    ).catch(() => []),
  ])

  const paidChurchIds = new Set(payments.map(p => Number(p.iglesiaid || p.iglesiaId)).filter(Boolean))
  // shortcut: tope 1000 sin paginar; si se supera, paginar billing
  const allChurchRows = await pgMany('SELECT "id","nombre","createdAt" FROM "Iglesia" WHERE "deletedAt" IS NULL ORDER BY "createdAt" DESC LIMIT 1000')
  const cfgRows = await pgMany(
    `SELECT "iglesiaId", clave, valor FROM "Configuracion"
      WHERE clave IN ('plan','suscripcion_vence','suscripcion_activa')`
  ).catch(() => [])
  const cfgByIglesia = {}
  for (const row of cfgRows) {
    const id = Number(row.iglesiaId ?? row.iglesiaid)
    if (!id) continue
    ;(cfgByIglesia[id] ||= {})[row.clave] = row.valor
  }
  const billing = allChurchRows.map(ch => {
    const cfg = cfgByIglesia[Number(ch.id)] || {}
    return {
      iglesiaId: ch.id, iglesia: ch.nombre, createdAt: ch.createdAt,
      pagoRegistrado: paidChurchIds.has(Number(ch.id)),
      plan: cfg.plan || '',
      suscripcionVence: cfg.suscripcion_vence || '',
      suscripcionActiva: cfg.suscripcion_activa === '1',
    }
  })

  const contactMail = getContactMailStatus()
  const services = servicesStatus()
  const ownerInbox  = String(process.env.OWNER_REPORTS_EMAIL || '').trim().toLowerCase()
  const supportInbox = contactMail.aliases.find(a => a.key === 'soporte')?.targetEmail || contactMail.adminFallbackEmail

  res.json({
    kpis: {
      totalUsers: Number(users?.total || 0),
      totalChurches: Number(churches?.total || 0),
      paidChurches: billing.filter(b => b.pagoRegistrado).length,
      unpaidChurches: billing.filter(b => !b.pagoRegistrado).length,
    },
    plans, billing, recentPayments: payments, suscripciones: suscripcionesRecientes, oauthAccounts: oauth, mailConfigs: mailCfg.map(r => r.clave === 'resend_key' ? { ...r, valor: '[configured]' } : r),
    services,
    contactMail,
    mailboxHint: {
      recommended: ownerInbox || contactMail.adminFallbackEmail,
      ownerInboxConfigured: !!ownerInbox, ownerInbox, supportInbox,
    },
    generatedAt: new Date().toISOString(),
  })
})

// ── GET /godmode/transferencias ───────────────────────────────────────────────
router.get('/transferencias', ...gdProtect, async (_req, res) => {
  const rows = await pgMany(
    `SELECT c."iglesiaId",
       MAX(CASE WHEN c."clave"='transferencia_plan'   THEN c."valor" END) AS plan,
       MAX(CASE WHEN c."clave"='transferencia_monto'  THEN c."valor" END) AS monto,
       MAX(CASE WHEN c."clave"='transferencia_fecha'  THEN c."valor" END) AS fecha,
       MAX(CASE WHEN c."clave"='nombre_iglesia'       THEN c."valor" END) AS iglesia
     FROM "Configuracion" c
     WHERE c."clave" IN ('transferencia_solicitada','transferencia_plan','transferencia_monto','transferencia_fecha','nombre_iglesia')
     GROUP BY c."iglesiaId"
     HAVING MAX(CASE WHEN c."clave"='transferencia_solicitada' THEN c."valor" END) = '1'
     ORDER BY MAX(CASE WHEN c."clave"='transferencia_fecha' THEN c."valor" END) DESC NULLS LAST`,
    []
  )
  return res.json({ ok: true, pendientes: rows })
})

// ── Helpers de configuración comercial (aprobar / cambiar plan comparten) ───
async function setConfig(iglesiaId, clave, valor) {
  // UPDATE primero: no depender de que exista UNIQUE(iglesiaId,clave)
  // (en DBs frescas/CI esa constraint puede no estar y ON CONFLICT explota,
  // dejando la request colgada en Express 4).
  const valorStr = String(valor ?? '')
  const upd = await pgExec(
    `UPDATE "Configuracion" SET "valor"=$3, "updatedAt"=CURRENT_TIMESTAMP
      WHERE "iglesiaId"=$1 AND "clave"=$2`,
    [Number(iglesiaId), clave, valorStr]
  )
  if (!upd.rowCount) {
    await pgExec(
      `INSERT INTO "Configuracion" ("iglesiaId","clave","valor","createdAt","updatedAt")
       VALUES ($1,$2,$3,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`,
      [Number(iglesiaId), clave, valorStr]
    )
  }
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

async function applyPlanConfig(iglesiaId, planKey, metodo) {
  const planInfo = PLANES[planKey]
  const vence = new Date(); vence.setMonth(vence.getMonth() + 1)
  await setConfig(iglesiaId, 'plan',                   planKey)
  await setConfig(iglesiaId, 'plan_label',             planInfo.label.es)
  await setConfig(iglesiaId, 'plan_personas_max',      String(planInfo.personas))
  await setConfig(iglesiaId, 'suscripcion_activa',     '1')
  await setConfig(iglesiaId, 'suscripcion_vence',      vence.toISOString().slice(0, 10))
  await setConfig(iglesiaId, 'ultimo_pago',            new Date().toISOString().slice(0, 10))
  await setConfig(iglesiaId, 'onboarding_plan',        planKey)
  await setConfig(iglesiaId, 'onboarding_billing_confirmed', '1')
  await setConfig(iglesiaId, 'plan_pendiente',         '')
  await setConfig(iglesiaId, 'transferencia_solicitada','0')
  await setConfig(iglesiaId, 'metodo_pago',            metodo)
  return vence
}

// ── POST /godmode/transferencias/aprobar ─────────────────────────────────────
router.post('/transferencias/aprobar', ...gdProtect, wrap(async (req, res) => {
  const { iglesiaId, plan } = req.body || {}
  if (!iglesiaId) return res.status(400).json({ error: 'iglesiaId requerido' })

  const planKey = normalizePlan(plan || 'PRO')
  const vence = await applyPlanConfig(iglesiaId, planKey, 'transferencia')

  await auditLog(req.user.id, 'APROBAR_TRANSFERENCIA', { iglesiaId, plan: planKey, vence: vence.toISOString().slice(0, 10) }, req.ip)
  return res.json({ ok: true, iglesiaId, plan: planKey, vence: vence.toISOString().slice(0, 10) })
}))

// ── POST /godmode/iglesias/plan — cambiar plan manual de una iglesia ─────────
router.post('/iglesias/plan', ...gdProtect, wrap(async (req, res) => {
  const { iglesiaId, plan } = req.body || {}
  if (!iglesiaId) return res.status(400).json({ error: 'iglesiaId requerido' })
  const planKey = String(plan || '').trim().toUpperCase()
  if (!PLANES[planKey]) return res.status(400).json({ error: 'Plan inválido' })

  const vence = await applyPlanConfig(iglesiaId, planKey, 'godmode')
  await auditLog(req.user.id, 'CAMBIAR_PLAN', { iglesiaId, plan: planKey }, req.ip)
  return res.json({ ok: true, iglesiaId, plan: planKey, vence: vence.toISOString().slice(0, 10) })
}))

// ── POST /godmode/iglesias/credenciales — claves IA/email por iglesia ────────
// Único lugar donde se configuran credenciales de plataforma (antes vivían en
// Configuración de cada iglesia, visibles para cualquier pastor general).
router.post('/iglesias/credenciales', ...gdProtect, wrap(async (req, res) => {
  const { iglesiaId, groq_key, resend_key } = req.body || {}
  const idNum = Number(iglesiaId)
  if (!Number.isInteger(idNum) || idNum <= 0) return res.status(400).json({ error: 'iglesiaId requerido' })
  const cambios = {}
  if (String(groq_key || '').trim()) cambios.groq_key = String(groq_key).trim()
  if (String(resend_key || '').trim()) cambios.resend_key = String(resend_key).trim()
  if (!Object.keys(cambios).length) return res.status(400).json({ error: 'Sin credenciales nuevas' })
  const ig = await pgOne(`SELECT id FROM "Iglesia" WHERE id=$1 AND "deletedAt" IS NULL LIMIT 1`, [idNum]).catch(() => null)
  if (!ig) return res.status(404).json({ error: 'Iglesia no encontrada' })
  await upsertTenantConfig(idNum, cambios)
  await auditLog(req.user.id, 'CREDENCIALES_IA_EMAIL', { iglesiaId: idNum, campos: Object.keys(cambios) }, req.ip)
  return res.json({ ok: true, iglesiaId: idNum, campos: Object.keys(cambios) })
}))

// ── POST /godmode/iglesias/extender — sumar días a la suscripción ────────────
router.post('/iglesias/extender', ...gdProtect, wrap(async (req, res) => {
  const { iglesiaId } = req.body || {}
  if (!iglesiaId) return res.status(400).json({ error: 'iglesiaId requerido' })
  const dias = Number.parseInt(req.body?.dias ?? 30, 10)
  if (!Number.isInteger(dias) || dias < 1 || dias > 365) return res.status(400).json({ error: 'dias debe ser entre 1 y 365' })

  const row = await pgOne(`SELECT "valor" FROM "Configuracion" WHERE "iglesiaId"=$1 AND clave='suscripcion_vence' LIMIT 1`, [Number(iglesiaId)]).catch(() => null)
  const actual = row?.valor ? new Date(String(row.valor).slice(0, 10)) : null
  const base = actual && !Number.isNaN(actual.getTime()) && actual > new Date() ? actual : new Date()
  base.setDate(base.getDate() + dias)
  await setConfig(iglesiaId, 'suscripcion_vence', base.toISOString().slice(0, 10))
  await setConfig(iglesiaId, 'suscripcion_activa', '1')

  await auditLog(req.user.id, 'EXTENDER_SUSCRIPCION', { iglesiaId, dias, vence: base.toISOString().slice(0, 10) }, req.ip)
  return res.json({ ok: true, iglesiaId, dias, vence: base.toISOString().slice(0, 10) })
}))

// ── POST /godmode/iglesias/suspender — suspender/reactivar una iglesia ───────
router.post('/iglesias/suspender', ...gdProtect, wrap(async (req, res) => {
  const { iglesiaId, suspender } = req.body || {}
  if (!iglesiaId) return res.status(400).json({ error: 'iglesiaId requerido' })
  if (typeof suspender !== 'boolean') return res.status(400).json({ error: 'suspender debe ser true o false' })

  await setConfig(iglesiaId, 'suscripcion_activa', suspender ? '0' : '1')
  await auditLog(req.user.id, suspender ? 'SUSPENDER_IGLESIA' : 'REACTIVAR_IGLESIA', { iglesiaId }, req.ip)
  return res.json({ ok: true, iglesiaId, suscripcionActiva: !suspender })
}))

// ── GET /godmode/soporte-tickets — bandeja cross-iglesia (solo lectura) ──────
router.get('/soporte-tickets', ...gdProtect, async (_req, res) => {
  const rows = await pgMany(
    `SELECT t.id, t.categoria, t.urgencia, t.estado, t.detalle, t.posible_duplicado, t."createdAt",
            t."iglesiaId", i."nombre" AS iglesia
       FROM soporte_tickets t
       LEFT JOIN "Iglesia" i ON i.id = t."iglesiaId"
      ORDER BY t.id DESC LIMIT 50`
  ).catch(() => [])
  return res.json({ ok: true, items: rows })
})

// ── GET /godmode/usuarios — cuentas de todas las iglesias (con filtros) ──────
router.get('/usuarios', ...gdProtect, async (req, res) => {
  const buscar = String(req.query.buscar || '').trim()
  const iglesiaId = Number.parseInt(req.query.iglesiaId, 10)
  const where = ['u."deletedAt" IS NULL']
  const params = []
  if (buscar) {
    params.push(`%${buscar}%`)
    where.push(`(u.nombre ILIKE $${params.length} OR u.email ILIKE $${params.length})`)
  }
  if (Number.isInteger(iglesiaId) && iglesiaId > 0) {
    params.push(iglesiaId)
    where.push(`u."iglesiaId"=$${params.length}`)
  }
  params.push(200)
  const rows = await pgMany(
    `SELECT u.id, u.nombre, u.email, u.rol, u.plan, u.activo, u.es_superadmin, u.oauth_provider,
            u."iglesiaId", i."nombre" AS iglesia, u."createdAt"
       FROM "User" u
       LEFT JOIN "Iglesia" i ON i.id = u."iglesiaId"
      WHERE ${where.join(' AND ')}
      ORDER BY u.id DESC LIMIT $${params.length}`,
    params
  ).catch(() => [])
  return res.json({ ok: true, items: rows })
})

// ── POST /godmode/usuarios/activo — activar/desactivar una cuenta ────────────
router.post('/usuarios/activo', ...gdProtect, async (req, res) => {
  const { userId, activo } = req.body || {}
  if (!userId || typeof activo !== 'boolean') return res.status(400).json({ error: 'userId y activo (boolean) requeridos' })
  const row = await pgOne(`SELECT id, es_superadmin FROM "User" WHERE id=$1 AND "deletedAt" IS NULL LIMIT 1`, [Number(userId)])
  if (!row) return res.status(404).json({ error: 'Usuario no encontrado' })
  if (esSuper(row)) return res.status(400).json({ error: 'No se puede desactivar una cuenta superadmin' })
  await pgExec(`UPDATE "User" SET activo=$2, "updatedAt"=CURRENT_TIMESTAMP WHERE id=$1`, [Number(userId), activo])
  await auditLog(req.user.id, activo ? 'USUARIO_ACTIVADO' : 'USUARIO_DESACTIVADO', { userId: Number(userId) }, req.ip)
  return res.json({ ok: true, userId: Number(userId), activo })
})

// ── POST /godmode/usuarios/revocar-sesiones — cerrar todas las sesiones ──────
router.post('/usuarios/revocar-sesiones', ...gdProtect, async (req, res) => {
  const { userId } = req.body || {}
  if (!userId) return res.status(400).json({ error: 'userId requerido' })
  const row = await pgOne(`SELECT id FROM "User" WHERE id=$1 AND "deletedAt" IS NULL LIMIT 1`, [Number(userId)])
  if (!row) return res.status(404).json({ error: 'Usuario no encontrado' })
  await revocarTodas(Number(userId))
  await auditLog(req.user.id, 'REVOCAR_SESIONES', { userId: Number(userId) }, req.ip)
  return res.json({ ok: true, userId: Number(userId) })
})

// ── GET /godmode/actividad — AuditLog global de todas las iglesias ───────────
router.get('/actividad', ...gdProtect, async (_req, res) => {
  const rows = await pgMany(
    `SELECT a.id, a.action, a.entity, a."entityId", a.detail, a."createdAt",
            a."iglesiaId", i."nombre" AS iglesia, u.email AS usuario
       FROM "AuditLog" a
       LEFT JOIN "Iglesia" i ON i.id = a."iglesiaId"
       LEFT JOIN "User" u ON u.id = a."userId"
      ORDER BY a.id DESC LIMIT 50`
  ).catch(() => [])
  return res.json({ ok: true, items: rows })
})

// ── GET /godmode/recap — resumen rápido al entrar al panel ───────────────────
router.get('/recap', ...gdProtect, async (_req, res) => {
  const [totU, totI, nuevosU, nuevosI, pendTransf, vencidas, ticketsGraves, ingresos, altas] = await Promise.all([
    pgOne(`SELECT COUNT(*)::int AS c FROM "User" WHERE "deletedAt" IS NULL`),
    pgOne(`SELECT COUNT(*)::int AS c FROM "Iglesia" WHERE "deletedAt" IS NULL`),
    pgOne(`SELECT COUNT(*)::int AS c FROM "User" WHERE "deletedAt" IS NULL AND "createdAt" >= NOW() - INTERVAL '7 days'`),
    pgOne(`SELECT COUNT(*)::int AS c FROM "Iglesia" WHERE "deletedAt" IS NULL AND "createdAt" >= NOW() - INTERVAL '7 days'`),
    pgMany(
      `SELECT c."iglesiaId", i."nombre" AS iglesia FROM "Configuracion" c
        LEFT JOIN "Iglesia" i ON i.id = c."iglesiaId"
       WHERE c.clave='transferencia_solicitada' AND c.valor='1' LIMIT 10`
    ).catch(() => []),
    pgMany(
      `SELECT c."iglesiaId", i."nombre" AS iglesia, c."valor" AS vence
         FROM "Configuracion" c
         LEFT JOIN "Iglesia" i ON i.id = c."iglesiaId"
        WHERE c.clave='suscripcion_vence' AND c.valor < TO_CHAR(CURRENT_DATE,'YYYY-MM-DD')
          AND EXISTS (SELECT 1 FROM "Configuracion" a WHERE a."iglesiaId"=c."iglesiaId" AND a.clave='suscripcion_activa' AND a.valor='1')
        LIMIT 5`
    ).catch(() => []),
    pgMany(
      `SELECT t.id, t.categoria, t.detalle, t."createdAt", t."iglesiaId", i."nombre" AS iglesia
         FROM soporte_tickets t LEFT JOIN "Iglesia" i ON i.id = t."iglesiaId"
        WHERE t.urgencia='ALTA' AND t.estado='abierto'
        ORDER BY t.id DESC LIMIT 5`
    ).catch(() => []),
    pgMany(
      `SELECT a."createdAt", a."iglesiaId", u.email AS usuario, i."nombre" AS iglesia
         FROM "AuditLog" a
         LEFT JOIN "User" u ON u.id = a."userId"
         LEFT JOIN "Iglesia" i ON i.id = a."iglesiaId"
        WHERE a.action='LOGIN'
        ORDER BY a.id DESC LIMIT 5`
    ).catch(() => []),
    pgMany(
      `SELECT u.nombre, u.email, u."createdAt", u."iglesiaId", i."nombre" AS iglesia
         FROM "User" u LEFT JOIN "Iglesia" i ON i.id = u."iglesiaId"
        WHERE u."deletedAt" IS NULL AND u."createdAt" >= NOW() - INTERVAL '7 days'
        ORDER BY u.id DESC LIMIT 5`
    ).catch(() => []),
  ])

  const services = servicesStatus()
  const alertas = []
  if (services.mercadoPago === 'test') alertas.push({ tipo: 'warn', texto: 'Mercado Pago está en modo TEST: todavía no hay cobros reales.' })
  if (services.mercadoPago === 'none') alertas.push({ tipo: 'error', texto: 'Mercado Pago sin configurar: los pagos online no funcionan.' })
  if (!services.resend) alertas.push({ tipo: 'error', texto: 'Resend sin configurar: no salen emails del sistema.' })
  if (!services.fcm) alertas.push({ tipo: 'warn', texto: 'FCM sin configurar: sin push en Android.' })
  if (!services.backupR2) alertas.push({ tipo: 'warn', texto: 'Backup R2 sin configurar.' })
  if (pendTransf.length) alertas.push({ tipo: 'warn', texto: `${pendTransf.length} transferencia(s) pendiente(s) de aprobación.` })
  if (vencidas.length) alertas.push({ tipo: 'error', texto: `Suscripciones vencidas: ${vencidas.map(v => v.iglesia).filter(Boolean).join(', ')}` })
  if (ticketsGraves.length) alertas.push({ tipo: 'error', texto: `${ticketsGraves.length} ticket(s) con urgencia ALTA abiertos.` })

  return res.json({
    ok: true,
    generadoEn: new Date().toISOString(),
    services,
    alertas,
    ticketsGraves,
    ingresos,
    altas,
    stats: {
      totalUsers: Number(totU?.c || 0),
      totalChurches: Number(totI?.c || 0),
      usuariosNuevos7d: Number(nuevosU?.c || 0),
      iglesiasNuevas7d: Number(nuevosI?.c || 0),
      transferenciasPendientes: pendTransf.length,
      suscripcionesVencidas: vencidas.length,
      ticketsAltas: ticketsGraves.length,
    },
  })
})

// ── POST /godmode/mail-test ───────────────────────────────────────────────────
router.post('/mail-test', ...gdProtect, async (req, res) => {
  const mode  = String(req.body?.mode  || 'outbound').toLowerCase()
  const alias = String(req.body?.alias || 'soporte').toLowerCase()
  if (!['outbound', 'inbound'].includes(mode)) {
    return res.status(400).json({ ok: false, error: 'mode debe ser outbound o inbound' })
  }
  const result = await runContactMailSmoke({ mode, alias, actorEmail: req.user.email, source: 'godmode' })
  await auditLog(req.user.id, 'MAIL_TEST', { mode, alias }, req.ip)
  return res.json({ ok: true, ...result, contactMail: getContactMailStatus() })
})

// ── GET /godmode/audit-log ────────────────────────────────────────────────────
router.get('/audit-log', ...gdProtect, async (_req, res) => {
  await ensureGodModeSchema()
  const rows = await pgMany(
    `SELECT a.id, a.usuario_id, u.email, a.accion, a.detalle, a.ip, a.creado_at,
            i."nombre" AS iglesia,
            CASE WHEN a.detalle->>'iglesiaId' ~ '^[0-9]+$'
                 THEN (a.detalle->>'iglesiaId')::int END AS "iglesiaId"
       FROM godmode_audit a
       LEFT JOIN "User" u ON u.id = a.usuario_id
       LEFT JOIN "Iglesia" i ON i.id = CASE WHEN a.detalle->>'iglesiaId' ~ '^[0-9]+$'
                 THEN (a.detalle->>'iglesiaId')::int END
      ORDER BY a.creado_at DESC
      LIMIT 200`
  ).catch(() => [])
  return res.json({ ok: true, items: rows })
})

export default router
