import crypto from 'node:crypto'
import { Router } from 'express'
import { pgExec, pgMany, pgOne } from '../lib/pg.js'
import { requireAuth } from '../middlewares/auth.js'
import { registrar } from '../utils/auditoria.js'

const router = Router()

// ── Recurrencias ────────────────────────────────────────────────
// Tipos: NONE, DAILY, WEEKLY, MONTHLY, YEARLY
const RECURRENCIA_LABELS = { NONE:'', DAILY:'Diario', WEEKLY:'Semanal', MONTHLY:'Mensual', YEARLY:'Anual' }

function expandirRecurrente(ev, desde, hasta) {
  if (!ev.recurrencia || ev.recurrencia === 'NONE') return [ev]
  const inicio = new Date(ev.fecha + 'T00:00:00')
  const fin = ev.recurrenciaFin ? new Date(ev.recurrenciaFin + 'T00:00:00') : null
  const limite = fin && fin < new Date(hasta + 'T00:00:00') ? fin : new Date(hasta + 'T00:00:00')
  const resultados = []
  const actual = new Date(inicio)
  while (actual <= limite) {
    const fechaStr = actual.toISOString().slice(0, 10)
    if (fechaStr >= desde) {
      resultados.push({ ...ev, fecha: fechaStr, esRecurrencia: true })
    }
    switch (ev.recurrencia) {
      case 'DAILY':   actual.setDate(actual.getDate() + 1); break
      case 'WEEKLY':  actual.setDate(actual.getDate() + 7); break
      case 'MONTHLY': actual.setMonth(actual.getMonth() + 1); break
      case 'YEARLY':  actual.setFullYear(actual.getFullYear() + 1); break
      default: return resultados
    }
  }
  return resultados
}

// pg devuelve las columnas DATE como objetos Date (medianoche UTC): el front
// compara contra strings 'YYYY-MM-DD', así que siempre normalizamos al salir.
function fechaStr(v) {
  if (!v) return v
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  return String(v).slice(0, 10)
}

function normalizeEventoFechas(r) {
  return {
    ...r,
    fecha: fechaStr(r.fecha),
    recurrenciaFin: r.recurrenciaFin ? fechaStr(r.recurrenciaFin) : r.recurrenciaFin,
  }
}

// Asegurar columnas de recurrencia — una sola vez por proceso (antes era un
// ALTER TABLE en cada GET /, que podía quedar esperando lock y colgar la request).
let _recSchemaReady = null
const initRecurrencia = () => {
  if (!_recSchemaReady) {
    _recSchemaReady = (async () => {
      await pgExec(`ALTER TABLE "Evento" ADD COLUMN IF NOT EXISTS "recurrencia" TEXT NOT NULL DEFAULT 'NONE'`)
      await pgExec(`ALTER TABLE "Evento" ADD COLUMN IF NOT EXISTS "recurrenciaFin" DATE`)
    })().catch(err => { _recSchemaReady = null; throw err })
  }
  return _recSchemaReady
}

router.get('/', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const hoy = new Date().toISOString().slice(0, 10)
  const desde = req.query.desde || hoy
  const hasta = req.query.hasta || new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10)

  await initRecurrencia()

  const dataRaw = await pgMany(
    `SELECT e.*,u."nombre" as "autorNombre"
     FROM "Evento" e
     LEFT JOIN "User" u ON e."userId"=u."id"
     WHERE e."iglesiaId"=$1 AND e."fecha" <= $3 AND e."deletedAt" IS NULL
     ORDER BY e."fecha" ASC, e."hora" ASC`,
    [iglesiaId, desde, hasta]
  )
  const data = dataRaw.map(normalizeEventoFechas)

  // Expandir eventos recurrentes
  const expandidos = []
  for (const ev of data) {
    expandidos.push(...expandirRecurrente(ev, desde, hasta))
  }
  expandidos.sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora || '').localeCompare(b.hora || ''))
  res.json(expandidos)
})

router.get('/proximos', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const hoy = new Date().toISOString().slice(0, 10)
  const dataRaw = await pgMany(
    `SELECT * FROM "Evento" WHERE "iglesiaId"=$1 AND "fecha">=$2 AND "deletedAt" IS NULL ORDER BY "fecha" ASC LIMIT 10`,
    [iglesiaId, hoy]
  )
  res.json(dataRaw.map(normalizeEventoFechas))
})

// ── Feed iCalendar (.ics) para suscribir en Apple/Google/Outlook ────
function icsEscape(s = '') {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

function icsDateTime(fecha, hora) {
  const d = String(fecha).slice(0, 10).replace(/-/g, '')
  if (!hora) return { start: `DTSTART;VALUE=DATE:${d}`, end: null }
  const start = new Date(`${String(fecha).slice(0, 10)}T${String(hora).slice(0, 5)}:00`)
  const end = new Date(start.getTime() + 60 * 60000)
  const fmt = (x) => {
    const p = (n) => String(n).padStart(2, '0')
    return `${x.getFullYear()}${p(x.getMonth() + 1)}${p(x.getDate())}T${p(x.getHours())}${p(x.getMinutes())}00`
  }
  return { start: `DTSTART:${fmt(start)}`, end: `DTEND:${fmt(end)}` }
}

async function getIcsToken(iglesiaId) {
  const rows = await pgMany(
    'SELECT "valor" FROM "Configuracion" WHERE "iglesiaId"=$1 AND "clave"=$2',
    [iglesiaId, 'ics_token'],
  ).catch(() => [])
  if (rows[0]?.valor) return rows[0].valor
  const token = crypto.randomBytes(24).toString('hex')
  await pgExec(
    `INSERT INTO "Configuracion" ("iglesiaId","clave","valor","createdAt","updatedAt")
     VALUES ($1,'ics_token',$2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
     ON CONFLICT ("iglesiaId","clave") DO UPDATE SET "valor"=EXCLUDED."valor","updatedAt"=CURRENT_TIMESTAMP`,
    [iglesiaId, token],
  )
  return token
}

// GET /eventos/feed-url — URL de suscripción de esta iglesia (auth)
router.get('/feed-url', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })
  const token = await getIcsToken(iglesiaId)
  const base = String(process.env.PUBLIC_URL || '').replace(/\/$/, '') || `${req.protocol}://${req.get('host')}`
  res.json({ url: `${base}/eventos/feed.ics?k=${token}&iglesia=${iglesiaId}` })
})

// GET /eventos/feed.ics?k=…&iglesia=… — feed público con token (Apple/Google/Outlook)
router.get('/feed.ics', async (req, res) => {
  const iglesiaId = Number(req.query.iglesia || 0)
  const k = String(req.query.k || '')
  if (!iglesiaId || !k) return res.status(404).send('Not found')

  const saved = await getIcsToken(iglesiaId).catch(() => null)
  if (!saved || saved !== k) return res.status(404).send('Not found')

  await initRecurrencia()
  const hoy = new Date()
  const diaMs = 86400000
  const desde = new Date(hoy.getTime() - 7 * diaMs).toISOString().slice(0, 10)
  const hasta = new Date(hoy.getTime() + 180 * diaMs).toISOString().slice(0, 10)

  const rows = await pgMany(
    `SELECT * FROM "Evento" WHERE "iglesiaId"=$1 AND "fecha" <= $2 AND "deletedAt" IS NULL ORDER BY "fecha" ASC, "hora" ASC`,
    [iglesiaId, hasta],
  )
  const expandidos = []
  for (const ev of rows) expandidos.push(...expandirRecurrente(normalizeEventoFechas(ev), desde, hasta))
  expandidos.sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora || '').localeCompare(b.hora || ''))

  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Church System//Eventos//ES',
    'X-WR-CALNAME:Church System',
  ]
  for (const ev of expandidos) {
    const { start, end } = icsDateTime(ev.fecha, ev.hora)
    lines.push(
      'BEGIN:VEVENT',
      `UID:evento-${ev.id}-${ev.fecha}@churchsystem`,
      `DTSTAMP:${stamp}`,
      start,
    )
    if (end) lines.push(end)
    lines.push(
      `SUMMARY:${icsEscape(ev.titulo || '')}`,
      ...(ev.lugar ? [`LOCATION:${icsEscape(ev.lugar)}`] : []),
      ...(ev.descripcion ? [`DESCRIPTION:${icsEscape(ev.descripcion)}`] : []),
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache')
  res.send(lines.join('\r\n'))
})

router.post('/', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const { titulo, tipo = 'EVENTO', fecha, hora = '', lugar = '', descripcion = '', todoElDia = false } = req.body || {}
  if (!titulo?.trim() || !fecha) return res.status(400).json({ error: 'titulo y fecha requeridos' })

  const row = await pgOne(
    `INSERT INTO "Evento" ("iglesiaId","userId","titulo","tipo","fecha","hora","lugar","descripcion","todoElDia")
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING "id"`,
    [iglesiaId, req.user.id, titulo.trim(), tipo, fecha, hora, lugar, descripcion, !!todoElDia]
  )
  registrar({ userId: req.user.id, email: req.user.email, rol: req.user.rol, accion: 'CREAR', entidad: 'EVENTO', entidadId: row.id, detalle: titulo, iglesiaId })
  res.status(201).json({ ok: true, id: row.id })
})

router.put('/:id', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const ev = await pgOne('SELECT * FROM "Evento" WHERE "id"=$1 AND "iglesiaId"=$2 AND "deletedAt" IS NULL', [Number(req.params.id), iglesiaId])
  if (!ev) return res.status(404).json({ error: 'No encontrado' })

  const m = { ...ev, ...req.body }
  await pgExec(
    `UPDATE "Evento"
     SET "titulo"=$1,"tipo"=$2,"fecha"=$3,"hora"=$4,"lugar"=$5,"descripcion"=$6,"todoElDia"=$7,"updatedAt"=CURRENT_TIMESTAMP
     WHERE "id"=$8 AND "iglesiaId"=$9`,
    [m.titulo, m.tipo, m.fecha, m.hora || '', m.lugar || '', m.descripcion || '', !!m.todoElDia, Number(req.params.id), iglesiaId]
  )
  res.json({ ok: true })
})

router.delete('/:id', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  await pgExec(
    'UPDATE "Evento" SET "deletedAt"=CURRENT_TIMESTAMP,"updatedAt"=CURRENT_TIMESTAMP WHERE "id"=$1 AND "iglesiaId"=$2',
    [Number(req.params.id), iglesiaId]
  )
  res.json({ ok: true })
})

// ── RSVP — Confirmación de asistencia ────────────────────────

// GET /eventos/:id/rsvp — obtener resumen de confirmaciones (requiere auth)
router.get('/:id/rsvp', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  const eventoId  = Number(req.params.id)

  await pgExec(`
    CREATE TABLE IF NOT EXISTS "EventoRSVP" (
      "id"         SERIAL PRIMARY KEY,
      "iglesiaId"  INT NOT NULL,
      "eventoId"   INT NOT NULL,
      "personaId"  INT,
      "nombre"     TEXT NOT NULL DEFAULT '',
      "respuesta"  TEXT NOT NULL DEFAULT 'SI',   -- SI | NO | TALVEZ
      "token"      TEXT UNIQUE,
      "createdAt"  TIMESTAMPTZ DEFAULT NOW(),
      "updatedAt"  TIMESTAMPTZ DEFAULT NOW()
    )
  `).catch(() => {})
  await pgExec(`CREATE INDEX IF NOT EXISTS "EventoRSVP_evento_idx" ON "EventoRSVP"("eventoId")`).catch(() => {})

  const [resumen, detalle] = await Promise.all([
    pgMany(
      `SELECT r."respuesta", COUNT(*)::int AS total
       FROM "EventoRSVP" r WHERE r."eventoId"=$1 AND r."iglesiaId"=$2
       GROUP BY r."respuesta"`,
      [eventoId, iglesiaId]
    ),
    pgMany(
      `SELECT r."id",r."nombre",r."respuesta",r."createdAt",p."apellido"
       FROM "EventoRSVP" r
       LEFT JOIN "Persona" p ON r."personaId"=p."id" AND p."iglesiaId"=r."iglesiaId"
       WHERE r."eventoId"=$1 AND r."iglesiaId"=$2
       ORDER BY r."createdAt" DESC`,
      [eventoId, iglesiaId]
    ),
  ])
  const si     = resumen.find(r => r.respuesta === 'SI')?.total || 0
  const no     = resumen.find(r => r.respuesta === 'NO')?.total || 0
  const talvez = resumen.find(r => r.respuesta === 'TALVEZ')?.total || 0
  res.json({ si, no, talvez, total: si + no + talvez, detalle })
})

// POST /eventos/:id/rsvp — crear/actualizar confirmación por token único
// Requiere auth o token anónimo (para links de WhatsApp/email)
router.post('/:id/rsvp', async (req, res) => {
  const eventoId = Number(req.params.id)
  const { respuesta, nombre, personaId, token, iglesiaId: bodyIglesiaId } = req.body || {}

  if (!['SI','NO','TALVEZ'].includes(respuesta)) {
    return res.status(400).json({ error: 'respuesta debe ser SI, NO o TALVEZ' })
  }

  // Resolución del iglesiaId: si está autenticado, usar el del token (confiable)
  // Si no, verificar que el evento pertenezca al iglesiaId del body
  let iglesiaId
  if (req.user?.iglesiaId) {
    iglesiaId = Number(req.user.iglesiaId)
  } else {
    iglesiaId = Number(bodyIglesiaId || 0)
    if (!iglesiaId) return res.status(400).json({ error: 'iglesiaId requerido' })
    // Verificar que el evento pertenezca a esta iglesia
    const ev = await pgOne('SELECT "id" FROM "Evento" WHERE "id"=$1 AND "iglesiaId"=$2 AND "deletedAt" IS NULL', [eventoId, iglesiaId])
    if (!ev) return res.status(404).json({ error: 'Evento no encontrado' })
  }

  await pgExec(`
    CREATE TABLE IF NOT EXISTS "EventoRSVP" (
      "id"         SERIAL PRIMARY KEY,
      "iglesiaId"  INT NOT NULL,
      "eventoId"   INT NOT NULL,
      "personaId"  INT,
      "nombre"     TEXT NOT NULL DEFAULT '',
      "respuesta"  TEXT NOT NULL DEFAULT 'SI',
      "token"      TEXT UNIQUE,
      "createdAt"  TIMESTAMPTZ DEFAULT NOW(),
      "updatedAt"  TIMESTAMPTZ DEFAULT NOW()
    )
  `).catch(() => {})

  // Si viene token, upsert por token; si viene personaId, upsert por persona+evento
  if (token) {
    await pgExec(
      `INSERT INTO "EventoRSVP"("iglesiaId","eventoId","personaId","nombre","respuesta","token")
       VALUES($1,$2,$3,$4,$5,$6)
       ON CONFLICT("token") DO UPDATE SET "respuesta"=EXCLUDED."respuesta","updatedAt"=NOW()`,
      [iglesiaId, eventoId, personaId||null, nombre||'Anónimo', respuesta, token]
    )
  } else if (personaId) {
    await pgExec(
      `INSERT INTO "EventoRSVP"("iglesiaId","eventoId","personaId","nombre","respuesta")
       VALUES($1,$2,$3,$4,$5)
       ON CONFLICT DO NOTHING`,
      [iglesiaId, eventoId, Number(personaId), nombre||'', respuesta]
    )
    await pgExec(
      `UPDATE "EventoRSVP" SET "respuesta"=$1,"updatedAt"=NOW()
       WHERE "eventoId"=$2 AND "personaId"=$3 AND "iglesiaId"=$4`,
      [respuesta, eventoId, Number(personaId), iglesiaId]
    )
  } else {
    return res.status(400).json({ error: 'Se requiere token o personaId' })
  }

  const ev = await pgOne('SELECT "titulo","fecha" FROM "Evento" WHERE "id"=$1 AND "iglesiaId"=$2', [eventoId, iglesiaId])
  res.json({ ok: true, evento: ev?.titulo, fecha: fechaStr(ev?.fecha), respuesta })
})

// GET /eventos/rsvp/confirmar — endpoint público para links de WhatsApp
// ?token=xxx&r=SI&ig=123
router.get('/rsvp/confirmar', async (req, res) => {
  const { token, r, ig } = req.query
  if (!token || !r || !ig) return res.status(400).send('<p>Link inválido</p>')
  if (!['SI','NO','TALVEZ'].includes(r)) return res.status(400).send('<p>Respuesta inválida</p>')

  try {
    await pgExec(
      `UPDATE "EventoRSVP" SET "respuesta"=$1,"updatedAt"=NOW() WHERE "token"=$2`,
      [r, token]
    )
    const label = r === 'SI' ? '✅ ¡Confirmado! Te esperamos.' : r === 'NO' ? '❌ Entendido, gracias por avisarnos.' : '🤔 Anotado como "Tal vez", ¡esperamos verte!'
    res.send(`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Confirmación</title><style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#F8FAFC}.card{background:#fff;border-radius:16px;padding:32px;max-width:400px;text-align:center;box-shadow:0 4px 24px rgba(0,0,0,.08)}h2{font-size:22px;margin-bottom:8px}p{color:#64748B;font-size:14px}</style></head><body><div class="card"><h2>${label}</h2><p>Podés cerrar esta ventana.</p></div></body></html>`)
  } catch {
    res.status(500).send('<p>Error al procesar la confirmación</p>')
  }
})

export default router
