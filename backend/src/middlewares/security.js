import jwt from 'jsonwebtoken'
import logger from '../lib/logger.js'
import { pgOne } from '../lib/pg.js'
import { sendBrandedError, wantsHtml } from '../lib/error-page.js'
import { validateJwtSecret } from '../lib/sessions.js'
import { ACCESO_SENSIBLE_DIAS, esAprobadorSensible } from '../lib/accesoSensible.js'

function sanitizeVal(v) {
  if (typeof v !== 'string') return v
  return v
    .replace(/\0/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
}

function sanitizeDeep(obj) {
  if (typeof obj === 'string') return sanitizeVal(obj)
  if (Array.isArray(obj)) return obj.map(sanitizeDeep)
  if (obj && typeof obj === 'object') {
    const c = {}
    for (const [k, v] of Object.entries(obj)) c[k] = sanitizeDeep(v)
    return c
  }
  return obj
}

export function sanitizeBody(req, _res, next) {
  if (req.body) req.body = sanitizeDeep(req.body)
  if (req.query) {
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === 'string') req.query[k] = sanitizeVal(v)
    }
  }
  next()
}

export function securityLogger(req, res, next) {
  res.on('finish', () => {
    if ([401, 403, 429].includes(res.statusCode)) {
      logger.warn(
        {
          statusCode: res.statusCode,
          method: req.method,
          path: req.originalUrl || req.path,
          ip: req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?',
        },
        'Security event'
      )
    }
  })
  next()
}

// Host del server (per validare Origin/Referer in CSRF).
function serverOrigin(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || ''
  const proto = req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'http')
  return `${proto}://${host}`
}

// Extrai il token Bearer dall'header Authorization.
function extractBearerToken(req) {
  const header = req.headers.authorization || ''
  return header.startsWith('Bearer ') ? header.slice(7) : null
}

// ── CSRF protection ─────────────────────────────────────────────────────────
// Le richieste che modificano stato (POST/PUT/DELETE/PATCH) che portano un
// segnale di autenticazione (header Authorization o cookie church_refresh)
// devono provenire dallo stesso origin del server. Il refresh token viaggia
// in cookie httpOnly: senza questo controllo un sito maligno potrebbe
// forzare il browser a chiamare endpoint che usano quel cookie.
export function csrfProtection(req, res, next) {
  const method = (req.method || 'GET').toUpperCase()
  const isStateChange = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)
  const cookieHeader = req.headers.cookie || ''
  const hasRefreshCookie = cookieHeader.includes('church_refresh=')
  const hasAuthSignal = !!(req.headers.authorization || hasRefreshCookie)

  if (!isStateChange || !hasAuthSignal) return next()

  const origin = req.headers.origin || req.headers.referer || ''
  const expected = serverOrigin(req)

  if (origin && !origin.startsWith(expected + '/') && origin !== expected) {
    logger.warn({ origin, expected, path: req.originalUrl || req.path }, 'CSRF origin rifiutato')
    return res.status(403).json({ error: 'Origen no permitido (CSRF)' })
  }

  next()
}

// ── Enforce tenant sulle scritture ──────────────────────────────────────────
// Ogni richiesta di scrittura (POST/PUT/DELETE/PATCH) autenticata deve
// riferirsi al tenant (iglesiaId) dell'utente loggato, impedendo che un
// utente della chiesa A scriva dati della chiesa B. GODMODE è esente.
export function enforceTenantWrite(req, res, next) {
  const method = (req.method || 'GET').toUpperCase()
  const isStateChange = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)
  if (!isStateChange) return next()

  const token = extractBearerToken(req)
  if (!token) return next() // nessuna auth: lascia che requireAuth risponda 401

  let payload
  try {
    payload = jwt.verify(token, validateJwtSecret(process.env.JWT_SECRET))
  } catch {
    return next() // token invalido: lascia che requireAuth risponda 401
  }

  if (payload.rol === 'GODMODE') return next()

  const iglesiaId = Number(payload.iglesiaId || 0)
  if (!iglesiaId) {
    logger.warn({ userId: payload.id, rol: payload.rol, path: req.originalUrl || req.path }, 'Scrittura senza iglesiaId')
    return res.status(403).json({ error: 'Usuario sin tenant asignado' })
  }

  const tenantKeys = ['iglesiaId', 'iglesia_id', 'churchId', 'tenantId', 'tenant_id']
  const check = (v) => {
    const n = Number(v)
    if (n && n !== iglesiaId) {
      logger.warn({ userId: payload.id, iglesiaId, bodyValue: n, path: req.originalUrl || req.path }, 'Tenant mismatch en escritura')
      return true
    }
    return false
  }

  for (const k of tenantKeys) {
    if (req.body && k in req.body && check(req.body[k])) {
      return res.status(403).json({ error: 'No pertenece a este tenant' })
    }
    if (req.params && k in req.params && check(req.params[k])) {
      return res.status(403).json({ error: 'No pertenece a este tenant' })
    }
  }

  next()
}

// ── Acceso a módulos sensibles ──────────────────────────────────────────────
// Los roles no aprobadores necesitan una solicitud aprobada para el módulo.
function moduloSensible(path) {
  if (path === '/finanzas' || path.startsWith('/finanzas/')) return 'finanzas'
  if (path === '/reportes' || path.startsWith('/reportes/')) return 'reportes'
  if (
    path === '/export/personas' || path.startsWith('/export/personas/') ||
    path === '/export/excel/personas' || path === '/export/pdf/membresia'
  ) return 'export-personas'
  return null
}

export function verificarAccesoSensible(req, res, next) {
  // req.path es relativo al router montado: usar baseUrl para la ruta completa.
  const fullPath = `${req.baseUrl || ''}${req.path || ''}`
  const modulo = moduloSensible(fullPath)
  if (!modulo) return next()
  const u = req.user
  if (!u) return res.status(401).json({ error: 'Token requerido' })
  if (esAprobadorSensible(u)) return next()
  pgOne(
    `SELECT 1 FROM "SolicitudAccesoSensible"
     WHERE "iglesiaId"=$1 AND "solicitanteId"=$2 AND "modulo"=$3 AND "estado"='aprobado'
       AND "fechaAprobacion" >= NOW() - ($4::int * INTERVAL '1 day')
     LIMIT 1`,
    [u.iglesiaId, u.id, modulo, ACCESO_SENSIBLE_DIAS]
  ).then(row => {
    if (row) return next()
    return res.status(403).json({
      error: `Acceso a ${modulo} requiere aprobación del pastor o secretario`,
      codigo: 'ACCESO_SENSIBLE_REQUERIDO',
      modulo,
    })
  }).catch(err => {
    logger.error({ err: err.message, path: fullPath }, 'Error verificando acceso sensible')
    return res.status(500).json({ error: 'Error interno' })
  })
}

// ── Filtro whitelist per upload di file ─────────────────────────────────────
const ALLOWED_EXT = new Set([
  '.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg',
  '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.rtf', '.zip',
])
const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv', 'text/plain', 'application/rtf', 'application/zip',
])

function hasDoubleExtension(name) {
  const parts = String(name).split('.')
  return parts.length > 2 && parts.slice(1).some(p => ALLOWED_EXT.has('.' + p.toLowerCase()) && parts[0].toLowerCase() !== parts[0])
}

export function uploadFileFilter(req, file, cb) {
  const ext = ('.' + (file.originalname.split('.').pop() || '')).toLowerCase()
  const mime = (file.mimetype || '').toLowerCase()
  if (!ALLOWED_EXT.has(ext) || !ALLOWED_MIME.has(mime)) {
    logger.warn({ filename: file.originalname, ext, mime, path: req.originalUrl || req.path }, 'Upload rechazado por tipo de archivo')
    return cb(new Error('Tipo de archivo no permitido'), false)
  }
  if (hasDoubleExtension(file.originalname)) {
    logger.warn({ filename: file.originalname, path: req.originalUrl || req.path }, 'Upload rechazado por doble extensión')
    return cb(new Error('Nombre de archivo no válido'), false)
  }
  cb(null, true)
}

export function errorHandler(err, req, res, _next) {
  logger.error(
    {
      method: req.method,
      path: req.originalUrl || req.path,
      err: err.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    },
    'Unhandled error'
  )
  if (err.code === 'CORS_ORIGIN_REJECTED') {
    return res.status(403).json({ error: 'Origen no permitido por CORS' })
  }
  if (err.code === 'WHATSAPP_QUOTA' || err.code === 'EMAIL_QUOTA') {
    return res.status(403).json({ error: err.message, code: err.code, limit: err.limit, plan: err.plan })
  }
  if (wantsHtml(req)) {
    const status = err.message?.includes('UNIQUE constraint') || err.message?.includes('duplicate key')
      ? 409
      : err.message?.includes('NOT NULL') || err.message?.includes('null value')
        ? 400
        : Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500
    return sendBrandedError(req, res, status)
  }
  if (err.message?.includes('UNIQUE constraint') || err.message?.includes('duplicate key')) {
    return res.status(409).json({ error: 'Ya existe un registro con esos datos' })
  }
  if (err.message?.includes('NOT NULL') || err.message?.includes('null value')) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' })
  }
  res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Error interno' : err.message || 'Error' })
}