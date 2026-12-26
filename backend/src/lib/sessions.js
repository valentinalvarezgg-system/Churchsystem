import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import logger from './logger.js'
import { pgExec, pgOne, pgMany } from './pg.js'

const ACCESS_TTL = '15m'
const REFRESH_DAYS = 30
const OAUTH_BRIDGE_TTL_MS = 5 * 60 * 1000

const SESSIONS_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS sesiones_auth (
    id            UUID        PRIMARY KEY,
    usuario_id    INTEGER     NOT NULL,
    iglesia_id    INTEGER,
    scope         TEXT        NOT NULL DEFAULT 'ADMIN',
    token_hash    TEXT        NOT NULL UNIQUE,
    dispositivo   TEXT,
    ip            TEXT,
    creado_at     TIMESTAMPTZ DEFAULT now(),
    ultimo_uso_at TIMESTAMPTZ DEFAULT now(),
    expira_at     TIMESTAMPTZ NOT NULL,
    revocado_at   TIMESTAMPTZ
  )
`

const SESSIONS_INDEX_SQL = `
  CREATE INDEX IF NOT EXISTS idx_sesiones_usuario
  ON sesiones_auth(usuario_id) WHERE revocado_at IS NULL
`

const OAUTH_BRIDGE_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS oauth_bridge_tokens (
    id         UUID        PRIMARY KEY,
    token_hash TEXT        NOT NULL UNIQUE,
    session_id UUID        NOT NULL,
    user_id    INTEGER     NOT NULL,
    creado_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expira_at  TIMESTAMPTZ NOT NULL,
    usado_at   TIMESTAMPTZ
  )
`

const OAUTH_BRIDGE_INDEX_SQL = `
  CREATE INDEX IF NOT EXISTS idx_oauth_bridge_tokens_session
  ON oauth_bridge_tokens(session_id)
  WHERE usado_at IS NULL
`

let sessionsSchemaPromise = null
let oauthBridgeSchemaPromise = null

export function ensureSessionsSchema() {
  if (!sessionsSchemaPromise) {
    sessionsSchemaPromise = (async () => {
      await pgExec(SESSIONS_SCHEMA_SQL)
      await pgExec(SESSIONS_INDEX_SQL).catch(() => {})
    })()
    sessionsSchemaPromise.catch(() => { sessionsSchemaPromise = null })
  }
  return sessionsSchemaPromise
}

export function ensureOAuthBridgeSchema() {
  if (!oauthBridgeSchemaPromise) {
    oauthBridgeSchemaPromise = (async () => {
      await ensureSessionsSchema()
      await pgExec(OAUTH_BRIDGE_SCHEMA_SQL)
      await pgExec(OAUTH_BRIDGE_INDEX_SQL).catch(() => {})
    })()
    oauthBridgeSchemaPromise.catch(() => { oauthBridgeSchemaPromise = null })
  }
  return oauthBridgeSchemaPromise
}

// ── Crear tablas al boot y repetir bajo demanda si el primer intento falla ────
ensureSessionsSchema().catch(err => logger.error({ err: err.message }, 'sesiones_auth: fallo al crear tabla'))
ensureOAuthBridgeSchema().catch(err => logger.error({ err: err.message }, 'oauth_bridge_tokens: fallo al crear tabla'))

// ── Helpers exportados ────────────────────────────────────────────────────────

export function hash(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

export function userPayload(user) {
  return {
    id: user.id,
    email: user.email,
    rol: user.rol || 'LIDER',
    nombre: user.nombre,
    apellido: user.apellido || '',
    cultoDia: user.cultoDia || '',
    cultoTurno: Number(user.cultoTurno || 0),
    fotoUrl: user.fotoUrl || '',
    plan: user.plan || 'STARTER',
    iglesiaId: user.iglesiaId || null,
    pais: user.pais || 'AR',
    divisa: user.divisa || 'ARS',
    idioma: user.idioma || 'es',
    es_superadmin: user.es_superadmin === true || user.es_superadmin === 1 || user.es_superadmin === '1',
  }
}

export function getCookieOptions(days = REFRESH_DAYS) {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/auth',
    maxAge: days * 24 * 60 * 60 * 1000,
  }
}

const WEAK_SECRETS = new Set([
  'change-me', 'changeme', 'dev', 'development', 'secret', 'secret-key',
  'admin123', 'password', 'jwt_secret', 'my_secret_key', 'church-system',
  'churchsystem', 'default', 'test', '123456',
])

export function validateJwtSecret(secret) {
  if (!secret) throw new Error('JWT_SECRET no configurado')
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('JWT_SECRET inseguro: debe tener al menos 32 caracteres')
  }
  if (WEAK_SECRETS.has(secret.toLowerCase())) {
    throw new Error('JWT_SECRET inseguro: valor por defecto o demasiado común')
  }
  return secret
}

function signAccessToken(payload) {
  const secret = validateJwtSecret(process.env.JWT_SECRET)
  return jwt.sign(payload, secret, { expiresIn: ACCESS_TTL })
}

// ── issueSession ──────────────────────────────────────────────────────────────
// usuario: fila de User (debe tener id, iglesiaId, scope opcional)
// req: Express request (para user-agent e ip)
// res: Express response opcional (para setear cookie httpOnly)
export async function issueSession(usuario, req, res = null, opciones = {}) {
  await ensureSessionsSchema()
  // Poda perezosa: las filas vencidas hace más de 7 días no se acumulan para siempre.
  pgExec(`DELETE FROM sesiones_auth WHERE expira_at < NOW() - INTERVAL '7 days'`).catch(() => {})
  const sessionId = crypto.randomUUID()
  const refreshToken = crypto.randomBytes(48).toString('base64url')
  const tokenHash = hash(refreshToken)
  const scope = usuario.scope || 'ADMIN'
  // Sin "stay logged": refresh de 1 día. La expiración real vive en
  // sesiones_auth.expira_at (la rotación no la extiende), no solo en la cookie.
  const diasRefresh = opciones.persistent === false ? 1 : REFRESH_DAYS
  const expiraAt = new Date(Date.now() + diasRefresh * 24 * 60 * 60 * 1000)
  const dispositivo = String(req?.headers?.['user-agent'] || '').slice(0, 120)
  const ip = String(req?.ip || '')

  await pgExec(
    `INSERT INTO sesiones_auth
      (id, usuario_id, iglesia_id, scope, token_hash, dispositivo, ip, expira_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [sessionId, usuario.id, usuario.iglesiaId || null, scope, tokenHash, dispositivo, ip, expiraAt.toISOString()]
  )

  const payload = userPayload(usuario)
  const accessToken = signAccessToken(payload)

  res?.cookie?.('church_refresh', refreshToken, getCookieOptions(diasRefresh))

  return { sessionId, accessToken, refreshToken, user: payload, expiresIn: ACCESS_TTL }
}

async function rotateSessionById(sessionId, expectedHash = null) {
  await ensureSessionsSchema()
  const sesion = await pgOne(
    `SELECT * FROM sesiones_auth
     WHERE id=$1 AND revocado_at IS NULL AND expira_at > NOW()
     LIMIT 1`,
    [sessionId]
  )
  if (!sesion) {
    throw Object.assign(new Error('Sesión inválida'), { code: 'SESION_INVALIDA' })
  }

  const newRefresh = crypto.randomBytes(48).toString('base64url')
  const newHash = hash(newRefresh)
  // Con expectedHash la rotación es compare-and-swap: si otro request ya
  // rotó este token (race entre tabs o reuso de token robado), el UPDATE
  // no matchea y el perdedor recibe SESION_INVALIDA. Sin expectedHash
  // (bridge OAuth, token de un solo uso ya consumido) rota por id.
  const upd = expectedHash
    ? await pgExec(
        'UPDATE sesiones_auth SET token_hash=$1, ultimo_uso_at=NOW() WHERE id=$2 AND token_hash=$3',
        [newHash, sesion.id, expectedHash]
      )
    : await pgExec(
        'UPDATE sesiones_auth SET token_hash=$1, ultimo_uso_at=NOW() WHERE id=$2',
        [newHash, sesion.id]
      )
  if (!upd.rowCount) {
    throw Object.assign(new Error('Sesión inválida'), { code: 'SESION_INVALIDA' })
  }
  return { sesion, refreshToken: newRefresh }
}

// ── refreshSession ────────────────────────────────────────────────────────────
// Devuelve { sesion, refreshToken } donde sesion tiene usuario_id e iglesia_id.
export async function refreshSession(refreshToken) {
  await ensureSessionsSchema()
  // Buscar por hash y rotar con CAS (un solo ganador por token).
  const tokenHash = hash(refreshToken)
  const sesion = await pgOne(
    `SELECT * FROM sesiones_auth
     WHERE token_hash=$1 AND revocado_at IS NULL AND expira_at > NOW()
     LIMIT 1`,
    [tokenHash]
  )

  if (!sesion) {
    logger.warn({ tokenHashPrefix: tokenHash.slice(0, 16) }, 'Refresh hash no encontrado — posible reuso de token')
    throw Object.assign(new Error('Sesión inválida'), { code: 'SESION_INVALIDA' })
  }

  // Puerta única del owner: una sesión común (pre-promoción o emitida por otra
  // vía) no sobrevive por refresh si el usuario hoy es superadmin.
  const usrSup = await pgOne(`SELECT es_superadmin FROM "User" WHERE id=$1 LIMIT 1`, [sesion.usuario_id]).catch(() => null)
  if (usrSup && (usrSup.es_superadmin === true || usrSup.es_superadmin === 1 || usrSup.es_superadmin === '1') && sesion.scope !== 'GODMODE') {
    await pgExec(`UPDATE sesiones_auth SET revocado_at=NOW() WHERE id=$1`, [sesion.id]).catch(() => {})
    throw Object.assign(new Error('Sesión inválida'), { code: 'SESION_INVALIDA' })
  }

  // Rotación: nuevo token, actualizar hash
  return rotateSessionById(sesion.id, tokenHash)
}

// ── Revocación ────────────────────────────────────────────────────────────────

export async function revocarSesion(id, usuarioId) {
  await pgExec(
    'UPDATE sesiones_auth SET revocado_at=NOW() WHERE id=$1 AND usuario_id=$2',
    [id, Number(usuarioId)]
  )
}

export async function revocarTodas(usuarioId) {
  await pgExec(
    'UPDATE sesiones_auth SET revocado_at=NOW() WHERE usuario_id=$1 AND revocado_at IS NULL',
    [Number(usuarioId)]
  )
}

export async function revocarPorToken(refreshToken) {
  if (!refreshToken) return
  const tokenHash = hash(refreshToken)
  await pgExec(
    'UPDATE sesiones_auth SET revocado_at=NOW() WHERE token_hash=$1',
    [tokenHash]
  )
}

// ── Listar sesiones activas ───────────────────────────────────────────────────
export async function listarSesiones(usuarioId, sesionActualHash = null) {
  await ensureSessionsSchema()
  const rows = await pgMany(
    `SELECT id, dispositivo, ip, scope, creado_at, ultimo_uso_at, expira_at,
            CASE WHEN token_hash=$2 THEN true ELSE false END AS es_actual
     FROM sesiones_auth
     WHERE usuario_id=$1 AND revocado_at IS NULL AND expira_at > NOW()
     ORDER BY ultimo_uso_at DESC
     LIMIT 20`,
    [Number(usuarioId), sesionActualHash || '']
  )
  return rows
}

export async function issueOAuthBridge(sessionId, userId, ttlMs = OAUTH_BRIDGE_TTL_MS) {
  await ensureOAuthBridgeSchema()
  pgExec(`DELETE FROM oauth_bridge_tokens WHERE expira_at < NOW() - INTERVAL '7 days'`).catch(() => {})
  const bridgeToken = crypto.randomBytes(32).toString('base64url')
  const bridgeId = crypto.randomUUID()
  const expiraAt = new Date(Date.now() + ttlMs).toISOString()
  await pgExec(
    `INSERT INTO oauth_bridge_tokens
      (id, token_hash, session_id, user_id, expira_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [bridgeId, hash(bridgeToken), sessionId, Number(userId), expiraAt]
  )
  return bridgeToken
}

export async function setOAuthBridgeCookie(res, sessionId, userId) {
  const bridgeToken = await issueOAuthBridge(sessionId, userId)
  const isProd = process.env.NODE_ENV === 'production'
  res.cookie('church_oauth_bridge', bridgeToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: OAUTH_BRIDGE_TTL_MS,
    path: '/',
  })
}

export async function consumeOAuthBridge(bridgeToken, req, res = null) {
  await ensureOAuthBridgeSchema()
  const tokenHash = hash(bridgeToken)
  const bridge = await pgOne(
    `SELECT * FROM oauth_bridge_tokens
     WHERE token_hash=$1 AND usado_at IS NULL AND expira_at > NOW()
     LIMIT 1`,
    [tokenHash]
  )
  if (!bridge) {
    throw Object.assign(new Error('Bridge OAuth inválido o expirado'), { code: 'OAUTH_BRIDGE_INVALID' })
  }

  // Verificar usuario ANTES de consumir el bridge para no quemarlo si el usuario no existe
  const user = await pgOne(
    `SELECT * FROM "User" WHERE "id"=$1 AND "activo"=true AND "deletedAt" IS NULL LIMIT 1`,
    [bridge.user_id]
  )
  if (!user) {
    throw Object.assign(new Error('Usuario no encontrado'), { code: 'SESION_INVALIDA' })
  }

  // Puerta única del owner: el bridge OAuth tampoco entrega sesiones a superadmins.
  if (user.es_superadmin === true || user.es_superadmin === 1 || user.es_superadmin === '1') {
    throw Object.assign(new Error('Bridge OAuth inválido'), { code: 'OAUTH_BRIDGE_INVALID' })
  }

  // Consumir bridge atómicamente — si rowCount=0 otro request ganó la carrera (TOCTOU)
  const { rowCount } = await pgExec(
    'UPDATE oauth_bridge_tokens SET usado_at=NOW() WHERE id=$1 AND usado_at IS NULL',
    [bridge.id]
  )
  if (!rowCount) {
    throw Object.assign(new Error('Bridge OAuth ya usado'), { code: 'OAUTH_BRIDGE_INVALID' })
  }

  const { sesion, refreshToken } = await rotateSessionById(bridge.session_id)
  const payload = userPayload(user)
  const accessToken = signAccessToken(payload)
  res?.cookie?.('church_refresh', refreshToken, getCookieOptions())

  await pgExec(
    'UPDATE sesiones_auth SET ultimo_uso_at=NOW() WHERE id=$1',
    [sesion.id]
  ).catch(() => {})

  return { accessToken, refreshToken, user: payload, expiresIn: ACCESS_TTL }
}
