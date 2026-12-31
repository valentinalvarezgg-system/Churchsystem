import { Router } from 'express'
import { pgExec, pgOne, pgMany } from '../lib/pg.js'
import { requireAuth } from '../middlewares/auth.js'
import { sendSystemEmail, buildSystemEmail } from '../lib/email.js'
import { ACCESO_SENSIBLE_DIAS, esAprobadorSensible } from '../lib/accesoSensible.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

const MODULI_SENSIBILI = ['finanzas', 'reportes', 'export-personas']

// POST /acceso-sensible/solicitar — pide acceso a un módulo sensible
router.post('/solicitar', requireAuth, wrap(async (req, res) => {
  const { modulo, justificacion, aceptaResponsabilidad } = req.body || {}
  const user = req.user
  if (!MODULI_SENSIBILI.includes(modulo)) {
    return res.status(400).json({ error: 'Modulo no valido' })
  }
  if (esAprobadorSensible(user)) {
    return res.status(400).json({ error: 'Los aprobadores no necesitan solicitar acceso' })
  }
  if (aceptaResponsabilidad !== true) {
    return res.status(400).json({ error: 'Debe aceptar la responsabilidad de acceso a datos sensibles' })
  }
  const existente = await pgOne(
    `SELECT id FROM "SolicitudAccesoSensible"
     WHERE "iglesiaId"=$1 AND "solicitanteId"=$2 AND "modulo"=$3
       AND ("estado"='pendiente' OR ("estado"='aprobado' AND "fechaAprobacion" >= NOW() - ($4::int * INTERVAL '1 day')))
     LIMIT 1`,
    [user.iglesiaId, user.id, modulo, ACCESO_SENSIBLE_DIAS]
  )
  if (existente) {
    return res.status(400).json({ error: 'Ya tienes una solicitud pendiente o aprobada para este modulo' })
  }
  await pgExec(
    `INSERT INTO "SolicitudAccesoSensible"("iglesiaId","solicitanteId","modulo","justificacion","aceptaResponsabilidad","estado","ip","userAgent")
     VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [user.iglesiaId, user.id, modulo, justificacion || null, true, 'pendiente',
     req.headers['x-forwarded-for'] || req.socket?.remoteAddress || null,
     req.headers['user-agent'] || null]
  )
  // Notifica a los aprobadores por email (best effort, no bloquea la respuesta)
  try {
    const aprobadores = await pgMany(
      `SELECT "email","nombre" FROM "User" WHERE "iglesiaId"=$1 AND "deletedAt" IS NULL AND "rol" IN ('PASTOR_GENERAL','SECRETARIO','CONSOLIDACION')`,
      [user.iglesiaId]
    )
    for (const a of aprobadores) {
      await sendSystemEmail({
        to: a.email,
        subject: 'Nueva solicitud de acceso a datos sensibles - Church System',
        html: buildSystemEmail({
          title: 'Nueva solicitud de acceso',
          intro: `Hola ${a.nombre || 'Usuario'}, ${user.nombre || user.email} ha solicitado acceso al modulo "${modulo}" de tu iglesia.`,
          lines: [
            `Modulo: ${modulo}`,
            `Solicitante: ${user.nombre || user.email} (${user.email})`,
            `Justificacion: ${justificacion || 'No proporcionada'}`,
          ],
          actionUrl: `${process.env.FRONTEND_URL || process.env.BASE_URL || 'https://churchsystem.com.ar'}/app/acceso-sensible`,
          actionLabel: 'Revisar solicitudes',
        }),
        text: `Nueva solicitud de acceso al modulo ${modulo} de ${user.email}`,
      }).catch(() => {})
    }
  } catch {}
  return res.json({ ok: true, mensaje: 'Solicitud enviada' })
}))

// GET /acceso-sensible/mis-solicitudes — solicitudes propias
router.get('/mis-solicitudes', requireAuth, wrap(async (req, res) => {
  const rows = await pgMany(
    'SELECT * FROM "SolicitudAccesoSensible" WHERE "solicitanteId"=$1 ORDER BY "createdAt" DESC',
    [req.user.id]
  )
  return res.json({ ok: true, solicitudes: rows })
}))

// GET /acceso-sensible/pendientes — pendientes del tenant (aprobadores)
router.get('/pendientes', requireAuth, wrap(async (req, res) => {
  if (!esAprobadorSensible(req.user)) {
    return res.status(403).json({ error: 'Solo aprobadores pueden ver solicitudes pendientes' })
  }
  const rows = await pgMany(
    `SELECT s.*, u."nombre" as "solicitanteNombre", u."email" as "solicitanteEmail"
     FROM "SolicitudAccesoSensible" s
     JOIN "User" u ON u."id"=s."solicitanteId"
     WHERE s."iglesiaId"=$1 AND s."estado"='pendiente'
     ORDER BY s."createdAt" ASC`,
    [req.user.iglesiaId]
  )
  return res.json({ ok: true, solicitudes: rows })
}))

// GET /acceso-sensible/aprobadas — accesos activos del tenant (aprobadores)
router.get('/aprobadas', requireAuth, wrap(async (req, res) => {
  if (!esAprobadorSensible(req.user)) {
    return res.status(403).json({ error: 'Solo aprobadores pueden ver accesos aprobados' })
  }
  const rows = await pgMany(
    `SELECT s.*, u."nombre" as "solicitanteNombre", u."email" as "solicitanteEmail",
            (s."fechaAprobacion" + ($2::int * INTERVAL '1 day')) as "fechaExpiracion"
     FROM "SolicitudAccesoSensible" s
     JOIN "User" u ON u."id"=s."solicitanteId"
     WHERE s."iglesiaId"=$1 AND s."estado"='aprobado'
       AND s."fechaAprobacion" >= NOW() - ($2::int * INTERVAL '1 day')
     ORDER BY s."fechaAprobacion" DESC`,
    [req.user.iglesiaId, ACCESO_SENSIBLE_DIAS]
  )
  return res.json({ ok: true, solicitudes: rows })
}))

// POST /acceso-sensible/:id/aprobar
router.post('/:id/aprobar', requireAuth, wrap(async (req, res) => {
  if (!esAprobadorSensible(req.user)) {
    return res.status(403).json({ error: 'Solo aprobadores pueden aprobar' })
  }
  const solicitud = await pgOne(
    'SELECT id FROM "SolicitudAccesoSensible" WHERE "id"=$1 AND "iglesiaId"=$2 AND "estado"=$3',
    [req.params.id, req.user.iglesiaId, 'pendiente']
  )
  if (!solicitud) {
    return res.status(404).json({ error: 'Solicitud no encontrada o ya procesada' })
  }
  await pgExec(
    `UPDATE "SolicitudAccesoSensible" SET "estado"=$1,"aprobadorId"=$2,"fechaAprobacion"=CURRENT_TIMESTAMP,"updatedAt"=CURRENT_TIMESTAMP WHERE "id"=$3`,
    ['aprobado', req.user.id, solicitud.id]
  )
  return res.json({ ok: true, mensaje: 'Solicitud aprobada' })
}))

// POST /acceso-sensible/:id/rechazar
router.post('/:id/rechazar', requireAuth, wrap(async (req, res) => {
  if (!esAprobadorSensible(req.user)) {
    return res.status(403).json({ error: 'Solo aprobadores pueden rechazar' })
  }
  const { motivoRechazo } = req.body || {}
  const solicitud = await pgOne(
    'SELECT id FROM "SolicitudAccesoSensible" WHERE "id"=$1 AND "iglesiaId"=$2 AND "estado"=$3',
    [req.params.id, req.user.iglesiaId, 'pendiente']
  )
  if (!solicitud) {
    return res.status(404).json({ error: 'Solicitud no encontrada o ya procesada' })
  }
  await pgExec(
    `UPDATE "SolicitudAccesoSensible" SET "estado"=$1,"aprobadorId"=$2,"fechaAprobacion"=CURRENT_TIMESTAMP,"motivoRechazo"=$3,"updatedAt"=CURRENT_TIMESTAMP WHERE "id"=$4`,
    ['rechazado', req.user.id, motivoRechazo || null, solicitud.id]
  )
  return res.json({ ok: true, mensaje: 'Solicitud rechazada' })
}))

// POST /acceso-sensible/:id/revocar
router.post('/:id/revocar', requireAuth, wrap(async (req, res) => {
  if (!esAprobadorSensible(req.user)) {
    return res.status(403).json({ error: 'Solo aprobadores pueden revocar' })
  }
  const solicitud = await pgOne(
    'SELECT id FROM "SolicitudAccesoSensible" WHERE "id"=$1 AND "iglesiaId"=$2 AND "estado"=$3',
    [req.params.id, req.user.iglesiaId, 'aprobado']
  )
  if (!solicitud) {
    return res.status(404).json({ error: 'Solicitud aprobada no encontrada' })
  }
  await pgExec(
    `UPDATE "SolicitudAccesoSensible" SET "estado"=$1,"updatedAt"=CURRENT_TIMESTAMP WHERE "id"=$2`,
    ['revocado', solicitud.id]
  )
  return res.json({ ok: true, mensaje: 'Acceso revocado' })
}))

// GET /acceso-sensible/verificar/:modulo — indicates whether the user has active access.
// Approvals expire after ACCESO_SENSIBLE_DIAS (30 days) and must be renewed.
router.get('/verificar/:modulo', requireAuth, wrap(async (req, res) => {
  const { modulo } = req.params
  const user = req.user
  if (esAprobadorSensible(user)) {
    return res.json({ ok: true, acceso: true, rol: user.rol })
  }
  const activa = await pgOne(
    `SELECT *, ("fechaAprobacion" + ($4::int * INTERVAL '1 day')) AS "fechaExpiracion"
     FROM "SolicitudAccesoSensible"
     WHERE "iglesiaId"=$1 AND "solicitanteId"=$2 AND "modulo"=$3 AND "estado"='aprobado'
       AND "fechaAprobacion" >= NOW() - ($4::int * INTERVAL '1 day')
     ORDER BY "fechaAprobacion" DESC LIMIT 1`,
    [user.iglesiaId, user.id, modulo, ACCESO_SENSIBLE_DIAS]
  )
  if (activa) {
    return res.json({ ok: true, acceso: true, solicitud: activa })
  }
  const pendiente = await pgOne(
    `SELECT * FROM "SolicitudAccesoSensible"
     WHERE "iglesiaId"=$1 AND "solicitanteId"=$2 AND "modulo"=$3 AND "estado"='pendiente'
     ORDER BY "createdAt" DESC LIMIT 1`,
    [user.iglesiaId, user.id, modulo]
  )
  if (pendiente) {
    return res.json({ ok: true, acceso: false, needsRenewal: false, solicitud: pendiente })
  }
  const vencida = await pgOne(
    `SELECT * FROM "SolicitudAccesoSensible"
     WHERE "iglesiaId"=$1 AND "solicitanteId"=$2 AND "modulo"=$3 AND "estado"='aprobado'
     ORDER BY "fechaAprobacion" DESC LIMIT 1`,
    [user.iglesiaId, user.id, modulo]
  )
  if (vencida) {
    return res.json({ ok: true, acceso: false, needsRenewal: true, solicitud: vencida })
  }
  return res.json({ ok: true, acceso: false, needsRenewal: false, solicitud: null })
}))

export default router
