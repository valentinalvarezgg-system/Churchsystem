const INSECURE_VALUES = new Set([
  'change-me',
  'changeme',
  'secret',
  'jwt-secret',
  'dev-secret',
  'admin123',
  'password',
  '123456',
])

function isProduction() {
  return process.env.NODE_ENV === 'production'
}

function valueLooksUnsafe(value = '') {
  const normalized = String(value || '').trim().toLowerCase()
  return !normalized || INSECURE_VALUES.has(normalized) || normalized.length < 32
}

function databaseLooksUnsafe(value = '') {
  if (!value) return true
  try {
    const url = new URL(value)
    return url.protocol !== 'postgresql:' && url.protocol !== 'postgres:'
  } catch {
    return true
  }
}

export function assertLaunchEnvironment() {
  const errors = []
  const warnings = []

  if (valueLooksUnsafe(process.env.JWT_SECRET)) {
    if (isProduction()) {
      errors.push('JWT_SECRET no configurado o inseguro (< 32 chars) en production. Configura un secreto fuerte antes de arrancar.')
    } else {
      // Warning en development: permette al server di arrancare anche con secret debole durante lo sviluppo.
      // In production, il secret debole blocca l'avvio.
      warnings.push('JWT_SECRET no configurado o inseguro (< 32 chars). Actualizar antes di andare in produzione.')
    }
  }

  if (databaseLooksUnsafe(process.env.DATABASE_URL)) {
    errors.push('DATABASE_URL deve essere una URL PostgreSQL valida (postgresql:// o postgres://).')
  } else {
    try {
      const dbUrl = new URL(process.env.DATABASE_URL)
      if (!dbUrl.searchParams.get('sslmode')) {
        warnings.push('DATABASE_URL senza ?sslmode=require. pg.js usa SSL per CA del sistema comunque.')
      }
    } catch { /* url inválida, già catturato sopra */ }
  }

  if (isProduction()) {
    if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') {
      errors.push('NODE_TLS_REJECT_UNAUTHORIZED=0 è proibito in production.')
    }
    if (process.env.ALLOW_LEGACY_SQLJS === 'true') {
      errors.push('ALLOW_LEGACY_SQLJS non può stare attivo in production.')
    }
    if (!process.env.FRONTEND_URL && !process.env.PUBLIC_URL) {
      errors.push('FRONTEND_URL o PUBLIC_URL devono stare configurati in production.')
    }
    if (!process.env.RESEND_API_KEY) {
      warnings.push('RESEND_API_KEY non configurato: gli email reali non usciranno.')
    }
    if (!process.env.MP_ACCESS_TOKEN) {
      warnings.push('MP_ACCESS_TOKEN non configurato: i pagamenti reali non funzioneranno.')
    }
    if (!(process.env.META_SYSTEM_TOKEN || process.env.META_ACCESS_TOKEN) || !process.env.META_PHONE_NUMBER_ID) {
      warnings.push('META_SYSTEM_TOKEN / META_PHONE_NUMBER_ID non configurati: WhatsApp Cloud API non manderà messaggi.')
    }
  }

  return { ok: errors.length === 0, errors, warnings }
}

export function requireLaunchEnvironment() {
  const result = assertLaunchEnvironment()
  if (!result.ok) {
    throw new Error(`Configurazione insegura per l'avvio: ${result.errors.join(' ')}`)
  }
  return result
}
