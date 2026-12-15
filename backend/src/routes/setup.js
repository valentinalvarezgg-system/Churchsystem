import { Router } from 'express'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import os from 'node:os'
import logger from '../lib/logger.js'
import { pgOne, pgTx } from '../lib/pg.js'
import { isLocalRequest } from '../lib/local-network.js'
import { issueSession } from '../lib/sessions.js'

const router = Router()

const LOCAL_EDITION = process.env.CHURCH_LOCAL_EDITION === '1'
const SETUP_ENABLED = LOCAL_EDITION || process.env.NODE_ENV !== 'production'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function lanUrls () {
  const port = process.env.PORT || 4000
  const urls = []
  const publicUrl = String(process.env.PUBLIC_URL || '').trim()
  if (publicUrl) urls.push(publicUrl.replace(/\/$/, ''))
  try {
    for (const list of Object.values(os.networkInterfaces())) {
      for (const nic of list || []) {
        if ((nic.family === 'IPv4' || nic.family === 4) && !nic.internal && nic.address) {
          urls.push(`http://${nic.address}:${port}`)
        }
      }
    }
  } catch {}
  return [...new Set(urls)]
}

async function setupState () {
  const [users, church] = await Promise.all([
    pgOne('SELECT COUNT(*)::int AS n FROM "User" WHERE "deletedAt" IS NULL'),
    pgOne('SELECT "nombre" FROM "Iglesia" ORDER BY "id" ASC LIMIT 1'),
  ])
  return {
    edition: LOCAL_EDITION ? 'local' : 'cloud',
    setupEnabled: SETUP_ENABLED,
    needsSetup: Number(users?.n || 0) === 0,
    churchName: church?.nombre || null,
    appUrl: lanUrls()[0] || null,
    urls: lanUrls(),
  }
}

// GET /api/setup/status — público, sin autenticación.
// La app local lo usa para decidir si debe mostrar la configuración inicial.
router.get('/status', async (_req, res) => {
  try {
    return res.json(await setupState())
  } catch (error) {
    logger.error({ err: error.message }, 'setup/status failed')
    return res.status(503).json({ error: 'La base de datos todavía no está disponible.' })
  }
})

// POST /api/setup — crea la iglesia y el primer administrador.
// Solo puede ejecutarse una vez y solo si no existe ningún usuario.
router.post('/', async (req, res) => {
  if (!SETUP_ENABLED) {
    return res.status(404).json({ error: 'Ruta no encontrada' })
  }

  if (LOCAL_EDITION && !isLocalRequest(req)) {
    return res.status(403).json({ error: 'Configurá la iglesia desde la computadora principal.' })
  }

  const nombreIglesia = String(req.body?.nombreIglesia || '').trim()
  const nombre = String(req.body?.nombre || '').trim()
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  const modo = req.body?.modo === 'solo_equipo' ? 'solo_equipo' : 'equipo_y_dispositivos'
  const idioma = String(req.body?.idioma || 'es').slice(0, 2).toLowerCase() || 'es'
  const pais = String(req.body?.pais || 'AR').toUpperCase().slice(0, 2) || 'AR'

  if (nombreIglesia.length < 2 || nombreIglesia.length > 80) {
    return res.status(400).json({ error: 'Escribí el nombre de la iglesia (entre 2 y 80 caracteres).' })
  }
  if (nombre.length < 2 || nombre.length > 80) {
    return res.status(400).json({ error: 'Escribí tu nombre (entre 2 y 80 caracteres).' })
  }
  if (!EMAIL_RE.test(email) || email.length > 120) {
    return res.status(400).json({ error: 'Revisá el email: no parece válido.' })
  }
  if (password.length < 10 || password.length > 200) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 10 caracteres.' })
  }

  try {
    const resultado = await pgTx(async client => {
      // Evita que dos pestañas creen dos administradores al mismo tiempo.
      await client.query('SELECT pg_advisory_xact_lock(918273645)')

      const existentes = await client.query('SELECT COUNT(*)::int AS n FROM "User" WHERE "deletedAt" IS NULL')
      if (Number(existentes.rows[0]?.n || 0) > 0) {
        const error = new Error('Este equipo ya está configurado.')
        error.status = 409
        throw error
      }

      const token = `LOCAL-${crypto.randomBytes(6).toString('hex').toUpperCase()}`
      const iglesia = await client.query(
        `INSERT INTO "Iglesia" ("nombre","token","createdAt","updatedAt")
         VALUES ($1,$2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING "id","nombre"`,
        [nombreIglesia, token]
      )
      const iglesiaId = iglesia.rows[0].id

      let rol = await client.query('SELECT "id" FROM "Rol" WHERE "codigo"=$1 LIMIT 1', ['PASTOR_GENERAL'])
      if (!rol.rowCount) {
        rol = await client.query(
          `INSERT INTO "Rol" ("codigo","nombre","descripcion","createdAt","updatedAt")
           VALUES ('PASTOR_GENERAL','Pastor General','Acceso completo',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
           RETURNING "id"`
        )
      }

      const hash = await bcrypt.hash(password, 12)
      const usuario = await client.query(
        `INSERT INTO "User"
          ("email","password","nombre","apellido","activo","emailVerificado","iglesiaId","rolId","createdAt","updatedAt",
           "rol","plan","pais","divisa","idioma","iglesia","telefono")
         VALUES ($1,$2,$3,'',true,true,$4,$5,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,
           'PASTOR_GENERAL','PRO',$6,'ARS',$7,$8,'')
         RETURNING "id","email","nombre","apellido","rol","plan","iglesiaId","pais","divisa","idioma"`,
        [email, hash, nombre, iglesiaId, rol.rows[0].id, pais, idioma, nombreIglesia]
      )

      const config = [
        // setup_completado y onboarding_billing_confirmed se guardan como
        // string JSON ("1") porque el lector de configuración los parsea y
        // App.jsx espera el string '1'. El resto se guarda como texto plano
        // porque billing-estado compara los valores crudos.
        ['setup_completado', '1', true],
        ['nombre_iglesia', nombreIglesia],
        ['onboarding_plan', 'PRO'],
        ['onboarding_billing_confirmed', '1', true],
        ['suscripcion_activa', '1'],
        ['suscripcion_vence', '2099-12-31'],
        ['plan', 'PRO'],
        ['modo_uso', modo],
        ['edicion', 'local'],
      ]
      for (const [clave, valor, asJson] of config) {
        const valorStr = asJson ? JSON.stringify(valor) : String(valor)
        const upd = await client.query(
          `UPDATE "Configuracion" SET "valor"=$3, "updatedAt"=CURRENT_TIMESTAMP WHERE "iglesiaId"=$1 AND "clave"=$2`,
          [iglesiaId, clave, valorStr]
        )
        if (!upd.rowCount) {
          await client.query(
            `INSERT INTO "Configuracion" ("iglesiaId","clave","valor","createdAt","updatedAt")
             VALUES ($1,$2,$3,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`,
            [iglesiaId, clave, valorStr]
          )
        }
      }

      return { user: usuario.rows[0], church: iglesia.rows[0] }
    })

    if (LOCAL_EDITION) process.env.CHURCH_USAGE_MODE = modo

    let session = null
    try {
      session = await issueSession(resultado.user, req, res)
    } catch (error) {
      logger.error({ err: error.message }, 'setup: no se pudo crear la sesión automática')
    }

    logger.info({ churchId: resultado.church.id, email }, 'Configuración inicial completada')

    return res.status(201).json({
      ok: true,
      church: resultado.church,
      user: session?.user || resultado.user,
      token: session?.accessToken || null,
      expiresIn: session?.expiresIn || null,
      appUrl: lanUrls()[0] || null,
      urls: lanUrls(),
    })
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message })
    logger.error({ err: error.message }, 'setup failed')
    return res.status(500).json({ error: 'No se pudo crear la cuenta. Intentá de nuevo.' })
  }
})

export default router
