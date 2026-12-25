import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import logger from '../logger.js'
import { pgExec, pgOne } from '../pg.js'
import { registrar } from '../utils/auditoria.js'
import {
  getPlanPrice, getSeatsLimit, normalizeCountry, normalizeLanguage, normalizePlan, PLANES,
} from '../billing.js'
import { effectivePlanDetail } from '../middlewares/plan.js'
import { sendNotificationEmail, sendSystemEmail, buildSystemEmail } from '../email.js'
import {
  issueSession, refreshSession, revocarSesion, revocarTodas, revocarPorToken,
  listarSesiones, getCookieOptions, userPayload, hash, consumeOAuthBridge,
} from '../sessions.js'
import { upsertTenantConfig } from '../tenant-config.js'
import { isDisponible } from '../../routes/promo-codes.js'
import { EMAIL_REGEX, cleanEmail } from '../validation.js'

const SECRET = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET no configurado')
  return process.env.JWT_SECRET
}

const toBool = v => v === true || v === 1 || v === '1'

function randomIglesiaToken() {
  return `IGL-${crypto.randomBytes(5).toString('hex').toUpperCase()}`
}

function randomToken() {
  return `IGL-${crypto.randomBytes(5).toString('hex').toUpperCase()}`
}

/** Errore di dominio con codice e status HTTP, mappato dalle route. */
class AuthError extends Error {
  constructor(code, status, error) {
    super(error)
    this.code = code
    this.status = status
    this.error = error
  }
}

// ── Tenant / rol helpers (usados por la creación de cuenta) ──────────────────

async function ensureRoleId(codigo = 'LIDER') {
  const normalized = String(codigo || 'LIDER').toUpperCase()
  let role = await pgOne('SELECT id FROM "Rol" WHERE "codigo"=$1 LIMIT 1', [normalized])
  if (role) return role.id
  const created = await pgOne(
    'INSERT INTO "Rol" ("codigo","nombre","createdAt","updatedAt") VALUES ($1,$2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING id',
    [normalized, normalized.replace(/_/g, ' ')]
  )
  return created.id
}

async function ensureIglesiaByName(nombre = 'Mi Iglesia') {
  const trimmed = String(nombre || 'Mi Iglesia').trim() || 'Mi Iglesia'
  const existing = await pgOne('SELECT id FROM "Iglesia" WHERE lower("nombre")=lower($1) LIMIT 1', [trimmed])
  if (existing) return existing.id
  const created = await pgOne(
    'INSERT INTO "Iglesia" ("nombre","token","createdAt","updatedAt") VALUES ($1,$2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING id',
    [trimmed, randomIglesiaToken()]
  )
  return created.id
}

async function findIglesiaByToken(token = '') {
  if (!token) return null
  return pgOne('SELECT id, nombre, token FROM "Iglesia" WHERE "token"=$1 LIMIT 1', [String(token).trim().toUpperCase()])
}

async function promoDisponible(code = '') {
  if (!code) return null
  const promo = await pgOne('SELECT * FROM "promo_codes" WHERE "code"=$1 LIMIT 1', [String(code).trim().toUpperCase()])
  if (!promo) return null
  if (Number(promo.activo ?? 1) !== 1) return null
  if (promo.expiresAt && new Date(promo.expiresAt) < new Date()) return null
  const maxUsos = Number(promo.max_usos ?? 1)
  const usos = Number(promo.usos || 0)
  if (maxUsos > 0 && usos >= maxUsos) return null
  if (Number(promo.usado || 0) === 1 && maxUsos <= 1) return null
  return promo
}

async function marcarPromoUsada(promo) {
  if (!promo?.id) return
  const usos = Number(promo.usos || 0) + 1
  const maxUsos = Number(promo.max_usos ?? 1)
  await pgExec(
    'UPDATE "promo_codes" SET "usos"=$1,"usado"=$2 WHERE "id"=$3',
    [usos, maxUsos > 0 && usos >= maxUsos ? 1 : 0, promo.id]
  )
}

// ── Código de verificación (contexto EMAIL_VERIFY) ───────────────────────────

async function issueVerificationCode(userId, email, nombre = '') {
  const codigo = Math.floor(100000 + Math.random() * 900000).toString()
  const expira = new Date(Date.now() + 15 * 60 * 1000).toISOString()
  await pgExec(
    'UPDATE "User" SET "codigoVerif"=$1, "codigoExpira"=$2, "codigoContexto"=$3, "updatedAt"=CURRENT_TIMESTAMP WHERE "id"=$4',
    [codigo, expira, 'EMAIL_VERIFY', userId]
  )
  const envio = await sendSystemEmail({
    to: email,
    subject: 'Verificá tu cuenta - Church System',
    html: buildSystemEmail({
      title: 'Código de verificación',
      intro: `Hola ${nombre || 'Pastor'}, este es tu código de verificación:`,
      lines: [`Código: ${codigo}`, 'Expira en 15 minutos.'],
    }),
    text: `Tu código de verificación es ${codigo}. Expira en 15 minutos.`,
  })
  return { envio, codigo }
}

// ── Login ────────────────────────────────────────────────────────────────────

async function login({ email, password, device, ip, rememberMe }) {
  const cleanEmailValue = cleanEmail(email)
  const cleanPassword = String(password || '')
  if (!cleanEmailValue || !cleanPassword) {
    throw new AuthError('AUTH_MISSING_CREDENTIALS', 400, 'Email y contraseña requeridos')
  }
  if (!EMAIL_REGEX.test(cleanEmailValue)) {
    throw new AuthError('AUTH_INVALID_EMAIL', 400, 'Email inválido')
  }

  const user = await pgOne(
    'SELECT * FROM "User" WHERE lower("email")=lower($1) AND "activo"=true AND "deletedAt" IS NULL LIMIT 1',
    [cleanEmailValue]
  )
  if (!user) {
    throw new AuthError('AUTH_INVALID_CREDENTIALS', 401, 'Credenciales inválidas')
  }

  const passwordHash = String(user.password || '').trim()
  if (!passwordHash) {
    const providerLabel = user.oauth_provider === 'google'
      ? 'Google'
      : user.oauth_provider === 'apple'
        ? 'Apple'
        : null
    throw new AuthError(
      providerLabel ? `AUTH_OAUTH_${providerLabel === 'Google' ? 'GOOGLE' : 'APPLE'}` : 'AUTH_PASSWORD_NOT_SET',
      401,
      providerLabel
        ? `Tu cuenta fue creada con ${providerLabel}. Ingresá con ese botón o restablecé tu contraseña.`
        : 'Tu cuenta todavía no tiene contraseña configurada. Restablecela para ingresar.'
    )
  }

  if (!(await bcrypt.compare(cleanPassword, passwordHash))) {
    throw new AuthError('AUTH_INVALID_CREDENTIALS', 401, 'Credenciales inválidas')
  }

  if (toBool(user.es_superadmin)) {
    throw new AuthError('AUTH_INVALID_CREDENTIALS', 401, 'Credenciales inválidas')
  }

  const session = await issueSession(user, { headers: { 'user-agent': device || '' }, ip: ip || '' }, null, {
    persistent: rememberMe !== false,
  })
  registrar({
    userId: user.id, email: user.email, rol: user.rol, accion: 'LOGIN', entidad: 'USER', entidadId: user.id,
    iglesiaId: user.iglesiaId,
  })
  return {
    token: session.accessToken,
    refreshToken: session.refreshToken,
    expiresIn: session.expiresIn,
    user: session.user,
  }
}

// ── Me ───────────────────────────────────────────────────────────────────────

async function me(accessToken) {
  const payload = jwt.verify(accessToken, SECRET())
  const user = await pgOne(
    'SELECT * FROM "User" WHERE "id"=$1 AND "activo"=true AND "deletedAt" IS NULL LIMIT 1',
    [payload.id]
  )
  if (!user) throw new AuthError('USER_NOT_FOUND', 401, 'Usuario no encontrado')
  return userPayload(user)
}

// ── Refresh ──────────────────────────────────────────────────────────────────

async function refresh(refreshToken) {
  const { sesion, refreshToken: nuevoRefresh } = await refreshSession(refreshToken)
  const user = await pgOne(
    'SELECT * FROM "User" WHERE "id"=$1 AND "activo"=true AND "deletedAt" IS NULL LIMIT 1',
    [sesion.usuario_id]
  )
  if (!user) throw new AuthError('USER_NOT_FOUND', 401, 'Usuario no encontrado')

  const payload = userPayload(user)
  const accessToken = jwt.sign(payload, SECRET(), { expiresIn: '15m' })
  const diasRestantes = Math.max(0.01, (new Date(sesion.expira_at) - Date.now()) / 86400000)

  return {
    token: accessToken,
    refreshToken: nuevoRefresh,
    expiresIn: '15m',
    user: payload,
    cookieOptions: getCookieOptions(diasRestantes),
    nuevoRefresh,
  }
}

// ── OAuth bridge ─────────────────────────────────────────────────────────────

async function oauthBridge(bridge, device, ip) {
  const session = await consumeOAuthBridge(bridge, { headers: { 'user-agent': device || '' }, ip: ip || '' }, null)
  return {
    token: session.accessToken,
    refreshToken: session.refreshToken,
    expiresIn: session.expiresIn,
    user: session.user,
  }
}

// ── Logout ───────────────────────────────────────────────────────────────────

async function logout(refreshToken) {
  await revocarPorToken(refreshToken).catch(() => {})
  return { ok: true }
}

// ── List / revoke sesiones ───────────────────────────────────────────────────

async function listSesiones(accessToken, refreshToken) {
  const payload = jwt.verify(accessToken, SECRET())
  const sesionActualHash = refreshToken ? hash(refreshToken) : null
  return listarSesiones(payload.id, sesionActualHash)
}

async function revocaSessione(accessToken, sessionId) {
  const payload = jwt.verify(accessToken, SECRET())
  await revocarSesion(sessionId, payload.id)
  return { ok: true }
}

async function revocaTutte(accessToken) {
  const payload = jwt.verify(accessToken, SECRET())
  await revocarTodas(payload.id)
  return { ok: true }
}

// ── Forgot / reset password ──────────────────────────────────────────────────

async function forgotPassword(email) {
  const clean = cleanEmail(email)
  if (!clean) throw new AuthError('EMAIL_REQUIRED', 400, 'Email requerido')
  if (!EMAIL_REGEX.test(clean)) throw new AuthError('EMAIL_INVALID', 400, 'Email inválido')

  const user = await pgOne(
    'SELECT * FROM "User" WHERE lower("email")=lower($1) AND "deletedAt" IS NULL LIMIT 1',
    [clean]
  )

  const respuestaNeutra = { ok: true, mensaje: 'Si el email está registrado, vas a recibir un código.' }
  if (!user) return respuestaNeutra

  const codigo = Math.floor(100000 + Math.random() * 900000).toString()
  const expira = new Date(Date.now() + 15 * 60 * 1000).toISOString()
  await pgExec(
    'UPDATE "User" SET "codigoVerif"=$1, "codigoExpira"=$2, "codigoContexto"=$3, "updatedAt"=CURRENT_TIMESTAMP WHERE "id"=$4',
    [codigo, expira, 'PASSWORD_RESET', user.id]
  )

  const envio = await sendSystemEmail({
    to: clean,
    subject: 'Recuperá tu contraseña - Church System',
    html: buildSystemEmail({
      title: 'Recuperación de contraseña',
      intro: `Hola ${user.nombre || ''}, recibimos un pedido para restablecer tu contraseña. Usá este código:`,
      lines: [`Código: ${codigo}`, 'Expira en 15 minutos.', 'Si no fuiste vos, ignorá este email.'],
    }),
    text: `Tu código para recuperar la contraseña: ${codigo} (expira en 15 minutos)`,
  })
  if (envio?.error) {
    logger.error({ err: envio.message }, 'Error enviando email de recupero')
    if (process.env.NODE_ENV !== 'production') return { ...respuestaNeutra, codigoDev: codigo }
    throw new AuthError('EMAIL_SEND_FAILED', 500, 'No se pudo enviar el email')
  }
  return respuestaNeutra
}

async function resetPassword({ email, codigo, password }) {
  const clean = cleanEmail(email)
  const cleanCodigo = String(codigo || '').trim()
  const cleanPassword = String(password || '')

  if (!clean || !cleanCodigo || !cleanPassword) {
    throw new AuthError('MISSING_FIELDS', 400, 'Email, código y nueva contraseña son requeridos')
  }
  if (cleanPassword.length < 8) {
    throw new AuthError('PASSWORD_TOO_SHORT', 400, 'La contraseña debe tener al menos 8 caracteres')
  }

  const user = await pgOne(
    'SELECT * FROM "User" WHERE lower("email")=lower($1) AND "deletedAt" IS NULL LIMIT 1',
    [clean]
  )
  if (!user) throw new AuthError('CODIGO_INVALIDO', 400, 'Código inválido o expirado')
  if (user.codigoContexto !== 'PASSWORD_RESET') {
    throw new AuthError('CODIGO_INVALIDO', 400, 'Código inválido o expirado')
  }
  if (!user.codigoExpira || new Date(user.codigoExpira) < new Date()) {
    throw new AuthError('CODIGO_EXPIRADO', 400, 'El código expiró. Pedí uno nuevo.')
  }
  if (String(user.codigoVerif || '') !== cleanCodigo) {
    throw new AuthError('CODIGO_INCORRECTO', 400, 'Código incorrecto')
  }

  const hashPwd = await bcrypt.hash(cleanPassword, 10)
  await pgExec(
    'UPDATE "User" SET "password"=$1, "codigoVerif"=NULL, "codigoExpira"=NULL, "codigoContexto"=NULL, "updatedAt"=CURRENT_TIMESTAMP WHERE "id"=$2',
    [hashPwd, user.id]
  )

  sendNotificationEmail({
    to: clean,
    subject: 'Tu contraseña fue cambiada - Church System',
    title: 'Contraseña actualizada',
    intro: 'Tu contraseña se cambió correctamente. Si no fuiste vos, contactá a soporte de inmediato.',
    lines: ['Fecha: ' + new Date().toLocaleString('es-AR')],
  }).catch(() => {})

  return { ok: true, mensaje: 'Contraseña actualizada. Ya podés iniciar sesión.' }
}

// ── Creación de cuenta (registro) ────────────────────────────────────────────

function tenantSlug(value = '') {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30) || 'iglesia'
}

async function crearCuenta(params) {
  const {
    nombreIglesia, nombre, apellido = '', email, password,
    telefono = '', plan = 'CONSOLIDACION',
    country = 'AR', pais = country, currency = '', divisa = currency,
    lang = '', idioma = lang, promo = '',
    iglesiaToken = '', inviteToken = '',
    device, ip,
  } = params

  const nombreIglesiaTrim = String(nombreIglesia || '').trim()
  if (!nombreIglesiaTrim && !iglesiaToken?.trim() && !inviteToken?.trim()) {
    throw new AuthError('IGLESIA_REQUIRED', 400, 'Nombre de iglesia requerido')
  }
  if (!iglesiaToken?.trim() && !inviteToken?.trim() && (nombreIglesiaTrim.length < 2 || nombreIglesiaTrim.length > 80)) {
    throw new AuthError('IGLESIA_LONGITUD', 400, 'Escribí el nombre de la iglesia (entre 2 y 80 caracteres).')
  }
  if (!email?.trim()) throw new AuthError('EMAIL_REQUIRED', 400, 'Email requerido')
  if (!EMAIL_REGEX.test(String(email).trim())) throw new AuthError('EMAIL_INVALID', 400, 'Email inválido')
  if (!password || password.length < 8) throw new AuthError('PASSWORD_TOO_SHORT', 400, 'Contraseña mínimo 8 caracteres')

  const tenantId = tenantSlug(nombreIglesiaTrim || nombre || 'iglesia')
  const emailLower = String(email).trim().toLowerCase()

  const exists = await pgOne('SELECT id FROM "User" WHERE lower("email")=lower($1) LIMIT 1', [emailLower])
  if (exists) {
    return {
      ok: true,
      mensaje: 'Registro completado. Si la cuenta existe, recibirás un correo de verificación.',
      emailEnumerationProtection: true,
    }
  }

  const countryInfo = normalizeCountry(pais)
  const selectedIdioma = normalizeLanguage(idioma, countryInfo)
  const selectedPlanKey = normalizePlan(plan)
  const selectedDivisa = String(divisa || countryInfo.currency || 'USD').toUpperCase()
  const price = getPlanPrice(selectedPlanKey, selectedDivisa)
  const planInfo = PLANES[selectedPlanKey]
  const promoRow = promo
    ? await pgOne('SELECT * FROM "promo_codes" WHERE "code"=$1 LIMIT 1', [String(promo).trim().toUpperCase()]).catch(() => null)
    : null
  const promoCode = promoRow && isDisponible(promoRow) ? promoRow : null

  // ── Resolver iglesia ──────────────────────────────────────────────────────
  let iglesiaId
  let iglesiaTokenOut
  let iglesiaCreada = false
  let rolNuevo = 'PASTOR_GENERAL'
  let invitacionRow = null

  if (inviteToken?.trim()) {
    invitacionRow = await pgOne('SELECT * FROM "Invitacion" WHERE "token"=$1 LIMIT 1', [String(inviteToken).trim()]).catch(() => null)
    if (!invitacionRow || invitacionRow.estado !== 'pendiente' || new Date(invitacionRow.expiresAt) < new Date()) {
      throw new AuthError('INVITACION_INVALIDA', 400, 'Invitación inválida o expirada')
    }
    if (String(invitacionRow.email).toLowerCase() !== emailLower) {
      throw new AuthError('INVITACION_EMAIL', 403, 'La invitación fue enviada a otro email')
    }
    iglesiaId = invitacionRow.iglesiaId
    iglesiaTokenOut = invitacionRow.token
    rolNuevo = invitacionRow.rol || 'LIDER'
  } else if (iglesiaToken?.trim()) {
    const found = await pgOne('SELECT id, token FROM "Iglesia" WHERE "token"=$1 LIMIT 1', [String(iglesiaToken).trim().toUpperCase()])
    if (!found) throw new AuthError('TOKEN_IGLESIA_INVALIDO', 400, 'Token de iglesia inválido')
    iglesiaId = found.id
    iglesiaTokenOut = found.token
    rolNuevo = 'LIDER'
  } else {
    const iglesia = await pgOne(
      'INSERT INTO "Iglesia" ("nombre","token","createdAt","updatedAt") VALUES ($1,$2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING id, token',
      [nombreIglesiaTrim, randomToken()]
    )
    iglesiaId = iglesia.id
    iglesiaTokenOut = iglesia.token
    iglesiaCreada = true

    const trialFin = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
    await pgExec(`ALTER TABLE "Iglesia" ADD COLUMN IF NOT EXISTS trial_hasta TIMESTAMPTZ`, []).catch(() => {})
    await pgExec(
      `UPDATE "Iglesia" SET trial_hasta = NOW() + INTERVAL '30 days', "updatedAt"=CURRENT_TIMESTAMP WHERE id=$1`,
      [iglesiaId]
    )
    await upsertTenantConfig(iglesiaId, {
      nombre_iglesia: nombreIglesiaTrim,
      trial_inicio: new Date().toISOString().slice(0, 10),
      trial_fin: trialFin,
      onboarding_plan: selectedPlanKey,
      onboarding_billing_confirmed: '0',
      setup_completado: '0',
    })
  }

  // Asientos: al sumarse a una iglesia existente por token, vale el límite del plan efectivo.
  if (!iglesiaCreada) {
    const { plan: tierEfectivo } = await effectivePlanDetail(iglesiaId, selectedPlanKey)
    const seatsLimit = getSeatsLimit(selectedPlanKey, tierEfectivo)
    if (seatsLimit !== null) {
      const cuenta = await pgOne('SELECT COUNT(*)::int AS n FROM "User" WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL', [iglesiaId])
      if ((cuenta?.n || 0) >= seatsLimit) {
        throw new AuthError('SEATS_LIMIT', 403, 'Límite de usuarios de esta iglesia alcanzado', { seatsLimit })
      }
    }
  }

  // Promo con días extra: extiende el trial recién creado de la iglesia nueva.
  if (promoCode && iglesiaCreada && Number(promoCode.dias_extra || 0) > 0) {
    await pgExec(
      `UPDATE "Iglesia" SET trial_hasta = COALESCE(trial_hasta, NOW()) + INTERVAL '1 day' * $2 WHERE id=$1`,
      [iglesiaId, Number(promoCode.dias_extra)]
    ).catch(() => {})
  }

  const roleId = await ensureRoleId(rolNuevo)
  const hashPwd = await bcrypt.hash(password, 10)
  const created = await pgOne(
    `INSERT INTO "User"
      ("email","password","nombre","apellido","activo","emailVerificado","iglesiaId","rolId","createdAt","updatedAt",
       "rol","plan","pais","divisa","idioma","telefono","iglesia","promoCode","promoDescuento","promoMeses","promoUsadoAt")
     VALUES
      ($1,$2,$3,$4,true,false,$5,$6,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,
       $17,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
     RETURNING "id","email","nombre","apellido","rol","iglesiaId","plan","pais","divisa","idioma"`,
    [
      emailLower,
      hashPwd,
      nombre?.trim() || 'Pastor',
      String(apellido || '').trim(),
      iglesiaId,
      roleId,
      selectedPlanKey,
      countryInfo.code,
      price.currency,
      selectedIdioma,
      String(telefono || '').trim(),
      (iglesiaCreada ? nombreIglesiaTrim : '') || '',
      promoCode?.code || '',
      Number(promoCode?.descuento_porcentaje || 0),
      Number(promoCode?.duracion_meses || 0),
      promoCode ? new Date().toISOString() : null,
      rolNuevo,
    ]
  )

  if (invitacionRow) {
    await pgExec(
      `UPDATE "Invitacion" SET "estado"='aceptada', "acceptedAt"=NOW(), "updatedAt"=NOW() WHERE id=$1`,
      [invitacionRow.id]
    ).catch(() => {})
  }

  if (promoCode?.id) {
    const usos = Number(promoCode.usos || 0) + 1
    const maxUsos = Number(promoCode.max_usos ?? 1)
    await pgExec('UPDATE "promo_codes" SET "usos"=$1, "usado"=$2 WHERE "id"=$3', [usos, maxUsos > 0 && usos >= maxUsos ? 1 : 0, promoCode.id])
  }

  // Emitir sesión con refresh token revocable
  const session = await issueSession(created, { headers: { 'user-agent': device || '' }, ip: ip || '' }, null)

  const appUrl = `${String(process.env.PUBLIC_URL || 'https://churchsystem.com.ar').replace(/\/$/, '')}/app`
  logger.info({ tenantId, iglesiaCreada, plan: selectedPlanKey }, 'Nueva cuenta registrada')

  await sendNotificationEmail({
    to: created.email,
    subject: 'Registro exitoso - Church System',
    title: iglesiaCreada ? 'Tu iglesia fue creada' : 'Cuenta creada en Church System',
    intro: `Hola ${created.nombre}, ${iglesiaCreada ? (nombreIglesia?.trim() + ' ya tiene su espacio en Church System.') : 'tu cuenta fue creada correctamente.'}`,
    lines: [
      `Plan: ${planInfo?.label?.[selectedIdioma] || planInfo?.label?.es || selectedPlanKey}`,
      `Pais y divisa: ${countryInfo.code} / ${price.currency}`,
      promoCode ? `Invitacion aplicada: ${promoCode.code} (${promoCode.descuento_porcentaje}% OFF por ${promoCode.duracion_meses} meses)` : '',
      iglesiaToken ? 'Te uniste mediante token de iglesia.' : '',
    ],
    actionUrl: appUrl,
    actionLabel: 'Abrir panel',
  }).catch(() => {})

  const verify = await issueVerificationCode(created.id, created.email, created.nombre)
    .catch(err => ({ envio: { error: true, message: err?.message || 'verify_send_failed' } }))

  const response = {
    ok: true,
    tenantId,
    token: session.accessToken,
    refreshToken: session.refreshToken,
    expiresIn: session.expiresIn,
    user: session.user,
    appUrl,
    trial: {
      inicio: new Date().toISOString().slice(0, 10),
      fin: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      dias: 30,
    },
    billing: { country: countryInfo.code, currency: price.currency, price: price.amount, promo: promoCode?.code || null },
    iglesiaToken: iglesiaTokenOut,
    verificationEmailSent: !verify?.envio?.error && !verify?.envio?.skipped,
  }
  return response
}

export {
  AuthError,
  EMAIL_REGEX,
  login,
  me,
  refresh,
  oauthBridge,
  logout,
  listSesiones,
  revocaSessione,
  revocaTutte,
  forgotPassword,
  resetPassword,
  crearCuenta,
  issueVerificationCode,
  ensureRoleId,
  ensureIglesiaByName,
  findIglesiaByToken,
  promoDisponible,
  marcarPromoUsada,
}
