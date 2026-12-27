import { Router } from 'express'
import logger from '../lib/logger.js'
import { pgOne } from '../lib/pg.js'
import { AuthError, crearCuenta } from '../lib/services/authService.js'
import { getCookieOptions } from '../lib/sessions.js'
import { registroLimiter } from '../middlewares/rateLimiters.js'

const router = Router()

// ── POST /registro/crear ─────────────────────────────────────────────────────
router.post('/crear', registroLimiter, async (req, res) => {
  try {
    const result = await crearCuenta({
      ...req.body,
      device: req.headers['user-agent'] || '',
      ip: req.ip || '',
    })
    res.cookie('church_refresh', result.refreshToken, getCookieOptions(30))
    return res.json(result)
  } catch (err) {
    if (err instanceof AuthError) return res.status(err.status).json({ error: err.error })
    logger.error({ err: err.message, tenantId: req.body?.nombreIglesia }, 'Registro error')
    return res.status(500).json({ error: 'Error interno del servidor' })
  }
})

// ── GET /registro/verificar/:tenantId — disponibilidad del subdominio/tenant ──
router.get('/verificar/:tenantId', async (req, res) => {
  const { tenantId } = req.params
  const valid = /^[a-z0-9-]{3,30}$/.test(tenantId)
  if (!valid) return res.json({ disponible: false, tenantId })

  const exists = await pgOne('SELECT id FROM "Iglesia" WHERE lower("nombre")=lower($1) LIMIT 1', [tenantId])
  res.json({ disponible: !exists, tenantId })
})

export default router
