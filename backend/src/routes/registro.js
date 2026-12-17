import { Router } from 'express'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import logger from '../lib/logger.js'
import { pgExec, pgOne } from '../lib/pg.js'
import { getPlanPrice, getSeatsLimit, normalizeCountry, normalizeLanguage, normalizePlan, PLANES } from '../lib/billing.js'
import { effectivePlanDetail } from '../middlewares/plan.js'
import { sendNotificationEmail, sendSystemEmail, buildSystemEmail } from '../lib/email.js'
import { issueSession } from '../lib/sessions.js'
import { isDisponible } from './promo-codes.js'
import { upsertTenantConfig } from '../lib/tenant-config.js'

const router = Router()

function tenantSlug(value = '') {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30) || 'iglesia'
}

function randomToken() {
  // Same format as routes/iglesia.js: IGL-XXXX-XXXX from an unambiguous alphabet.
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const seg = () => Array.from({ length: 4 }, () => chars[crypto.randomInt(chars.length)]).join('')
  return `IGL-${seg()}-${seg()}`
}

async function ensureRoleId(codigo = 'PASTOR_GENERAL') {
  const row = await pgOne(
    `INSERT INTO "Rol" ("codigo","nombre","createdAt","updatedAt")
     VALUES ($1,$2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
     ON CONFLICT ("codigo") DO UPDATE SET "updatedAt"=CURRENT_TIMESTAMP
     RETURNING id`,
    [codigo, codigo.replace(/_/g, ' ')]
  )
  return row.id
}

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

// ── Handler exportado para que /auth/registro lo use como alias deprecado ─────
export async function crearCuentaHandler(req, res) {
  const {
    nombreIglesia, nombre, apellido = '', email, password,
    telefono = '', plan = 'CONSOLIDACION',
    country = 'AR', pais = country, currency = '', divisa = currency,
    lang = '', idioma = lang, promo = '',
    iglesiaToken = '',   // soporte para unirse a iglesia existente
    inviteToken = '',    // invitación por email a una iglesia existente (rol de la invitación)
  } = req.body || {}

  const nombreIglesiaTrim = String(nombreIglesia || '').trim()
  if (!nombreIglesiaTrim && !iglesiaToken?.trim() && !inviteToken?.trim()) {
    return res.status(400).json({ error: 'Nombre de iglesia requerido' })
  }
  if (!iglesiaToken?.trim() && !inviteToken?.trim() && (nombreIglesiaTrim.length < 2 || nombreIglesiaTrim.length > 80)) {
    return res.status(400).json({ error: 'Escribí el nombre de la iglesia (entre 2 y 80 caracteres).' })
  }
  if (!email?.trim()) return res.status(400).json({ error: 'Email requerido' })
  if (!password || password.length < 8) return res.status(400).json({ error: 'Contraseña mínimo 8 caracteres' })

  const tenantId = tenantSlug(nombreIglesiaTrim || nombre || 'iglesia')

  try {
    const exists = await pgOne('SELECT id FROM "User" WHERE lower("email")=lower($1) LIMIT 1', [email.trim().toLowerCase()])
    if (exists) return res.status(409).json({ error: 'Ya existe una cuenta con ese email' })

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
        return res.status(400).json({ error: 'Invitación inválida o expirada' })
      }
      if (String(invitacionRow.email).toLowerCase() !== email.trim().toLowerCase()) {
        return res.status(403).json({ error: 'La invitación fue enviada a otro email' })
      }
      iglesiaId = invitacionRow.iglesiaId
      iglesiaTokenOut = invitacionRow.token
      rolNuevo = invitacionRow.rol || 'LIDER'
    } else if (iglesiaToken?.trim()) {
      const found = await pgOne(
        `SELECT id, token FROM "Iglesia" WHERE replace("token",'-','')=$1 LIMIT 1`,
        [String(iglesiaToken).replace(/[\s-]/g, '').toUpperCase()]
      )
      if (!found) return res.status(400).json({ error: 'Token de iglesia inválido' })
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

      // Activar trial de 30 días al crear iglesia nueva
      const trialFin = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
      await pgExec(
        `ALTER TABLE "Iglesia" ADD COLUMN IF NOT EXISTS trial_hasta TIMESTAMPTZ`,
        []
      ).catch(() => {}) // silenciar si la columna ya existe (race condition al boot)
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

    // Asientos: al sumarse a una iglesia existente por token, vale el límite
    // del plan efectivo de esa iglesia (la iglesia nueva siempre empieza en 0).
    if (!iglesiaCreada) {
      const { plan: tierEfectivo } = await effectivePlanDetail(iglesiaId, selectedPlanKey)
      const seatsLimit = getSeatsLimit(selectedPlanKey, tierEfectivo)
      if (seatsLimit !== null) {
        const cuenta = await pgOne('SELECT COUNT(*)::int AS n FROM "User" WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL', [iglesiaId])
        if ((cuenta?.n || 0) >= seatsLimit) {
          return res.status(403).json({ error: 'Límite de usuarios de esta iglesia alcanzado', code: 'SEATS_LIMIT', seatsLimit })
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
        email.trim().toLowerCase(),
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
    const session = await issueSession(created, req, res)

    // Sin subdominios por tenant (no hay DNS wildcard): la app vive en el apex.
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
    }
    if (verify?.envio?.error && process.env.NODE_ENV !== 'production') {
      response.codigoVerificacionDev = verify.codigo
      response.aviso = 'No se pudo enviar email de verificación en entorno local'
    }
    return res.json(response)
  } catch (err) {
    logger.error({ err: err.message, tenantId }, 'Registro error')
    return res.status(500).json({ error: `Error al crear la cuenta: ${err.message}` })
  }
}

router.post('/crear', crearCuentaHandler)

router.get('/verificar/:tenantId', async (req, res) => {
  const { tenantId } = req.params
  const valid = /^[a-z0-9-]{3,30}$/.test(tenantId)
  if (!valid) return res.json({ disponible: false, tenantId })

  const exists = await pgOne('SELECT id FROM "Iglesia" WHERE lower("nombre")=lower($1) LIMIT 1', [tenantId])
  res.json({ disponible: !exists, tenantId })
})

export default router
