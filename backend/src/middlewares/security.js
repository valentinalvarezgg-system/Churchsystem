import logger from '../lib/logger.js'
import { sendBrandedError, wantsHtml } from '../lib/error-page.js'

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
  if (err.code === 'WHATSAPP_QUOTA') {
    return res.status(403).json({ error: err.message, code: err.code, limit: err.limit, plan: err.plan })
  }
  // Navegaciones del navegador: pantalla brandizada según el tipo de error.
  // Las APIs (Accept no-HTML) siguen recibiendo el JSON de abajo.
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
