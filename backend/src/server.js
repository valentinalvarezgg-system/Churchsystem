import 'dotenv/config'
import express from 'express'
import os from 'os'
import path from 'path'
import fs from 'fs'
import crypto from 'node:crypto'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import bcrypt from 'bcryptjs'
import logger, { httpLogger } from './lib/logger.js'
import { pool, pgOne } from './lib/pg.js'
import { isLocalRequest } from './lib/local-network.js'
import { sendBrandedError } from './lib/error-page.js'
import { requireLaunchEnvironment } from './lib/env.js'
import { sanitizeBody, securityLogger, errorHandler, csrfProtection, enforceTenantWrite } from './middlewares/security.js'
import { apiLimiter, registroLimiter, verificacionLimiter, authLimiter, loginLimiter } from './middlewares/rateLimiters.js'
import { initSentry, captureException, setUserContext } from './lib/monitoring.js'
import authRouter from './routes/auth.js'
import personasRouter from './routes/personas.js'
import gruposRouter from './routes/grupos.js'
import usersRouter from './routes/users.js'
import historialRouter from './routes/historial.js'
import seguimientoRouter from './routes/seguimiento.js'
import cultosRouter from './routes/cultos.js'
import statsRouter from './routes/stats.js'
import importRouter from './routes/import.js'
import mensajesRouter from './routes/mensajes.js'
import alertasRouter from './routes/alertas.js'
import exportRouter from './routes/export.js'
import perfilRouter from './routes/persona_perfil.js'
import iaRouter from './routes/ia.js'
import configRouter from './routes/config.js'
import finanzasRouter from './routes/finanzas.js'
import eventosRouter from './routes/eventos.js'
import reportesRouter from './routes/reportes.js'
import discipuladoRouter from './routes/discipulado.js'
import busquedaRouter from './routes/busqueda.js'
import perfilUsuarioRouter from './routes/perfil_usuario.js'
import backupRouter from './routes/backup.js'
import permisosRouter from './routes/permisos.js'
import excelIaRouter from './routes/excel_ia.js'
import mpRouter from './routes/mercadopago.js'
import ministeriosRouter from './routes/ministerios.js'
import stripeRouter from './routes/stripe.js'
import paypalRouter from './routes/paypal.js'
import transferenciaRouter from './routes/transferencia.js'
import planRouter from './routes/plan.js'
import cultoAsignacionesRouter from './routes/culto-asignaciones.js'
import analyticsRouter from './routes/analytics.js'
import iglesiaRouter from './routes/iglesia.js'
import verificacionRouter from './routes/verificacion.js'
import accesoSensibleRouter from './routes/acceso-sensible.js'
import registroRouter from './routes/registro.js'
import notificacionesRouter from './routes/notificaciones.js'
import terminosRouter from './routes/terminos.js'
import checkinRouter from './routes/checkin.js'
import documentosRouter from './routes/documentos.js'
import chatRouter from './routes/chat.js'
import miembroRouter from './routes/miembro.js'
import oracionRouter from './routes/oracion.js'
import comunicadosRouter from './routes/comunicados.js'
import consolidacionRouter from './routes/consolidacion.js'
import bugReportRouter from './routes/bug-report.js'
import soporteRouter from './routes/soporte.js'
import promoCodesRouter from './routes/promo-codes.js'
import oauthRouter from './routes/oauth.js'
import godmodeRouter from './routes/godmode.js'
import resendInboundRouter from './routes/resend-inbound.js'
import subscriptionsRouter from './routes/subscriptions.js'
import whatsappRouter from './routes/whatsapp.js'
import invitacionesRouter from './routes/invitaciones.js'
import sesionesRouter from './routes/sesiones.js'
import inventarioRouter from './routes/inventario.js'
import setupRouter from './routes/setup.js'
import { createRequire } from 'node:module'

// Parche Express 4: propaga errores async a next() automáticamente.
// Sin esto, cualquier await que rechace en un handler sin try/catch deja la
// petición colgada para siempre (la respuesta nunca llega al cliente).
const _cjsRequire = createRequire(import.meta.url)
const _Layer = _cjsRequire('express/lib/router/layer')
const _origHandle = _Layer.prototype.handle_request
// Ojo: _origHandle NO devuelve la promise del handler (ret siempre undefined),
// así que el catch hay que engancharlo envolviendo this.handle antes de despachar.
_Layer.prototype.handle_request = function asyncCatch(req, res, next) {
  const origHandler = this.handle
  if (typeof origHandler === 'function' && origHandler.length <= 3) {
    this.handle = function wrappedHandler(...args) {
      try {
        const ret = origHandler.apply(this, args)
        if (ret && typeof ret.catch === 'function') ret.catch(args[2])
        return ret
      } catch (err) {
        args[2](err)
        return undefined
      }
    }
    try {
      return _origHandle.call(this, req, res, next)
    } finally {
      this.handle = origHandler
    }
  }
  return _origHandle.call(this, req, res, next)
}

const app = express()
// Las APIs son JSON dinámico: sin ETag no hay 304 que un fetch con If-None-Match
// pueda convertir en error (el catálogo de precios se revalida en cada carga).
app.set('etag', false)
// Sentry (solo se SENTRY_DSN definito): inizializzato prima delle route.
initSentry(app)
const PORT = process.env.PORT || 4000
const isLocalEdition = process.env.CHURCH_LOCAL_EDITION === '1'
const isMaintenance = process.env.CHURCH_MAINTENANCE === '1'
const launchEnv = requireLaunchEnvironment()
for (const warning of launchEnv.warnings) logger.warn({ warning }, 'Launch environment warning')
const LEGAL_HIDE_FINANZAS_ORACION = (() => {
  if (typeof process.env.LEGAL_HIDE_FINANZAS_ORACION === 'string') {
    return process.env.LEGAL_HIDE_FINANZAS_ORACION.toLowerCase() === 'true'
  }
  return process.env.NODE_ENV === 'production'
})()

const originEnv = [
  ...(process.env.CORS_ORIGINS || '').split(','),
  ...(process.env.ALLOWED_ORIGINS || '').split(','),
].map(v => v.trim()).filter(Boolean)

const allowedOrigins = [
  'https://churchsystem.com.ar',
  'https://www.churchsystem.com.ar',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
  'https://church-system-s7hp.onrender.com',
  ...originEnv,
]

app.set('trust proxy', 1) // Cloudflare Tunnel pasa X-Forwarded-For — necesario para rate-limit y logs de IP reales
// Host canónico SEO: www redirige al dominio raíz (solo el dominio público).
app.use((req, res, next) => {
  const host = String(req.headers.host || '').split(':')[0].toLowerCase()
  if (host === 'www.churchsystem.com.ar') return res.redirect(301, `https://churchsystem.com.ar${req.originalUrl}`)
  return next()
})
// Mantenimiento programado: 503 brandizado para navegaciones y JSON para
// APIs. /health sigue pasando para que los monitores vean el estado real.
app.use((req, res, next) => {
  if (!isMaintenance) return next()
  if (req.path === '/health') return next()
  return sendBrandedError(req, res, 503, 'Servicio en mantenimiento')
})
// CSP: 'unsafe-inline' removido de scriptSrc (M1/Q8). Si fueran necesarios
// script inline, se usaría nonce o se movería el JS a archivos externos.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      mediaSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'", 'blob:'],
      workerSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'self'"],
      reportUri: '/csp-report',
    },
  },
  crossOriginEmbedderPolicy: false,
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  permissionsPolicy: {
    camera: [],
    microphone: [],
    geolocation: [],
  },
}))
function sameOrigin(req, origin) {
  try {
    const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase()
    return !!requestHost && new URL(origin).host.toLowerCase() === requestHost
  } catch {
    return false
  }
}
// Mismo origen (p. ej. Chrome manda Origin en <script type=module>) siempre es válido.
app.use(cors((req, callback) => {
  const origin = req.headers.origin
  const options = {
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }
  if (!origin || allowedOrigins.includes(origin) || sameOrigin(req, origin)) return callback(null, options)
  logger.warn({ origin }, 'CORS origin rejected')
  const error = new Error('Origen no permitido por CORS')
  error.code = 'CORS_ORIGIN_REJECTED'
  return callback(error)
}))
// Stripe webhook needs raw body BEFORE global JSON parser for signature verification
app.use('/stripe/webhook', express.raw({ type: 'application/json' }))
app.use(express.json({
  limit: '10mb',
  verify: (req, _res, buf) => {
    req.rawBody = Buffer.from(buf)
  },
}))
app.use(express.urlencoded({ extended: false, limit: '1mb' }))
app.disable('x-powered-by')
app.use(httpLogger())
app.use(sanitizeBody)
app.use(securityLogger)

// Rate limit globale per IP (o per chiesaId quando l'utente è autenticato)
// Previene DoS su endpoint pubblici e abuse dei QR check‑in, ecc.
// La chiave combina l'IP con l'iglesiaId dell'utente autenticato (se disponibile),
// per evitare il problema “stessa IP Wi‑Fi” di una chiesa intera.
app.use(rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 300, // 300 richieste al minuto per igreja (limite alto per Wi‑Fi condiviso)
  keyGenerator: (req) => {
    const ip = req.ip || 'sin-ip'
    const userId = req.user?.iglesiaId || ''
    return crypto.createHash('sha256').update(ip + userId).digest('hex')
  },
  message: { error: 'Troppi richieste. Riprova tra un minuto.' }
}))

// CSRF: le richieste che modificano stato devono provenire dallo stesso origin.
// Enforce tenant: le scritture sono vincolate all'iglesiaId dell'utente loggato.
app.use(csrfProtection)
app.use(enforceTenantWrite)

if (isLocalEdition) {
  // El primer administrador solo puede crearse desde la computadora principal.
  // Así nadie en la LAN puede tomar el control antes de que la iglesia configure
  // su cuenta.
  app.use('/api/setup', (req, res, next) => {
    if (req.method === 'POST' && !isLocalRequest(req)) {
      return res.status(403).json({ error: 'Configurá la iglesia desde la computadora principal.' })
    }
    next()
  })

  // La edición local no permite registro público: la única cuenta inicial se
  // crea desde /setup y las demás las administra la iglesia.
  app.post(['/registro/crear', '/auth/registro'], (_req, res) => {
    return res.status(404).json({ error: 'Ruta no encontrada' })
  })
  app.get('/registro', (_req, res) => res.redirect('/app/'))

  // Modo "solo este equipo": el servidor sigue escuchando en la LAN para que
  // la propia computadora pueda entrar por su IP, pero rechaza otros equipos.
  app.use((req, res, next) => {
    if (process.env.CHURCH_USAGE_MODE !== 'solo_equipo') return next()
    if (isLocalRequest(req)) return next()
    if (String(req.headers.accept || '').includes('text/html')) {
      return res.status(403).type('html').send(
        '<!doctype html><meta charset="utf-8"><title>Church System</title>' +
        '<div style="font-family:-apple-system,system-ui,sans-serif;max-width:520px;margin:80px auto;padding:0 24px;color:#1f2937">' +
        '<h1 style="font-size:24px">Esta instalación está configurada para un solo equipo</h1>' +
        '<p style="line-height:1.6">Para entrar desde este teléfono o tablet, cambiá el modo de uso a «Este equipo + dispositivos» desde la computadora principal.</p>' +
        '</div>'
      )
    }
    return res.status(403).json({ error: 'Esta instalación está configurada para usarse solo en la computadora principal.' })
  })
}

const clavePorUsuarioOIp = (req) => {
  const auth = req.headers.authorization || ''
  return auth ? crypto.createHash('sha256').update(auth).digest('hex') : (req.ip || 'sin-ip')
}
app.use('/auth/login', loginLimiter)
app.use('/registro/crear', registroLimiter)
app.use('/auth/registro', registroLimiter)
app.use('/verificacion/enviar', verificacionLimiter)
app.use('/verificacion/reenviar', verificacionLimiter)
app.use('/auth/forgot-password', authLimiter)
app.use('/auth/reset-password', authLimiter)
app.use('/ia', rateLimit({ windowMs: 60 * 1000, max: 20, keyGenerator: clavePorUsuarioOIp, message: { error: 'Límite de IA.' } }))
app.use('/godmode', rateLimit({ windowMs: 60 * 1000, max: 30, keyGenerator: clavePorUsuarioOIp, message: { error: 'Demasiadas solicitudes en GodMode.' } }))

// Collega l'utente autenticato al contesto di Sentry. req.user è popolato
// da requireAuth dentro le route; captureException lo legge al momento
// dell'errore, quindi questo middleware imposta il contesto quando disponibile.
app.use((req, res, next) => {
  if (req.user) setUserContext(req.user)
  next()
})

function blockLegalModule(req, res, next) {
  if (!LEGAL_HIDE_FINANZAS_ORACION) return next()
  logger.warn({ path: req.path, method: req.method }, 'Legal module temporarily disabled')
  return res.status(404).json({ error: 'Ruta no encontrada' })
}

app.get('/health', async (_req, res) => {
  const checks = {}
  let overall = 'ok'
  const timestamp = new Date().toISOString()

  // Database: query di ping
  let dbLatency = null
  try {
    const start = Date.now()
    await pgOne('SELECT 1 AS status')
    dbLatency = Date.now() - start
    checks.database = { status: 'ok', latencyMs: dbLatency }
  } catch (err) {
    checks.database = { status: 'error', latencyMs: dbLatency }
    logger.error({ err: err.message }, 'Healthcheck database fallito')
    overall = 'degraded'
  }

  // Email provider: Resend configurato?
  if (process.env.RESEND_API_KEY) {
    checks.email = { status: 'ok' }
  } else {
    checks.email = { status: 'error' }
    overall = 'degraded'
  }

  // Pagamenti: almeno un provider configurato?
  const hasPayment = Boolean(
    process.env.MP_ACCESS_TOKEN ||
    process.env.STRIPE_SECRET_KEY ||
    process.env.PAYPAL_CLIENT_ID
  )
  if (hasPayment) {
    checks.payments = { status: 'ok' }
  } else {
    checks.payments = { status: 'error' }
    overall = 'degraded'
  }

  // Il server è vivo: 200 anche se degradato. Solo DB completamente giù → 503.
  // Aggiunta check integrazioni opzionali
  // WhatsApp (Meta Cloud API)
  const whatsappOk = !!(process.env.META_ACCESS_TOKEN && process.env.META_PHONE_NUMBER_ID && process.env.META_WABA_ID)
  checks.whatsapp = whatsappOk ? 'ok' : 'error'
  if (!whatsappOk) overall = 'degraded'

  // VAPID push notifications
  const vapidOk = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_EMAIL)
  checks.vapid = vapidOk ? 'ok' : 'error'
  if (!vapidOk) overall = 'degraded'

  const statusCode = overall === 'degraded' && checks.database?.status === 'error' ? 503 : 200
  return res.status(statusCode).json({ status: overall, checks, timestamp })
})

app.post('/csp-report', (req, res) => {
  const r = req.body?.['csp-report'] || req.body || {}
  logger.warn({ directiva: r['violated-directive'], bloqueado: r['blocked-uri'], documento: r['document-uri'] }, 'CSP report')
  res.status(204).end()
})

const fotosDir = path.join(process.cwd(), 'uploads', 'fotos')
try { if (!fs.existsSync(fotosDir)) fs.mkdirSync(fotosDir, { recursive: true }) } catch {}
app.use('/fotos', express.static(fotosDir))

app.use('/auth', authRouter)
app.use('/api/setup', setupRouter)
app.use('/personas', personasRouter)
app.use('/grupos', gruposRouter)
app.use('/users', usersRouter)
app.use('/historial', historialRouter)
app.use('/seguimiento', seguimientoRouter)
app.use('/cultos', cultosRouter)
app.use('/stats', statsRouter)
app.use('/import', importRouter)
app.use('/mensajes', mensajesRouter)
app.use('/alertas', alertasRouter)
app.use('/export', exportRouter)
app.use('/perfil', perfilRouter)
app.use('/ia', iaRouter)
app.use('/config', configRouter)
// NOTA: landing/finanzas.html existe en el repo pero NO se publica: el módulo
// Finanzas está oculto por LEGAL_HIDE_FINANZAS_ORACION en producción. Cuando
// se levante el bloqueo, registrar GET /finanzas ANTES de este mount.
app.use('/finanzas', blockLegalModule, finanzasRouter)
app.use('/eventos', eventosRouter)
app.use('/reportes', reportesRouter)
app.use('/discipulado', discipuladoRouter)
app.use('/busqueda', busquedaRouter)
app.use('/mi-perfil', perfilUsuarioRouter)
app.use('/backup', backupRouter)
app.use('/permisos', permisosRouter)
app.use('/excel-ia', excelIaRouter)
app.use('/notificaciones', notificacionesRouter)
app.use('/terminos', terminosRouter)
app.use('/registro', registroRouter)
app.use('/mp', mpRouter)
app.use('/ministerios', ministeriosRouter)
app.use('/stripe', stripeRouter)
app.use('/paypal', paypalRouter)
app.use('/transferencia', transferenciaRouter)
app.use('/culto-asignaciones', cultoAsignacionesRouter)
app.use('/analytics', analyticsRouter)
app.use('/checkin', checkinRouter)
app.use('/documentos', documentosRouter)
app.use('/chat', chatRouter)
app.use('/miembro', miembroRouter)
app.use('/oracion', blockLegalModule, oracionRouter)
app.use('/comunicados', comunicadosRouter)
app.use('/consolidacion', consolidacionRouter)
app.use('/bug-report', bugReportRouter)
app.use('/soporte', soporteRouter)
app.use('/promo-codes', promoCodesRouter)
app.use('/oauth', oauthRouter)
app.use('/godmode', godmodeRouter)
app.use('/webhooks', resendInboundRouter)
app.use('/whatsapp', whatsappRouter)
app.use('/api/whatsapp', whatsappRouter)
app.use('/invitaciones', invitacionesRouter)
app.use('/sesiones', sesionesRouter)
app.use('/inventario', inventarioRouter)
app.use('/verificacion', verificacionRouter)
app.use('/acceso-sensible', accesoSensibleRouter)
app.use('/plan', planRouter)
app.use('/iglesia', iglesiaRouter)
app.use('/', subscriptionsRouter)

const distDir = path.join(process.cwd(), '..', 'frontend', 'dist')
const landingDir = path.join(process.cwd(), '..', 'landing')
const landingFile = path.join(landingDir, 'index.html')
const sitemapFile = path.join(landingDir, 'sitemap.xml')
const descargarFile = path.join(landingDir, 'descargar.html')
const asistenciaFile = path.join(landingDir, 'asistencia.html')
const miembrosFile = path.join(landingDir, 'miembros.html')
const whatsappFile = path.join(landingDir, 'whatsapp.html')
const plantillaMiembrosFile = path.join(landingDir, 'plantilla-miembros.csv')

// Cache-Control helpers
function noCache(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('Expires', '0')
  res.setHeader('Surrogate-Control', 'no-store')
}
function longCache(res) {
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
}

function staticOpts() {
  return {
    etag: true,
    lastModified: true,
    setHeaders(res, filePath) {
      if (
        filePath.endsWith('.html')
        || filePath.endsWith(`${path.sep}sw.js`)
        || filePath.endsWith(`${path.sep}manifest.json`)
      ) noCache(res)
      else if (filePath.includes(`${path.sep}assets${path.sep}`)) longCache(res)
      // Fuera de assets/ los nombres son estables (favicon.svg, icon-*.png):
      // immutable por un año dejó el logo viejo en Cloudflare tras el rebrand.
      else if (/\.(png|svg|ico|webp)$/.test(filePath)) res.setHeader('Cache-Control', 'public, max-age=86400')
    },
  }
}

const setupFile = path.join(process.cwd(), 'public', 'setup.html')
const setupPageEnabled = isLocalEdition || process.env.NODE_ENV !== 'production'
const wantsHtmlDocument = req => req.method === 'GET' && String(req.headers.accept || '').includes('text/html')

async function setupPending () {
  const row = await pgOne('SELECT COUNT(*)::int AS n FROM "User" WHERE "deletedAt" IS NULL')
  return Number(row?.n || 0) === 0
}

// Página de configuración inicial (solo edición local o desarrollo).
app.get(['/setup', '/setup/'], async (_req, res, next) => {
  if (!setupPageEnabled) return next()
  try {
    if (isLocalEdition && !await setupPending()) return res.redirect('/app/')
    if (!fs.existsSync(setupFile)) return res.redirect('/app/')
    noCache(res)
    return res.sendFile(setupFile)
  } catch {
    return next()
  }
})

// En la edición local, si todavía no existe ningún usuario, la app redirige
// a la configuración inicial en lugar de mostrar un login sin credenciales.
app.get(['/app', '/app/*'], async (req, res, next) => {
  if (!isLocalEdition || !wantsHtmlDocument(req)) return next()
  try {
    if (await setupPending()) return res.redirect('/setup')
  } catch {}
  return next()
})

// La edición local no muestra la landing comercial: la raíz es la aplicación.
if (isLocalEdition) {
  app.get('/', (_req, res) => res.redirect('/app/'))
}

if (fs.existsSync(landingFile)) {
  app.get('/', (_req, res) => { noCache(res); res.sendFile(landingFile) })
  // Alta pública única: el wizard de la SPA (con verificación de email).
  // El form legacy de landing/registro.html ya no se sirve.
  app.get('/registro', (_req, res) => res.redirect(301, '/app/registro'))
  app.use('/app', express.static(distDir, staticOpts()))
  app.get('/app/*', (_req, res) => { noCache(res); res.sendFile(path.join(distDir, 'index.html')) })
  logger.info({ route: '/', mode: 'landing' }, 'Landing activa')
  logger.info({ route: '/app', mode: 'spa' }, 'App React activa')
}

// robots.txt propio (Cloudflare le agrega su bloque managed encima):
// sin esto, /robots.txt cae en el fallback SPA y se sirve el index.html.
const robotsFile = path.join(landingDir, 'robots.txt')
if (fs.existsSync(robotsFile)) {
  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    return res.sendFile(robotsFile)
  })
}

// Sitemap real para buscadores: tiene que ir antes del fallback SPA de abajo,
// si no /sitemap.xml devuelve el index.html de la app como text/html.
if (fs.existsSync(sitemapFile)) {
  app.get('/sitemap.xml', (_req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    return res.sendFile(sitemapFile)
  })
}

// Página comercial de descargas (apps Windows/Mac/iOS/Android, planes y FAQ).
if (fs.existsSync(descargarFile)) {
  app.get('/descargar', (_req, res) => { noCache(res); return res.sendFile(descargarFile) })
}
// Páginas SEO de intención: asistencia con QR, miembros y WhatsApp.
if (fs.existsSync(asistenciaFile)) {
  app.get('/asistencia', (_req, res) => { noCache(res); return res.sendFile(asistenciaFile) })
}
if (fs.existsSync(miembrosFile)) {
  app.get('/miembros', (_req, res) => { noCache(res); return res.sendFile(miembrosFile) })
}
if (fs.existsSync(whatsappFile)) {
  app.get('/whatsapp', (_req, res) => { noCache(res); return res.sendFile(whatsappFile) })
}
// /finanzas: ver nota junto al mount API (módulo legalmente oculto).
if (fs.existsSync(plantillaMiembrosFile)) {
  app.get('/plantilla-miembros.csv', (_req, res) => {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="plantilla-miembros.csv"')
    return res.sendFile(plantillaMiembrosFile)
  })
}
const landingImgDir = path.join(landingDir, 'img')
if (fs.existsSync(landingImgDir)) app.use('/img', express.static(landingImgDir, staticOpts()))
const descargasDir = path.join(process.cwd(), '..', 'descargas')
if (fs.existsSync(descargasDir)) app.use('/descargas', express.static(descargasDir, staticOpts()))

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, staticOpts()))
  app.get('*', (req, res) => {
    const isCheckinApi = /^\/checkin\/(token|info|registrar|descriptores)\//.test(req.path)
    const isApi = isCheckinApi || /^\/(api|auth|personas|grupos|cultos|stats|alertas|mensajes|config|ia|fotos|export|finanzas|historial|reportes|discipulado|consolidacion|seguimiento|oracion|comunicados|eventos|backup|users|permisos|perfil|import|busqueda|mp|stripe|paypal|transferencia|plan|oauth|verificacion|iglesia|notificaciones|promo-codes|bug-report|soporte|terminos|mi-perfil|excel-ia|culto-asignaciones|analytics|whatsapp|webhooks|sesiones|inventario|chat|miembro|subscriptions|payments)/.test(req.path)
    if (isApi) return res.status(404).json({ error: 'Ruta no encontrada' })
    noCache(res)
    return res.sendFile(path.join(distDir, 'index.html'))
  })
  logger.info({ dist: distDir }, 'Frontend estatico activo')
}

app.use((req, res) => sendBrandedError(req, res, 404))
app.use((err, req, res, _next) => {
  captureException(err, {
    method: req.method,
    url: req.originalUrl || req.path,
    userId: req.user?.id,
    igrejaId: req.user?.igrejaId,
  })
  errorHandler(err, req, res)
})

// Lee el modo de uso guardado en la configuración inicial. El launcher usa
// CHURCH_LOCAL_EDITION=1 y el setup guarda `modo_uso` en Configuracion.
async function loadLocalUsageMode() {
  if (!isLocalEdition) return
  try {
    const row = await pgOne(
      `SELECT "valor" FROM "Configuracion"
        WHERE "clave"=$1 AND "iglesiaId" IS NOT NULL
        ORDER BY "createdAt" DESC LIMIT 1`,
      ['modo_uso']
    )
    const valor = String(row?.valor || '').replace(/^"|"$/g, '')
    if (valor === 'solo_equipo' || valor === 'equipo_y_dispositivos') {
      process.env.CHURCH_USAGE_MODE = valor
    }
  } catch (err) {
    logger.warn({ err: err.message }, 'No se pudo leer el modo de uso local')
  }
}

async function seedAdmin() {
  // La edición local no crea usuarios por defecto: el primer administrador
  // se crea desde /setup con una contraseña elegida por la iglesia.
  if (process.env.CHURCH_LOCAL_EDITION === '1') {
    logger.info('Seed admin omitido: la edición local usa configuración inicial')
    return
  }
  if (process.env.NODE_ENV === 'production') {
    logger.info('Seed admin omitido en production')
    return
  }
  const exists = await pgOne('SELECT id FROM "User" WHERE "rol"=$1 AND "deletedAt" IS NULL LIMIT 1', ['PASTOR_GENERAL'])
  if (exists) return

  const iglesia = await pgOne(
    'INSERT INTO "Iglesia" ("nombre","token","createdAt","updatedAt") VALUES ($1,$2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING id',
    ['Iglesia Principal', 'MAIN-IGLESIA']
  ).catch(() => pgOne('SELECT id FROM "Iglesia" WHERE "token"=$1 LIMIT 1', ['MAIN-IGLESIA']))
  const role = await pgOne(
    `INSERT INTO "Rol" ("codigo","nombre","createdAt","updatedAt")
     VALUES ('PASTOR_GENERAL','Pastor General',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
     ON CONFLICT ("codigo") DO UPDATE SET "updatedAt"=CURRENT_TIMESTAMP
     RETURNING id`
  )
  const hash = await bcrypt.hash('admin123', 10)
  await pgOne(
    `INSERT INTO "User"
      ("email","password","nombre","apellido","activo","emailVerificado","iglesiaId","rolId","createdAt","updatedAt",
       "rol","plan","pais","divisa","idioma","iglesia")
     VALUES
      ('admin@iglesia.com',$1,'Administrador','',true,true,$2,$3,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,
       'PASTOR_GENERAL','GENERAL','AR','ARS','es','Iglesia Principal')
     RETURNING id`,
    [hash, iglesia.id, role.id]
  )
  logger.info('Usuario admin seed creado en PostgreSQL')
}

// Auto-crear tabla CultoAsignado si no existe (nueva en v2.8/block-05)
try {
  await import('./lib/pg.js').then(({ pgExec }) => pgExec(`
    CREATE TABLE IF NOT EXISTS "CultoAsignado" (
      "id"          SERIAL PRIMARY KEY,
      "userId"      INTEGER NOT NULL,
      "cultoId"     INTEGER NOT NULL,
      "iglesiaId"   INTEGER NOT NULL,
      "asignadoPor" INTEGER,
      "createdAt"   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE ("userId","cultoId","iglesiaId")
    )
  `))
} catch (err) {
  logger.warn({ err: err.message }, 'CultoAsignado table init skipped')
}

// Auto-crear tablas de Ministerios (v2.8.5)
try {
  await import('./lib/pg.js').then(({ pgExec }) => pgExec(`
    CREATE TABLE IF NOT EXISTS "Ministerio" (
      "id"          SERIAL PRIMARY KEY,
      "iglesiaId"   INTEGER NOT NULL,
      "tipo"        TEXT NOT NULL DEFAULT 'PERSONALIZADO',
      "nombre"      TEXT NOT NULL,
      "descripcion" TEXT,
      "icono"       TEXT,
      "color"       TEXT,
      "activo"      BOOLEAN NOT NULL DEFAULT true,
      "orden"       INTEGER,
      "createdAt"   TIMESTAMPTZ DEFAULT NOW(),
      "updatedAt"   TIMESTAMPTZ DEFAULT NOW(),
      "deletedAt"   TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS "MinisterioMiembro" (
      "id"           SERIAL PRIMARY KEY,
      "ministerioId" INTEGER NOT NULL,
      "userId"       INTEGER NOT NULL,
      "rol"          TEXT NOT NULL DEFAULT 'SERVIDOR',
      "notas"        TEXT,
      "activo"       BOOLEAN NOT NULL DEFAULT true,
      "createdAt"    TIMESTAMPTZ DEFAULT NOW(),
      "updatedAt"    TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE ("ministerioId","userId")
    );
    CREATE TABLE IF NOT EXISTS "MinisterioTarea" (
      "id"            SERIAL PRIMARY KEY,
      "ministerioId"  INTEGER NOT NULL,
      "iglesiaId"     INTEGER NOT NULL,
      "titulo"        TEXT NOT NULL,
      "descripcion"   TEXT,
      "estado"        TEXT NOT NULL DEFAULT 'PENDIENTE',
      "prioridad"     TEXT NOT NULL DEFAULT 'MEDIA',
      "asignadoA"     INTEGER,
      "creadoPor"     INTEGER,
      "eventoId"      INTEGER,
      "fechaVence"    DATE,
      "fechaCompletada" TIMESTAMPTZ,
      "createdAt"     TIMESTAMPTZ DEFAULT NOW(),
      "updatedAt"     TIMESTAMPTZ DEFAULT NOW(),
      "deletedAt"     TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS "MinisterioChecklist" (
      "id"           SERIAL PRIMARY KEY,
      "ministerioId" INTEGER NOT NULL,
      "nombre"       TEXT NOT NULL,
      "tipo"         TEXT NOT NULL DEFAULT 'CULTO',
      "eventoId"     INTEGER,
      "completado"   BOOLEAN NOT NULL DEFAULT false,
      "completadoAt" TIMESTAMPTZ,
      "completadoPor" INTEGER,
      "createdAt"    TIMESTAMPTZ DEFAULT NOW(),
      "updatedAt"    TIMESTAMPTZ DEFAULT NOW(),
      "deletedAt"    TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS "MinisterioChecklistItem" (
      "id"          SERIAL PRIMARY KEY,
      "checklistId" INTEGER NOT NULL,
      "texto"       TEXT NOT NULL,
      "completado"  BOOLEAN NOT NULL DEFAULT false,
      "orden"       INTEGER NOT NULL DEFAULT 0,
      "updatedAt"   TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS "MinisterioCancion" (
      "id"           SERIAL PRIMARY KEY,
      "ministerioId" INTEGER NOT NULL,
      "titulo"       TEXT NOT NULL,
      "artista"      TEXT,
      "tonalidad"    TEXT,
      "bpm"          INTEGER,
      "duracionSeg"  INTEGER,
      "letra"        TEXT,
      "notas"        TEXT,
      "archivoUrl"   TEXT,
      "createdAt"    TIMESTAMPTZ DEFAULT NOW(),
      "updatedAt"    TIMESTAMPTZ DEFAULT NOW(),
      "deletedAt"    TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS "MinisterioSetlist" (
      "id"           SERIAL PRIMARY KEY,
      "ministerioId" INTEGER NOT NULL,
      "nombre"       TEXT NOT NULL,
      "fecha"        DATE,
      "eventoId"     INTEGER,
      "notas"        TEXT,
      "createdAt"    TIMESTAMPTZ DEFAULT NOW(),
      "updatedAt"    TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS "MinisterioSetlistCancion" (
      "id"        SERIAL PRIMARY KEY,
      "setlistId" INTEGER NOT NULL,
      "cancionId" INTEGER NOT NULL,
      "orden"     INTEGER NOT NULL DEFAULT 0,
      "tonalidad" TEXT
    );
    CREATE TABLE IF NOT EXISTS "MinisterioEquipo" (
      "id"           SERIAL PRIMARY KEY,
      "ministerioId" INTEGER NOT NULL,
      "nombre"       TEXT NOT NULL,
      "tipo"         TEXT,
      "marca"        TEXT,
      "modelo"       TEXT,
      "serial"       TEXT,
      "estado"       TEXT NOT NULL DEFAULT 'OPERATIVO',
      "ubicacion"    TEXT,
      "notas"        TEXT,
      "createdAt"    TIMESTAMPTZ DEFAULT NOW(),
      "updatedAt"    TIMESTAMPTZ DEFAULT NOW(),
      "deletedAt"    TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS "MinisterioConfig" (
      "id"           SERIAL PRIMARY KEY,
      "ministerioId" INTEGER NOT NULL UNIQUE,
      "datos"        JSONB NOT NULL DEFAULT '{}',
      "updatedAt"    TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS "MinisterioSala" (
      "id"             SERIAL PRIMARY KEY,
      "ministerioId"   INTEGER NOT NULL,
      "nombre"         TEXT NOT NULL,
      "rangoEdadMin"   INTEGER,
      "rangoEdadMax"   INTEGER,
      "capacidad"      INTEGER,
      "activa"         BOOLEAN NOT NULL DEFAULT true,
      "createdAt"      TIMESTAMPTZ DEFAULT NOW()
    );
  `))
} catch (err) {
  logger.warn({ err: err.message }, 'Ministerio tables init skipped')
}

// Auto-crear tabla de solicitudes de acceso a módulos sensibles.
try {
  await import('./lib/pg.js').then(({ pgExec }) => pgExec(`
    CREATE TABLE IF NOT EXISTS "SolicitudAccesoSensible" (
      "id"                     SERIAL PRIMARY KEY,
      "iglesiaId"              INTEGER NOT NULL,
      "solicitanteId"          INTEGER NOT NULL,
      "modulo"                 TEXT NOT NULL,
      "justificacion"          TEXT,
      "aceptaResponsabilidad"  BOOLEAN DEFAULT false,
      "estado"                 TEXT NOT NULL DEFAULT 'pendiente',
      "ip"                     TEXT,
      "userAgent"              TEXT,
      "aprobadorId"            INTEGER,
      "fechaAprobacion"        TIMESTAMPTZ,
      "motivoRechazo"          TEXT,
      "createdAt"              TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      "updatedAt"              TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )
  `))
} catch (err) {
  logger.warn({ err: err.message }, 'SolicitudAccesoSensible table init skipped')
}

let server = null

async function shutdown(signal) {
  logger.info({ signal }, 'Ricevuto segnale di arresto, chiudo in modo ordinato')
  if (server) {
    await new Promise((resolve) => server.close(resolve))
    logger.info('Server HTTP fermato')
  }
  try {
    await pool.end()
    logger.info('Pool PostgreSQL chiuso')
  } catch (err) {
    logger.error({ err: err.message }, 'Errore chiudendo pool PostgreSQL')
  }
  logger.info('Shutdown completato')
  process.exit(0)
}

function startListening() {
  server = app.listen(PORT, '0.0.0.0', () => {
    const localIP = Object.values(os.networkInterfaces()).flat()
      .find(n => n.family === 'IPv4' && !n.internal)?.address || '??'
    logger.info({ port: PORT }, 'Church System iniciado')
    logger.info({ local: `http://localhost:${PORT}`, network: `http://${localIP}:${PORT}` }, 'Endpoints de arranque')

    const now = new Date()
    const target = new Date()
    target.setHours(8, 30, 0, 0)
    if (target <= now) target.setDate(target.getDate() + 1)
    const ms = target - now
    const h = Math.floor(ms / 3600000)
    const m = Math.floor((ms % 3600000) / 60000)
    logger.info({ nextAlertsIn: `${h}h ${m}m` }, 'Programacion de alertas')
    setTimeout(async () => {
      try {
        const mod = await import('./routes/notificaciones.js').catch(() => null)
        if (mod?.enviarAlertas) await mod.enviarAlertas()
      } catch (err) {
        logger.error({ err: err.message }, 'Error de alertas')
      }
    }, ms)

    // Jobs diarios de billing: trials, gracia, onboarding emails
    const msJobs = ms + 30000 // 30s después de alertas
    setTimeout(async function runJobs() {
      try {
        const jobs = await import('./lib/jobs.js').catch(() => null)
        if (jobs?.tickDiario) await jobs.tickDiario()
      } catch (err) {
        logger.error({ err: err.message }, 'Error tickDiario')
      }
      setTimeout(runJobs, 24 * 3600 * 1000)
    }, msJobs)
  })
}

// Ejecutar seeds al arrancar. Si fallan (ej: DB aún no disponible), arrancar igual.
// Un error en seed NO debe impedir que app.listen() se llame — de lo contrario
// el proceso queda vivo pero sin escuchar en el puerto, causando un 502 permanente.
loadLocalUsageMode()
  .catch(err => logger.error({ err: err.message }, 'Modo de uso local (non-fatal)'))
  .then(() => seedAdmin())
  .catch(err => logger.error({ err: err.message }, 'Seed error (non-fatal) — arrancando igual'))
  .finally(() => startListening())

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

// Red de seguridad: un error async no manejado NO debe tumbar el proceso.
// Se loguea y el servidor sigue vivo (launchd igual lo reiniciaría, pero esto evita el downtime).
process.on('unhandledRejection', (reason) => {
  logger.error({ reason: reason?.message || String(reason), stack: reason?.stack }, 'Unhandled promise rejection — proceso continúa')
})

process.on('uncaughtException', (err) => {
  logger.error({ err: err.message, stack: err.stack }, 'Uncaught exception — proceso continúa')
})

// Header di sicurezza aggiuntivi per produzione
app.use((req, res, next) => {
  res.set('Cross-Origin-Opener-Policy', 'same-origin')
  res.set('Cross-Origin-Resource-Policy', 'same-origin')
  res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=')
  next()
})
