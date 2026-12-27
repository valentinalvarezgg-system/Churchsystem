import rateLimit from 'express-rate-limit'

// Rate limiter generale per API: 100 req/15min per IP.
// Non applicato globalmente: una chiesa intera condivide una sola IP (Wi-Fi)
// e il dashboard polea ogni 10s per tab.
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  keyGenerator: (req) => req.ip || 'sin-ip',
  message: { error: 'Demasiadas solicitudes. Intentá de nuevo más tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
})

// registroLimiter: 5 account per ora per IP + email (chiave combinata).
export const registroLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const ip = req.ip || 'sin-ip'
    return `${ip}:${email}`
  },
  message: { error: 'Demasiados registros desde este IP y email. Intentá de nuevo más tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
})

// verificacionLimiter: 3 invii per ora per indirizzo email.
export const verificacionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => String(req.body?.email || '').trim().toLowerCase() || (req.ip || 'sin-ip'),
  message: { error: 'Demasiados códigos de verificación para este email. Intentá de nuevo más tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
})

// authLimiter: 5 tentativi per ora per email (forgot/reset password).
export const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => String(req.body?.email || '').trim().toLowerCase() || (req.ip || 'sin-ip'),
  message: { error: 'Demasiados intentos de recuperación de contraseña. Intentá de nuevo más tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
})

// loginLimiter: 10 tentativi per 15 min per IP.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.ip || 'sin-ip',
  message: { error: 'Demasiados intentos de inicio de sesión. Intentá de nuevo más tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
})
