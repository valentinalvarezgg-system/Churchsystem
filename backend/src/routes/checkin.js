import { Router } from 'express'
import { createHash, randomBytes } from 'crypto'
import os from 'os'
import { pgExec, pgMany, pgOne } from '../lib/pg.js'
import { requireAuth } from '../middlewares/auth.js'
import { countPersonas, getPersonaLimit, personaLimitError } from '../lib/quotas.js'

const router = Router()
// En producción el secreto es obligatorio: sin él, cada reinicio rota
// todos los QR ya impresos. En edición local se genera uno por proceso.
const SECRET_QR = process.env.QR_SECRET || (process.env.CHURCH_LOCAL_EDITION === '1'
  ? randomBytes(32).toString('hex')
  : (() => { throw new Error('QR_SECRET no configurado') })())
const FRONTEND_PORT = process.env.FRONTEND_PORT || process.env.PORT || '4000'

function getLocalIP() {
  const nets = Object.values(os.networkInterfaces()).flat()
  return nets.find(n => n.family === 'IPv4' && !n.internal)?.address || 'localhost'
}

const token = (id) => createHash('sha256').update(`${id}:${SECRET_QR}`).digest('hex').slice(0, 16)

// Ventana del QR: solo el día del culto (±1 por diferencia horaria).
// Sin esto, la foto de un QR viejo servía para marcar asistencia siempre.
function cultoEnVentana(culto) {
  const fecha = String(culto?.fecha || '').slice(0, 10)
  const dia = (d) => { const x = new Date(`${d}T12:00:00`); x.setHours(0, 0, 0, 0); return x }
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0)
  const diff = Math.round((dia(fecha) - hoy) / 86400000)
  return Number.isFinite(diff) && Math.abs(diff) <= 1
}

router.get('/token/:cultoId', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })

  const culto = await pgOne(
    'SELECT * FROM "Culto" WHERE "id"=$1 AND "iglesiaId"=$2 AND "deletedAt" IS NULL',
    [Number(req.params.cultoId), iglesiaId]
  )
  if (!culto) return res.status(404).json({ error: 'Culto no encontrado' })

  const t = token(culto.id)
  const ip = getLocalIP()
  // Prioridad: admin UI → env var → HTTPS auto-detectado (Cloudflare/Render) → IP local
  const rawCustom = req.query.baseUrl
  const customBase = rawCustom && /^https?:\/\/.+/.test(rawCustom)
    ? rawCustom.replace(/\/$/, '')
    : null
  const proto = req.headers['x-forwarded-proto'] || req.protocol
  const detectedBase = proto === 'https' ? `https://${req.get('host')}` : null
  const publicBase = customBase || process.env.FRONTEND_URL || process.env.PUBLIC_URL || process.env.BASE_URL || detectedBase
  const isPublic = !!publicBase
  const url = isPublic
    ? `${publicBase}/app/checkin/${culto.id}/${t}`
    : `http://${ip}:${FRONTEND_PORT}/app/checkin/${culto.id}/${t}`
  res.json({ token: t, url, culto, ip, isPublic })
})

router.get('/info/:cultoId/:tok', async (req, res) => {
  if (req.params.tok !== token(req.params.cultoId)) return res.status(403).json({ error: 'QR inválido' })

  const culto = await pgOne(
    'SELECT "id","nombre","fecha","cultoDia","iglesiaId" FROM "Culto" WHERE "id"=$1 AND "deletedAt" IS NULL',
    [Number(req.params.cultoId)]
  )
  if (!culto) return res.status(404).json({ error: 'No encontrado' })
  if (!cultoEnVentana(culto)) return res.status(403).json({ error: 'QR vencido' })

  const totalRow = await pgOne(
    'SELECT COUNT(*)::int AS c FROM "Asistencia" WHERE "cultoId"=$1 AND "presente"=true',
    [culto.id]
  )
  res.json({ culto, totalPresentes: Number(totalRow?.c ?? 0) })
})

// Búsqueda pública (con token QR) para que el miembro ya registrado se
// identifique solo con nombre y apellido, tocando su nombre en las
// sugerencias. Solo devuelve nombre/apellido/estado (sin contacto).
router.get('/buscar/:cultoId/:tok', async (req, res) => {
  if (req.params.tok !== token(req.params.cultoId)) return res.status(403).json({ error: 'QR inválido' })

  const culto = await pgOne(
    'SELECT "id","iglesiaId","fecha" FROM "Culto" WHERE "id"=$1 AND "deletedAt" IS NULL',
    [Number(req.params.cultoId)]
  )
  if (!culto) return res.status(404).json({ error: 'No encontrado' })
  if (!cultoEnVentana(culto)) return res.status(403).json({ error: 'QR vencido' })

  const q = String(req.query.q || '').trim()
  if (q.length < 2) return res.json([])

  const rows = await pgMany(
    `SELECT p."id", p."nombre", p."apellido", p."estado",
            EXISTS(SELECT 1 FROM "Asistencia" a WHERE a."cultoId"=$3 AND a."personaId"=p."id" AND a."presente"=true) AS "presente"
       FROM "Persona" p
      WHERE p."iglesiaId"=$1 AND p."deletedAt" IS NULL
        AND (p."nombre" || ' ' || COALESCE(p."apellido",'')) ILIKE $2
      ORDER BY p."apellido", p."nombre"
      LIMIT 8`,
    [culto.iglesiaId, `%${q}%`, culto.id]
  )
  res.json(rows)
})

const RELACION_LABEL = {
  conyuge: 'Cónyuge', pareja: 'Pareja', hijo: 'Hijo/a', hija: 'Hijo/a',
  padre: 'Padre', madre: 'Madre', hermano: 'Hermano/a', hermana: 'Hermano/a',
  abuelo: 'Abuelo/a', abuela: 'Abuelo/a', nieto: 'Nieto/a', nieta: 'Nieto/a',
  tio: 'Tío/a', tia: 'Tío/a', sobrino: 'Sobrino/a', sobrina: 'Sobrino/a',
  primo: 'Primo/a', prima: 'Primo/a', suegro: 'Suegro/a', suegra: 'Suegro/a',
  yerno: 'Yerno', nuera: 'Nuera', 'cuñado': 'Cuñado/a', 'cuñada': 'Cuñado/a', otro: 'Familiar',
}

// Familiares relacionados (tabla Familiar, ambas direcciones) para sugerir
// confirmar también su asistencia desde la misma pantalla de éxito.
router.get('/familiares/:cultoId/:tok', async (req, res) => {
  if (req.params.tok !== token(req.params.cultoId)) return res.status(403).json({ error: 'QR inválido' })

  const culto = await pgOne(
    'SELECT "id","iglesiaId","fecha" FROM "Culto" WHERE "id"=$1 AND "deletedAt" IS NULL',
    [Number(req.params.cultoId)]
  )
  if (!culto) return res.status(404).json({ error: 'No encontrado' })
  if (!cultoEnVentana(culto)) return res.status(403).json({ error: 'QR vencido' })

  const personaId = Number(req.query.personaId || 0)
  const persona = personaId ? await pgOne(
    'SELECT "id" FROM "Persona" WHERE "id"=$1 AND "iglesiaId"=$2 AND "deletedAt" IS NULL',
    [personaId, culto.iglesiaId]
  ) : null
  if (!persona) return res.status(404).json({ error: 'Persona no encontrada' })

  let rows = []
  try {
    rows = await pgMany(
      `SELECT p."id", p."nombre", p."apellido", p."estado", f."relacion",
              EXISTS(SELECT 1 FROM "Asistencia" a WHERE a."cultoId"=$2 AND a."personaId"=p."id" AND a."presente"=true) AS "presente"
         FROM "Familiar" f
         JOIN "Persona" p ON p."id" = CASE WHEN f."personaId"=$3 THEN f."familiarId" ELSE f."personaId" END
        WHERE f."iglesiaId"=$1 AND (f."personaId"=$3 OR f."familiarId"=$3)
          AND p."deletedAt" IS NULL
        ORDER BY p."apellido", p."nombre"`,
      [culto.iglesiaId, culto.id, personaId]
    )
  } catch { rows = [] }
  res.json(rows.map(r => ({ ...r, relacionLabel: RELACION_LABEL[r.relacion] || 'Familiar' })))
})

router.post('/registrar/:cultoId/:tok', async (req, res) => {
  if (req.params.tok !== token(req.params.cultoId)) return res.status(403).json({ error: 'QR inválido' })

  const culto = await pgOne(
    'SELECT "id","iglesiaId","fecha" FROM "Culto" WHERE "id"=$1 AND "deletedAt" IS NULL',
    [Number(req.params.cultoId)]
  )
  if (!culto) return res.status(404).json({ error: 'Culto no encontrado' })
  if (!cultoEnVentana(culto)) return res.status(403).json({ error: 'QR vencido' })

  const {
    modo = 'nuevo', // nuevo | existente
    nombre = '',
    apellido = '',
    email = '',
    telefono = '',
    personaId = null,
  } = req.body || {}
  const phoneDigits = String(telefono || '').replace(/\D/g, '')
  const cleanNombre = String(nombre || '').trim()
  const cleanApellido = String(apellido || '').trim()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanModo = String(modo || 'nuevo').trim().toLowerCase()
  // El teléfono solo es obligatorio para el primer registro: quien ya está
  // registrado se identifica con nombre + apellido (o la sugerencia tocada).
  if (cleanModo === 'nuevo') {
    if (!phoneDigits || phoneDigits.length < 8) {
      return res.status(400).json({ error: 'Teléfono obligatorio (mínimo 8 dígitos)' })
    }
    if (!cleanNombre || !cleanApellido) {
      return res.status(400).json({ error: 'Nombre y apellido requeridos para primer registro' })
    }
  }

  const iglesiaId = culto.iglesiaId

  let persona = null
  if (cleanModo === 'existente' || cleanModo === 'visitante') {
    // Ya registrado: alcanza nombre + apellido, o la persona elegida en las
    // sugerencias (personaId). Sin coincidencia NO se crea un visitante.
    if (personaId) {
      persona = await pgOne(
        `SELECT * FROM "Persona" WHERE "id"=$1 AND "iglesiaId"=$2 AND "deletedAt" IS NULL LIMIT 1`,
        [Number(personaId), iglesiaId]
      )
    }
    if (!persona) {
      if (!cleanNombre || !cleanApellido) {
        return res.status(400).json({ error: 'Nombre y apellido requeridos' })
      }
      const matches = await pgMany(
        `SELECT * FROM "Persona" WHERE "iglesiaId"=$1 AND "nombre" ILIKE $2 AND "apellido" ILIKE $3 AND "deletedAt" IS NULL`,
        [iglesiaId, cleanNombre, cleanApellido]
      )
      if (matches.length > 1) {
        return res.status(400).json({ error: 'Encontramos varias personas con ese nombre. Escribí las primeras letras y tocá tu nombre en las sugerencias.', multiples: true })
      }
      persona = matches[0] || null
    }
    // En modo visitante, sin coincidencia se crea el visitante (abajo);
    // en modo existente es un error (nunca crear un Visitante fantasma).
    if (!persona && cleanModo === 'existente') {
      return res.status(400).json({ error: 'No encontramos a nadie con ese nombre y apellido. Si es tu primera vez, elegí «Es mi primera vez».' })
    }
  } else {
  // Match order (primer registro): email (if provided) -> phone. Nada por nombre:
  // matchear por nombre solo tocó datos de otra persona.
  if (cleanEmail) {
    persona = await pgOne(
      `SELECT * FROM "Persona" WHERE "iglesiaId"=$1 AND lower("email")=lower($2) AND "deletedAt" IS NULL LIMIT 1`,
      [iglesiaId, cleanEmail]
    )
  }
  if (!persona) {
    const digits = phoneDigits.slice(-8)
    persona = await pgOne(
      `SELECT * FROM "Persona" WHERE "iglesiaId"=$1 AND REGEXP_REPLACE("telefono",'\\D','','g') LIKE $2 AND "deletedAt" IS NULL LIMIT 1`,
      [iglesiaId, `%${digits}`]
    ).catch(() => null)
  }
  // Sin match por email/teléfono: abajo se crea un visitante nuevo.
  }
  if (!persona) {
    const quota = await getPersonaLimit(iglesiaId)
    if (await countPersonas(iglesiaId) >= quota.limit) {
      return res.status(403).json({
        ...personaLimitError(quota),
        error: 'La iglesia alcanzó el límite de personas de su plan. Avisá al equipo de la iglesia.',
      })
    }
    const row = await pgOne(
      `INSERT INTO "Persona" ("iglesiaId","nombre","apellido","email","telefono","estado","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,'VISITANTE',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING *`,
      [
        iglesiaId,
        cleanNombre || 'Visitante',
        cleanApellido || '',
        cleanEmail || '',
        String(telefono || '').trim(),
      ]
    )
    persona = row
  } else {
    // Keep contact data fresh when already matched.
    await pgExec(
      `UPDATE "Persona"
          SET "telefono"=COALESCE(NULLIF($1,''),"telefono"),
              "email"=COALESCE(NULLIF($2,''),"email"),
              "updatedAt"=CURRENT_TIMESTAMP
        WHERE "id"=$3 AND "iglesiaId"=$4`,
      [String(telefono || '').trim(), cleanEmail, persona.id, iglesiaId]
    )
  }

  await pgExec(
    `INSERT INTO "Asistencia" ("iglesiaId","cultoId","personaId","presente","createdAt")
     VALUES ($1,$2,$3,true,CURRENT_TIMESTAMP)
     ON CONFLICT ("cultoId","personaId") DO UPDATE SET "presente"=true`,
    [iglesiaId, culto.id, persona.id]
  )

  const totalRow = await pgOne(
    'SELECT COUNT(*)::int AS c FROM "Asistencia" WHERE "cultoId"=$1 AND "presente"=true',
    [culto.id]
  )
  res.json({ ok: true, persona: { id: persona.id, nombre: persona.nombre, estado: persona.estado }, totalPresentes: Number(totalRow?.c ?? 0) })
})

router.get('/descriptores', requireAuth, async (req, res) => {
  const iglesiaId = Number(req.user.iglesiaId || 0)
  if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })
  await pgExec(`ALTER TABLE "Persona" ADD COLUMN IF NOT EXISTS "fotoUrl" TEXT`).catch(() => {})

  const personas = await pgMany(
    `SELECT "id","nombre","apellido","fotoUrl","estado"
     FROM "Persona"
     WHERE "iglesiaId"=$1 AND "fotoUrl" IS NOT NULL AND "fotoUrl"!='' AND "deletedAt" IS NULL
     ORDER BY "apellido","nombre"`,
    [iglesiaId]
  )
  res.json(personas)
})

export default router
