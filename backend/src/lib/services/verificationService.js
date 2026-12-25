import { pgExec, pgOne } from '../pg.js'
import logger from '../logger.js'
import { buildSystemEmail, sendNotificationEmail, sendSystemEmail } from '../email.js'
import { EMAIL_REGEX, CODIGO_REGEX } from '../validation.js'

function genCodigo() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

async function getUserByEmail(email = '') {
  return pgOne(
    'SELECT * FROM "User" WHERE lower("email")=lower($1) AND "deletedAt" IS NULL LIMIT 1',
    [String(email || '').trim().toLowerCase()]
  )
}

async function setVerificationCode(email, codigo, expira) {
  await pgExec(
    'UPDATE "User" SET "codigoVerif"=$1, "codigoExpira"=$2, "updatedAt"=CURRENT_TIMESTAMP WHERE lower("email")=lower($3)',
    [codigo, expira, String(email || '').trim().toLowerCase()]
  )
}

class VerificationError extends Error {
  constructor(code, status, error) {
    super(error)
    this.code = code
    this.status = status
    this.error = error
  }
}

// POST /verificacion/enviar
async function sendCode({ email, nombre }) {
  if (!email) throw new VerificationError('EMAIL_REQUIRED', 400, 'Email requerido')
  if (!EMAIL_REGEX.test(String(email).trim())) throw new VerificationError('EMAIL_INVALID', 400, 'Email inválido')

  const clean = String(email).trim().toLowerCase()
  const user = await getUserByEmail(clean)
  if (user && user.emailVerificado) return { ok: true, yaVerificado: true }

  if (user) {
    logger.info({ email: clean }, 'Verificacion: usuario existente')
  }

  if (user) {
    const codigo = genCodigo()
    const expira = new Date(Date.now() + 15 * 60 * 1000).toISOString()
    await setVerificationCode(clean, codigo, expira)

    const envio = await sendSystemEmail({
      to: clean,
      subject: 'Tu codigo de verificacion - Church System',
      html: buildSystemEmail({
        title: 'Codigo de verificacion',
        intro: `Hola ${nombre || user.nombre || 'Usuario'}, usa este codigo para verificar tu cuenta.`,
        lines: [`Codigo: ${codigo}`, 'Expira en 15 minutos.'],
      }),
      text: `Codigo de verificacion: ${codigo}`,
    })
    if (envio?.error || envio?.skipped) {
      throw new VerificationError('EMAIL_SEND_FAILED', 500, 'No se pudo enviar el email')
    }
  }
  return { ok: true, mensaje: 'Codigo enviado a ' + clean }
}

// POST /verificacion/verificar
async function verifyCode({ email, codigo }) {
  if (!email || !codigo) throw new VerificationError('CAMPOS_REQUERIDOS', 400, 'Email y código requeridos')
  if (!EMAIL_REGEX.test(String(email).trim())) throw new VerificationError('EMAIL_INVALID', 400, 'Email inválido')
  if (!CODIGO_REGEX.test(String(codigo).trim())) throw new VerificationError('CODIGO_INVALIDO', 400, 'Código inválido')

  const clean = String(email).trim().toLowerCase()
  const user = await getUserByEmail(clean)
  if (!user) throw new VerificationError('USER_NOT_FOUND', 404, 'Usuario no encontrado')
  if (user.emailVerificado) return { ok: true, yaVerificado: true }
  if (!user.codigoExpira || new Date(user.codigoExpira) < new Date()) {
    throw new VerificationError('CODIGO_EXPIRADO', 400, 'El código expiró.')
  }
  if (String(user.codigoVerif || '') !== String(codigo).trim()) {
    throw new VerificationError('CODIGO_INCORRECTO', 400, 'Código incorrecto.')
  }

  await pgExec(
    'UPDATE "User" SET "emailVerificado"=true, "codigoVerif"=NULL, "codigoExpira"=NULL, "updatedAt"=CURRENT_TIMESTAMP WHERE lower("email")=lower($1)',
    [clean]
  )

  await sendNotificationEmail({
    to: clean,
    subject: 'Cuenta verificada - Church System',
    title: 'Cuenta verificada',
    intro: 'Bienvenido a Church System. Ya podes ingresar.',
    actionUrl: `${process.env.FRONTEND_URL || process.env.BASE_URL || 'https://churchsystem.com.ar'}/app/login`,
    actionLabel: 'Ingresar',
  }).catch(() => {})

  return { ok: true, mensaje: 'Cuenta verificada correctamente.' }
}

// POST /verificacion/reenviar
async function resendCode({ email }) {
  if (!email) throw new VerificationError('EMAIL_REQUIRED', 400, 'Email requerido')
  if (!EMAIL_REGEX.test(String(email).trim())) throw new VerificationError('EMAIL_INVALID', 400, 'Email inválido')

  const clean = String(email).trim().toLowerCase()
  const user = await getUserByEmail(clean)
  if (user && user.emailVerificado) return { ok: true, yaVerificado: true }

  if (user) {
    logger.info({ email: clean }, 'Verificacion: reenvio usuario existente')
  }

  if (user) {
    const codigo = genCodigo()
    const expira = new Date(Date.now() + 15 * 60 * 1000).toISOString()
    await setVerificationCode(clean, codigo, expira)

    const envio = await sendSystemEmail({
      to: clean,
      subject: 'Tu nuevo codigo - Church System',
      html: buildSystemEmail({
        title: 'Nuevo codigo',
        intro: 'Usa este codigo para completar la verificacion.',
        lines: [`Codigo: ${codigo}`, 'Expira en 15 minutos.'],
      }),
      text: `Nuevo codigo: ${codigo}`,
    })
    if (envio?.error || envio?.skipped) {
      throw new VerificationError('EMAIL_SEND_FAILED', 500, 'No se pudo enviar')
    }
  }
  return { ok: true, mensaje: 'Nuevo código enviado.' }
}

export { VerificationError, sendCode, verifyCode, resendCode, genCodigo, getUserByEmail, setVerificationCode }
