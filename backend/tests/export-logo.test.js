/**
 * tests/export-logo.test.js — El logo configurado (configuracion.logo_url)
 * aparece en los exports imprimibles (HTML de /pdf y de /reporte), y un
 * logo no descargable nunca rompe el PDF real (?format=pdf): cae a texto.
 * Monta el router real de export contra DB real (en CI: Postgres efímero
 * con el fixture compartido). Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/export-logo.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import jwt from 'jsonwebtoken'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'

const LOGO_DATA = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII='

let server = null
let baseUrl = null
let pg = null
let iglesiaId = null
let userId = null
let personaId = null
let token = null

before(async () => {
  if (!hasDb) return
  pg = await import('../src/lib/pg.js')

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
      id SERIAL PRIMARY KEY, nombre TEXT, email TEXT UNIQUE, password TEXT, rol TEXT,
      activo BOOLEAN DEFAULT true, "emailVerificado" BOOLEAN DEFAULT true, plan TEXT,
      expira TIMESTAMPTZ, "iglesiaId" INTEGER, "rolId" INTEGER NOT NULL DEFAULT 1,
      pais TEXT, divisa TEXT, idioma TEXT, es_superadmin BOOLEAN DEFAULT false,
      apellido TEXT, "cultoDia" TEXT, "cultoTurno" INTEGER,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."Grupo" (
      id SERIAL PRIMARY KEY, nombre TEXT, "iglesiaId" INTEGER,
      "deletedAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public."Configuracion" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, clave TEXT, valor TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "updatedAt" TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE ("iglesiaId", clave)
    );
    CREATE TABLE IF NOT EXISTS public."Seguimiento" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, "personaId" INTEGER, tipo TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW(), "deletedAt" TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS public."Finanza" (
      id SERIAL PRIMARY KEY, "iglesiaId" INTEGER, tipo TEXT, monto NUMERIC DEFAULT 0,
      fecha TEXT, "deletedAt" TIMESTAMPTZ
    );
    ALTER TABLE public."Persona" ADD COLUMN IF NOT EXISTS "grupoId" INTEGER;
    ALTER TABLE public."Persona" ADD COLUMN IF NOT EXISTS "asignadoAUserId" INTEGER;
  `)
  await pool.end()

  const ts = Date.now()
  const ig = await pg.pgOne(`INSERT INTO "Iglesia" (nombre, token, "updatedAt") VALUES ('Export Logo',$1,NOW()) RETURNING id`, [`LOGO-${ts}`])
  iglesiaId = ig.id
  const u = await pg.pgOne(
    `INSERT INTO "User" ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","createdAt","updatedAt")
     VALUES ('Export Test',$1,'x','PASTOR_GENERAL',true,true,'PRO',$2,1,'AR','ARS','es',NOW(),NOW()) RETURNING id`,
    [`exportlogo-${ts}@test.local`, iglesiaId]
  )
  userId = u.id
  token = jwt.sign(
    { id: u.id, email: `exportlogo-${ts}@test.local`, rol: 'PASTOR_GENERAL', nombre: 'Export Test', plan: 'PRO', iglesiaId },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  )
  const per = await pg.pgOne(
    `INSERT INTO "Persona" ("iglesiaId", nombre, apellido, telefono, estado, "updatedAt")
     VALUES ($1,'Ana','Perez','1100000000','ACTIVO',NOW()) RETURNING id`,
    [iglesiaId]
  )
  personaId = per.id
  for (const [clave, valor] of [['nombre_iglesia', 'Iglesia Logo'], ['logo_url', LOGO_DATA]]) {
    // Delete+insert (no ON CONFLICT): en la suite compartida otra prueba
    // puede haber creado Configuracion sin el unique (iglesiaId, clave).
    await pg.pgExec(`DELETE FROM "Configuracion" WHERE "iglesiaId"=$1 AND clave=$2`, [iglesiaId, clave])
    await pg.pgExec(
      `INSERT INTO "Configuracion" ("iglesiaId", clave, valor) VALUES ($1,$2,$3)`,
      [iglesiaId, clave, valor]
    )
  }

  const express = (await import('express')).default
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
  const { default: exportRouter } = await import('../src/routes/export.js')
  const app = express()
  app.use(express.json())
  app.use('/export', exportRouter)
  app.use((err, _req, res, _next) => res.status(500).json({ error: err.message }))
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg && iglesiaId) {
    await pg.pgExec(`DELETE FROM "Configuracion" WHERE "iglesiaId"=$1`, [iglesiaId]).catch(() => {})
    if (personaId) await pg.pgExec(`DELETE FROM "Persona" WHERE id=$1`, [personaId]).catch(() => {})
    if (userId) await pg.pgExec(`DELETE FROM "User" WHERE id=$1`, [userId]).catch(() => {})
    await pg.pgExec(`DELETE FROM "Iglesia" WHERE id=$1`, [iglesiaId]).catch(() => {})
  }
})

const H = () => ({ Authorization: `Bearer ${token}` })

test('exports HTML imprimibles incluyen el logo configurado', { skip: !hasDb }, async () => {
  const pdfPrint = await fetch(`${baseUrl}/export/pdf/membresia`, { headers: H() })
  assert.equal(pdfPrint.status, 200, await pdfPrint.clone().text())
  assert.ok((await pdfPrint.text()).includes(LOGO_DATA), 'logo en /export/pdf HTML')

  const reporte = await fetch(`${baseUrl}/export/reporte/semanal`, { headers: H() })
  assert.equal(reporte.status, 200, await reporte.clone().text())
  assert.ok((await reporte.text()).includes(LOGO_DATA), 'logo en /export/reporte HTML')
})

test('PDF real no se rompe con logo data: (fallback a texto)', { skip: !hasDb }, async () => {
  const res = await fetch(`${baseUrl}/export/reporte/semanal?format=pdf`, { headers: H() })
  assert.equal(res.status, 200, await res.clone().text())
  assert.match(res.headers.get('content-type') || '', /application\/pdf/)
  const firstBytes = await res.arrayBuffer()
  assert.equal(Buffer.from(firstBytes.slice(0, 4)).toString(), '%PDF')
})
