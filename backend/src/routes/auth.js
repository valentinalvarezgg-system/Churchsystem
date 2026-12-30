import { Router } from 'express'
import jwt from 'jsonwebtoken'
import logger from '../lib/logger.js'
import {
  AuthError, login, me, refresh, oauthBridge, logout, listSesiones,
  revocaSessione, revocaTutte, forgotPassword, resetPassword, crearCuenta,
} from '../lib/services/authService.js'
import { getCookieOptions } from '../lib/sessions.js'
import { authLimiter, loginLimiter } from '../middlewares/rateLimiters.js'

const router = Router()
const failed = new Map()

function readCookie(req, name) {
  const cookie = req.headers.cookie || ''
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))
  return match?.[1] ? decodeURIComponent(match[1]) : null
}

function extractRefreshToken(req) {
  return readCookie(req, 'church_refresh')
}

function handleError(res, err) {
  if (err instanceof AuthError) return res.status(err.status).json({ code: err.code, error: err.error })
  logger.error({ err: err?.message }, 'Error inesperado en auth')
  return res.status(500).json({ code: 'AUTH_UNEXPECTED', error: 'Error de autenticación' })
}

// ── POST /auth/login ──────────────────────────────────────────────────────────
router.post('/login', loginLimiter, async (req, res) => {
  const { email = '', password = '' } = req.body || {}
  const key = String(email || '').trim().toLowerCase()
  const entry = failed.get(key) || { n: 0, t: 0 }
  if (entry.n >= 10 && Date.now() - entry.t < 900000) {
    return res.status(429).json({ code: 'AUTH_RATE_LIMITED', error: 'Demasiados intentos. Esperá 15 minutos.' })
  }

  await new Promise(r => setTimeout(r, 50 + Math.random() * 100))

  try {
    const result = await login({
      email, password,
      device: req.headers['user-agent'] || '',
      ip: req.ip || '',
      rememberMe: req.body?.rememberMe,
    })
    failed.delete(key)
    res.cookie('church_refresh', result.refreshToken, getCookieOptions(result.persistent !== false ? 30 : 1))
    return res.json({ token: result.token, refreshToken: result.refreshToken, expiresIn: result.expiresIn, user: result.user })
  } catch (err) {
    if (err instanceof AuthError && err.code === 'AUTH_INVALID_CREDENTIALS') {
      failed.set(key, { n: (entry.n || 0) + 1, t: Date.now() })
    }
    return handleError(res, err)
  }
})

// ── GET /auth/me ──────────────────────────────────────────────────────────────
router.get('/me', async (req, res) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'No autenticado' })
  try {
    const user = await me(token)
    return res.json(user)
  } catch {
    return res.status(401).json({ error: 'Token inválido' })
  }
})

// ── POST /auth/registro — DEPRECADO, alias de /registro/crear ─────────────────
router.post('/registro', authLimiter, async (req, res) => {
  res.set('Deprecation', 'version="v2"')
  res.set('Link', '</registro/crear>; rel="successor-version"')
  // Normalizar campos viejos al schema canónico de /registro/crear
  req.body.nombreIglesia = req.body.nombreIglesia || req.body.iglesia || ''
  req.body.country = req.body.country || req.body.pais || 'AR'
  req.body.currency = req.body.currency || req.body.divisa || ''
  req.body.lang = req.body.lang || req.body.idioma || ''
  try {
    const result = await crearCuenta({
      ...req.body,
      device: req.headers['user-agent'] || '',
      ip: req.ip || '',
    })
    res.cookie('church_refresh', result.refreshToken, getCookieOptions(30))
    return res.json(result)
  } catch (err) {
    return handleError(res, err)
  }
})

// ── POST /auth/refresh ────────────────────────────────────────────────────────
router.post('/refresh', async (req, res) => {
  const refreshToken = extractRefreshToken(req)
  if (!refreshToken) return res.status(401).json({ error: 'Refresh token requerido' })
  try {
    const result = await refresh(refreshToken)
    res.cookie('church_refresh', result.nuevoRefresh, result.cookieOptions)
    return res.json({ token: result.token, refreshToken: result.refreshToken, expiresIn: result.expiresIn, user: result.user })
  } catch (err) {
    if (err instanceof AuthError) return res.status(err.status).json({ code: err.code, error: err.error })
    if (err.code === 'SESION_INVALIDA') return res.status(401).json({ error: 'Refresh token inválido o expirado' })
    logger.error({ err: err?.message }, 'Error en refresh')
    return res.status(500).json({ error: 'Error al renovar sesión' })
  }
})

// ── POST /auth/oauth-bridge ──────────────────────────────────────────────────
router.post('/oauth-bridge', async (req, res) => {
  const bridge = String(readCookie(req, 'church_oauth_bridge') || '').trim()
  if (!bridge) {
    return res.status(400).json({ code: 'AUTH_OAUTH_BRIDGE_REQUIRED', error: 'Bridge OAuth requerido' })
  }
  try {
    const result = await oauthBridge(bridge, req.headers['user-agent'] || '', req.ip || '')
    const isProd = process.env.NODE_ENV === 'production'
    res.clearCookie('church_oauth_bridge', { path: '/', httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax' })
    return res.json({ token: result.token, refreshToken: result.refreshToken, expiresIn: result.expiresIn, user: result.user })
  } catch (err) {
    if (err instanceof AuthError) return res.status(err.status).json({ code: err.code, error: err.error })
    if (err?.code === 'OAUTH_BRIDGE_INVALID' || err?.code === 'SESION_INVALIDA') {
      return res.status(401).json({ code: 'AUTH_OAUTH_BRIDGE_INVALID', error: 'La sesión OAuth expiró. Intentá nuevamente.' })
    }
    logger.error({ err: err?.message }, 'Error en oauth bridge')
    return res.status(500).json({ code: 'AUTH_OAUTH_BRIDGE_FAILED', error: 'No se pudo recuperar la sesión OAuth.' })
  }
})

// ── POST /auth/logout ─────────────────────────────────────────────────────────
router.post('/logout', async (req, res) => {
  const refreshToken = extractRefreshToken(req)
  await logout(refreshToken)
  res.clearCookie?.('church_refresh', { path: '/auth' })
  return res.json({ ok: true })
})

// ── POST /auth/logout-all ─────────────────────────────────────────────────────
router.post('/logout-all', async (req, res) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'No autenticado' })
  try {
    await revocaTutte(token)
    res.clearCookie?.('church_refresh', { path: '/auth' })
    return res.json({ ok: true })
  } catch {
    return res.status(401).json({ error: 'Token inválido' })
  }
})

// ── GET /auth/sesiones — listar sesiones activas ──────────────────────────────
router.get('/sesiones', async (req, res) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'No autenticado' })
  try {
    const refreshToken = extractRefreshToken(req)
    const sesiones = await listSesiones(token, refreshToken)
    return res.json(sesiones)
  } catch {
    return res.status(401).json({ error: 'Token inválido' })
  }
})

// ── POST /auth/sesiones/:id/revocar ──────────────────────────────────────────
router.post('/sesiones/:id/revocar', async (req, res) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'No autenticado' })
  try {
    await revocaSessione(token, req.params.id)
    return res.json({ ok: true })
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token inválido' })
    }
    return res.status(500).json({ error: 'Error interno del servidor' })
  }
})

// ── POST /auth/sesiones/revocar-todas ────────────────────────────────────────
router.post('/sesiones/revocar-todas', async (req, res) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'No autenticado' })
  try {
    await revocaTutte(token)
    res.clearCookie?.('church_refresh', { path: '/auth' })
    return res.json({ ok: true })
  } catch {
    return res.status(401).json({ error: 'Token inválido' })
  }
})

// ── POST /auth/forgot-password ────────────────────────────────────────────────
router.post('/forgot-password', async (req, res) => {
  try {
    const result = await forgotPassword(String(req.body?.email || ''))
    return res.json(result)
  } catch (err) {
    return handleError(res, err)
  }
})

// ── POST /auth/reset-password ─────────────────────────────────────────────────
router.post('/reset-password', async (req, res) => {
  try {
    const result = await resetPassword({
      email: req.body?.email,
      codigo: req.body?.codigo,
      password: req.body?.password,
    })
    return res.json(result)
  } catch (err) {
    return handleError(res, err)
  }
})

export default router
