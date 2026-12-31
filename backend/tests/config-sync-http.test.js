/**
 * tests/config-sync-http.test.js — Sincronización del nombre de iglesia:
 * PUT /config {nombre_iglesia} valida 2–80 (recorta; vacío/espacios no pisa)
 * y espeja el valor a "Iglesia".nombre (fuente de verdad = Configuracion).
 * POST /registro/crear exige nombre real sin token (con token no crea iglesia
 * ni lo exige) y el alias deprecado /auth/registro ya no inyecta 'Mi Iglesia'.
 * Monta los routers reales /config, /registro y /auth contra DB real (en CI:
 * Postgres efímero). Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/config-sync-http.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import jwt from 'jsonwebtoken'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'

let server = null
let baseUrl = null
let pg = null
const iglesiaIds = []
const userIds = []
let pastor = null
let tokIglesia = null

const PASS = 'TestConfigSync123!'

async function seedUser(email, iglesiaId) {
  const u = await pg.pgOne(
    `INSERT INTO "User" ("nombre","apellido","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","telefono","iglesia","createdAt","updatedAt")
     VALUES ('Sync Test','',$1,'x','PASTOR_GENERAL',true,true,'STARTER',$2,1,'AR','ARS','es','','',NOW(),NOW()) RETURNING id`,
    [email, iglesiaId]
  )
  userIds.push(u.id)
  const token = jwt.sign(
    { id: u.id, email, rol: 'PASTOR_GENERAL', nombre: 'Sync Test', plan: 'STARTER', iglesiaId },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  )
  return { id: u.id, token }
}

before(async () => {
  if (!hasDb) return
  pg = await import('../src/lib/pg.js')
  const sessions = await import('../src/lib/sessions.js')
  await sessions.ensureSessionsSchema()

  const { Pool } = await import('pg')
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  try {
    const sqlPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/checkin-schema.sql')
    await pool.query(readFileSync(sqlPath, 'utf8'))
  } catch (e) {
    if (e.code !== '42P07') throw e
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public."User" (
      id SERIAL PRIMARY KEY, nombre TEXT, apellido TEXT DEFAULT '', email TEXT UNIQUE,
      password TEXT, rol TEXT, activo BOOLEAN DEFAULT true, "emailVerificado" BOOLEAN DEFAULT true,
      plan TEXT, expira TIMESTAMPTZ, "iglesiaId" INTEGER, "rolId" INTEGER NOT NULL DEFAULT 1,
      pais TEXT, divisa TEXT, idioma TEXT, telefono TEXT DEFAULT '', iglesia TEXT DEFAULT '',
      "promoCode" TEXT DEFAULT '', "promoDescuento" INTEGER DEFAULT 0, "promoMeses" INTEGER DEFAULT 0,
      "promoUsadoAt" TIMESTAMPTZ, "codigoVerif" TEXT, "codigoExpira" TEXT, "codigoContexto" TEXT,
      es_superadmin BOOLEAN DEFAULT false,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."Rol" (
      id SERIAL PRIMARY KEY, codigo TEXT UNIQUE, nombre TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."Configuracion" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, clave TEXT, valor TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS apellido TEXT DEFAULT '';
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS telefono TEXT DEFAULT '';
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS iglesia TEXT DEFAULT '';
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "promoCode" TEXT DEFAULT '';
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "promoDescuento" INTEGER DEFAULT 0;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "promoMeses" INTEGER DEFAULT 0;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "promoUsadoAt" TIMESTAMPTZ;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "codigoVerif" TEXT;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "codigoExpira" TEXT;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "codigoContexto" TEXT;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS expira TIMESTAMPTZ;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "emailVerificado" BOOLEAN DEFAULT true;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ;
    ALTER TABLE public."User" ADD COLUMN IF NOT EXISTS "rolId" INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE public."Iglesia" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ;
  `)
  await pool.end()

  const ts = Date.now()
  const igMain = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Mi Iglesia',$1,NOW()) RETURNING id`, [`SYNCMAIN-${ts}`])
  tokIglesia = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Iglesia Token',$1,NOW()) RETURNING id, token`, [`SYNCTOK-${ts}`])
  iglesiaIds.push(igMain.id, tokIglesia.id)
  pastor = { ...(await seedUser(`syncpastor-${ts}@test.local`, igMain.id)), email: `syncpastor-${ts}@test.local`, iglesiaId: igMain.id }

  const express = (await import('express')).default
  // Mismo parche async que server.js: sin él, un throw en un handler async
  // deja la respuesta abierta y el test cuelga en vez de fallar.
  const { createRequire } = await import('node:module')
  const _Layer = createRequire(import.meta.url)('express/lib/router/layer')
  const _origHandle = _Layer.prototype.handle_request
  _Layer.prototype.handle_request = function asyncCatch(req, res, next) {
    const origHandler = this.handle
    if (typeof origHandler === 'function' && origHandler.length <= 3) {
      this.handle = function wrappedHandler(...args) {
        try {
          const ret = origHandler.apply(this, args)
          if (ret && typeof ret.catch === 'function') ret.catch(args[2])
          return ret
        } catch (err) { args[2](err); return undefined }
      }
      try { return _origHandle.call(this, req, res, next) } finally { this.handle = origHandler }
    }
    return _origHandle.call(this, req, res, next)
  }
  const { default: configRouter } = await import('../src/routes/config.js')
  const { default: registroRouter } = await import('../src/routes/registro.js')
  const { default: authRouter } = await import('../src/routes/auth.js')
  const app = express()
  app.use(express.json())
  app.use('/config', configRouter)
  app.use('/registro', registroRouter)
  app.use('/auth', authRouter)
  app.use((err, _req, res, _next) => res.status(500).json({ error: err.message }))
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg && iglesiaIds.length) {
    for (const uid of userIds) {
      await pg.pgExec(`DELETE FROM sesiones_auth WHERE usuario_id=$1`, [uid]).catch(() => {})
      await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [uid]).catch(() => {})
    }
    await pg.pgExec(`DELETE FROM "Configuracion" WHERE "iglesiaId" = ANY($1::int[])`, [iglesiaIds]).catch(() => {})
    await pg.pgExec(`DELETE FROM "Iglesia" WHERE id = ANY($1::int[])`, [iglesiaIds]).catch(() => {})
  }
})

const putConfig = async (body) => {
  const r = await fetch(`${baseUrl}/config`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pastor.token}` },
    body: JSON.stringify(body),
  })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}
const postJson = async (pathUrl, body) => {
  const r = await fetch(`${baseUrl}${pathUrl}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return { status: r.status, body: await r.json().catch(() => ({})) }
}
const cfgValor = async () => (await pg.pgOne(`SELECT "valor" FROM "Configuracion" WHERE "iglesiaId"=$1 AND clave='nombre_iglesia' LIMIT 1`, [pastor.iglesiaId]))?.valor
const igNombre = async () => (await pg.pgOne(`SELECT "nombre" FROM "Iglesia" WHERE id=$1`, [pastor.iglesiaId]))?.nombre

test('PUT /config espeja nombre_iglesia recortado a Iglesia.nombre', { skip: !hasDb }, async () => {
  const r = await putConfig({ nombre_iglesia: '  Iglesia Central  ' })
  assert.equal(r.status, 200)
  assert.equal(await cfgValor(), 'Iglesia Central')
  assert.equal(await igNombre(), 'Iglesia Central')
})

test('PUT /config con solo espacios no pisa ni Configuracion ni Iglesia', { skip: !hasDb }, async () => {
  const r = await putConfig({ nombre_iglesia: '   ' })
  assert.equal(r.status, 200)
  assert.equal(await cfgValor(), 'Iglesia Central')
  assert.equal(await igNombre(), 'Iglesia Central')
})

test('PUT /config valida largo 2–80 antes de escribir', { skip: !hasDb }, async () => {
  const corto = await putConfig({ nombre_iglesia: 'X' })
  assert.equal(corto.status, 400)
  assert.match(corto.body.error, /entre 2 y 80 caracteres|tra 2 e 80 caratteri/)
  const largo = await putConfig({ nombre_iglesia: 'a'.repeat(81) })
  assert.equal(largo.status, 400)
  assert.equal(await cfgValor(), 'Iglesia Central')
  assert.equal(await igNombre(), 'Iglesia Central')
})

test('PUT /config sin la clave nombre_iglesia deja Iglesia.nombre intacto', { skip: !hasDb }, async () => {
  const r = await putConfig({ direccion: 'Calle Falsa 123' })
  assert.equal(r.status, 200)
  assert.equal(await igNombre(), 'Iglesia Central')
})

test('PUT /config del pastor con eco de ia_proveedor no gatilla el guard de credenciales', { skip: !hasDb }, async () => {
  // El wizard reenvia el config completo del GET (ia_proveedor sintetizado):
  // eso NO debe responder 403 ni bloquear el guardado (bug real 2026-12-15).
  const eco = await putConfig({ ia_proveedor: 'groq', setup_completado: '1' })
  assert.equal(eco.status, 200, JSON.stringify(eco.body))
  const flag = await pg.pgOne(`SELECT "valor" FROM "Configuracion" WHERE "iglesiaId"=$1 AND clave='setup_completado' LIMIT 1`, [pastor.iglesiaId])
  assert.equal(flag?.valor, '1')

  // Pero cambiar un secreto real desde una cuenta pastor sigue bloqueado.
  const cred = await putConfig({ groq_key: 'sk-test-pastor-no-deberia' })
  assert.equal(cred.status, 403)
})

test('GET /config expone url_publica (resuelta de env) sin secretos', { skip: !hasDb }, async () => {
  const r = await fetch(`${baseUrl}/config`, { headers: { Authorization: `Bearer ${pastor.token}` } })
  assert.equal(r.status, 200)
  const body = await r.json()
  assert.ok('url_publica' in body)
  assert.equal(typeof body.url_publica, 'string')
  assert.ok(!String(body.url_publica).includes('secret'))
  // Las claves de plataforma nunca viajan en el GET de un pastor.
  assert.ok(!('groq_key' in body) && !('resend_key' in body))
})

test('POST /registro/crear sin token exige nombre real de 2–80 y lo guarda recortado', { skip: !hasDb }, async () => {
  const ts = Date.now()
  const malo = await postJson('/registro/crear', {
    nombreIglesia: ' A ', nombre: 'Sync', email: `syncbad-${ts}@test.local`, password: PASS, plan: 'FREE',
  })
  assert.equal(malo.status, 400)
  assert.match(malo.body.error, /entre 2 y 80 caracteres|tra 2 e 80 caratteri/)

  const ok = await postJson('/registro/crear', {
    nombreIglesia: '  Iglesia Real Test  ', nombre: 'Sync', email: `syncok-${ts}@test.local`, password: PASS, plan: 'FREE',
  })
  assert.equal(ok.status, 200, JSON.stringify(ok.body))
  const newIglesiaId = ok.body.user?.iglesiaId
  assert.ok(newIglesiaId)
  iglesiaIds.push(newIglesiaId)
  userIds.push(ok.body.user.id)
  const row = await pg.pgOne(`SELECT "nombre" FROM "Iglesia" WHERE id=$1`, [newIglesiaId])
  assert.equal(row.nombre, 'Iglesia Real Test')
  // El nombre real tambien queda sembrado en Configuracion (el gate del
  // wizard lo usa como tieneNombre y el espejo de PUT /config lo mantiene).
  const cfgRow = await pg.pgOne(`SELECT "valor" FROM "Configuracion" WHERE "iglesiaId"=$1 AND clave='nombre_iglesia' LIMIT 1`, [newIglesiaId])
  assert.equal(cfgRow?.valor, 'Iglesia Real Test')
})

test('POST /registro/crear con token válido no exige nombre ni crea iglesia nueva', { skip: !hasDb }, async () => {
  const ts = Date.now()
  const r = await postJson('/registro/crear', {
    nombre: 'Sync', email: `synctok-${ts}@test.local`, password: PASS, plan: 'FREE',
    iglesiaToken: tokIglesia.token,
  })
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.equal(r.body.user?.iglesiaId, tokIglesia.id)
  userIds.push(r.body.user.id)
})

test('alias /auth/registro sin nombre ni token ya no inyecta el genérico (400)', { skip: !hasDb }, async () => {
  const ts = Date.now()
  const r = await postJson('/auth/registro', {
    nombre: 'Sync', email: `syncalias-${ts}@test.local`, password: PASS,
  })
  assert.equal(r.status, 400)
  assert.equal(r.body.error, 'Nombre de iglesia requerido')
})
