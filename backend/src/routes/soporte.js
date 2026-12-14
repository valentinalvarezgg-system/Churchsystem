import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { pgExec, pgMany, pgOne } from '../lib/pg.js'
import logger from '../lib/logger.js'
import { requireAuth, requireRol } from '../middlewares/auth.js'
import { getContactMailRecipients } from '../lib/contact-mail.js'
import { sendSystemEmail } from '../lib/email.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

const CATEGORIAS = ['BUG', 'FACTURACION', 'CUENTA', 'SUGERENCIA', 'OTRO']
const URGENCIAS = ['BAJA', 'NORMAL', 'ALTA']

let schemaPromise = null
function ensureSoporteSchema() {
  if (!schemaPromise) {
    schemaPromise = pgExec(`
      CREATE TABLE IF NOT EXISTS soporte_tickets (
        id SERIAL PRIMARY KEY,
        "iglesiaId" INTEGER NOT NULL,
        "userId" INTEGER,
        categoria TEXT NOT NULL,
        detalle TEXT NOT NULL,
        urgencia TEXT NOT NULL DEFAULT 'NORMAL',
        estado TEXT NOT NULL DEFAULT 'abierto',
        contexto JSONB,
        posible_duplicado BOOLEAN DEFAULT false,
        "createdAt" TIMESTAMPTZ DEFAULT NOW()
      )
    `).catch(e => { schemaPromise = null; throw e })
  }
  return schemaPromise
}

function palabras(texto) {
  const limpio = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return new Set(limpio.split(/[^a-z0-9]+/).filter(w => w.length > 3))
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0
  let inter = 0
  for (const w of a) if (b.has(w)) inter++
  return inter / (a.size + b.size - inter)
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const limitePorUsuario = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => String(req.user?.id || req.ip || 'anon'),
  message: { error: 'Demasiados reportes seguidos. Esperá un rato y volvé a intentar.' },
})

// POST /soporte — el bot guiado del front ya recolectó categoría/detalle;
// acá se valida, se adjunta contexto confiable del servidor, se filtra
// duplicado probable y se avisa por email SOLO si es un caso nuevo.
router.post('/', requireAuth, limitePorUsuario, wrap(async (req, res) => {
  // Honeypot anti-bot: campo trampa invisible; si viene lleno, responder ok sin guardar.
  if (req.body?.web) return res.json({ ok: true })

  const categoria = String(req.body?.categoria || '').trim().toUpperCase()
  if (!CATEGORIAS.includes(categoria)) return res.status(400).json({ error: 'Categoría inválida' })

  const detalle = String(req.body?.detalle || '').trim()
  if (detalle.length < 20) return res.status(400).json({ error: 'Contanos un poco más el detalle (mínimo 20 caracteres)' })

  const urgenciaRaw = String(req.body?.urgencia || 'NORMAL').trim().toUpperCase()
  const urgencia = URGENCIAS.includes(urgenciaRaw) ? urgenciaRaw : 'NORMAL'

  const iglesiaId = Number(req.user.iglesiaId)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const ctx = req.body?.contexto && typeof req.body.contexto === 'object' ? req.body.contexto : {}
  const contexto = {
    url: String(ctx.url || '').slice(0, 300),
    ruta: String(ctx.ruta || '').slice(0, 200),
    userAgent: String(ctx.userAgent || '').slice(0, 300),
    idioma: String(ctx.idioma || '').slice(0, 10),
    tema: String(ctx.tema || '').slice(0, 20),
    rol: req.user.rol || null,
    plan: req.user.plan || null,
  }

  await ensureSoporteSchema()

  // Dedupe: mismo iglesia+categoría en 7 días con texto muy similar.
  const recientes = await pgMany(
    `SELECT id, detalle FROM soporte_tickets
      WHERE "iglesiaId"=$1 AND categoria=$2 AND "createdAt" >= NOW() - INTERVAL '7 days'
      ORDER BY id DESC LIMIT 20`,
    [iglesiaId, categoria]
  ).catch(() => [])
  const palabrasNuevas = palabras(detalle)
  let duplicadoDe = null
  for (const t of recientes) {
    if (jaccard(palabrasNuevas, palabras(t.detalle)) >= 0.6) { duplicadoDe = t.id; break }
  }

  const created = await pgOne(
    `INSERT INTO soporte_tickets ("iglesiaId","userId",categoria,detalle,urgencia,contexto,posible_duplicado)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [iglesiaId, req.user.id, categoria, detalle, urgencia, JSON.stringify(contexto), !!duplicadoDe]
  )

  if (duplicadoDe) {
    logger.info({ ticketId: created.id, duplicadoDe }, 'Soporte: posible duplicado, sin email')
    return res.status(201).json({ ok: true, id: created.id, duplicadoPosible: true, duplicadoDe })
  }

  const nombreRow = await pgOne(
    `SELECT "valor" FROM "Configuracion" WHERE "iglesiaId"=$1 AND "clave"='nombre_iglesia' LIMIT 1`,
    [iglesiaId]
  ).catch(() => null)
  const iglesiaNombre = String(nombreRow?.valor || '').replace(/^"|"$/g, '') || 'tu iglesia'

  const result = await sendSystemEmail({
    to: getContactMailRecipients(['soporte', 'contacto']),
    subject: `[Soporte][${categoria}][${urgencia}] #${created.id} — ${iglesiaNombre}`,
    html: `
      <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 640px; margin: 0 auto;">
        <h2 style="color: #4338CA;">Nuevo reporte de soporte #${created.id}</h2>
        <div style="background: #F3F4F6; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 8px 0;"><strong>Categoría:</strong> ${escapeHtml(categoria)} · <strong>Urgencia:</strong> ${escapeHtml(urgencia)}</p>
          <p style="margin: 8px 0;"><strong>Usuario:</strong> ${escapeHtml(req.user.nombre || '')} (${escapeHtml(req.user.email || '')}) · ${escapeHtml(req.user.rol || '')}</p>
          <p style="margin: 8px 0;"><strong>Iglesia:</strong> ${escapeHtml(iglesiaNombre)} · <strong>Plan:</strong> ${escapeHtml(req.user.plan || '-')}</p>
          <p style="margin: 8px 0;"><strong>URL:</strong> ${escapeHtml(contexto.url || '-')}</p>
          <p style="margin: 8px 0;"><strong>Navegador:</strong> ${escapeHtml(contexto.userAgent || '-')}</p>
        </div>
        <h3 style="color: #374151;">Detalle:</h3>
        <p style="white-space: pre-wrap; background: #FEF2F2; padding: 16px; border-radius: 8px; border-left: 4px solid #DC2626;">${escapeHtml(detalle)}</p>
        <p style="color: #6B7280; font-size: 14px; margin-top: 24px;">Church System · Ticket #${created.id} guardado en soporte_tickets · Responder por email a ${escapeHtml(req.user.email || '')}</p>
      </div>
    `,
  }).catch(() => ({ skipped: true }))

  return res.status(201).json({ ok: true, id: created.id, emailSkipped: !!result?.skipped })
}))

// GET /soporte — últimos tickets de la iglesia (solo Pastor General).
router.get('/', requireAuth, requireRol('PASTOR_GENERAL'), wrap(async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })
  await ensureSoporteSchema()
  const rows = await pgMany(
    `SELECT t.id, t.categoria, t.urgencia, t.estado, t.detalle, t.posible_duplicado, t."createdAt",
            u."nombre" AS "autorNombre", u.email AS "autorEmail"
       FROM soporte_tickets t
       LEFT JOIN "User" u ON u.id = t."userId"
      WHERE t."iglesiaId"=$1
      ORDER BY t.id DESC
      LIMIT 50`,
    [iglesiaId]
  ).catch(() => [])
  return res.json({ data: rows })
}))

export default router
