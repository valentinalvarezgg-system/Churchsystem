/**
 * tests/e2e-critical-flows.test.js — E2E de los flujos críticos de auth.
 * Monta /auth, /registro y /verificacion sobre Express en puerto efímero contra
 * DB real (Neon o Postgres local). Cubre: registro, verificación de email,
 * login, forgot-password y acceso protegido (401 sin token / 200 con token).
 * Requiere DATABASE_URL; sin ella se saltea.
 *
 * Ejecutar: node --test backend/tests/e2e-critical-flows.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'

const hasDb = Boolean(process.env.DATABASE_URL)
process.env.JWT_SECRET ||= 'test-jwt-secret-e2e-01234567890abcdef'

let server = null
let baseUrl = null
let pg = null
const ts = Date.now()
let counter = 0
function uniqueEmail(domain = 'test.local') {
  return `e2e-${ts}-${counter++}@${domain}`
}

async function seedIglesia(pg, nombre) {
  return pg.pgOne(
    'INSERT INTO "Iglesia" (nombre, token, "createdAt", "updatedAt") VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) RETURNING id, nombre',
    [nombre, `E2E-${ts}-${counter}`]
  )
}

async function seedUser(pg, iglesiaId, email, password, rol = 'PASTOR_GENERAL', emailVerificado = false) {
  const hash = await bcrypt.hash(password, 10)
  const role = await pg.pgOne(
    `INSERT INTO "Rol" ("codigo","nombre","createdAt","updatedAt")
     VALUES ($1,$2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
     ON CONFLICT ("codigo") DO UPDATE SET "updatedAt"=CURRENT_TIMESTAMP
     RETURNING id`,
    [rol, rol.replace(/_/g, ' ')]
  )
  return pg.pgOne(
    `INSERT INTO "User"
      ("email","password","nombre","apellido","activo","emailVerificado","iglesiaId","rolId","createdAt","updatedAt","rol","plan","pais","divisa","idioma")
     VALUES ($1,$2,'E2E Test','',true,$3,$4,$5,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,$6,'STARTER','AR','ARS','es')
     RETURNING id, email, "emailVerificado", "iglesiaId"`,
    [email, hash, emailVerificado, iglesiaId, role.id, rol]
  )
}

before(async () => {
  if (!hasDb) return
  pg = await import('../src/lib/pg.js')

  const express = (await import('express')).default
  const { default: authRouter } = await import('../src/routes/auth.js')
  const { default: registroRouter } = await import('../src/routes/registro.js')
  const { default: verificacionRouter } = await import('../src/routes/verificacion.js')

  const app = express()
  app.use(express.json())
  app.use('/auth', authRouter)
  app.use('/registro', registroRouter)
  app.use('/verificacion', verificacionRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
  if (pg) {
    try {
      await pg.pgExec(`DELETE FROM "User" WHERE email LIKE 'e2e-${ts}-%@test.local'`)
      await pg.pgExec(`DELETE FROM "Iglesia" WHERE token LIKE 'E2E-${ts}-%'`)
    } catch {}
  }
})

test('registro: POST /registro/crear → 200, verificationEmailSent, usuario en DB', { skip: !hasDb }, async () => {
  const email = uniqueEmail()
  const iglesia = await seedIglesia(pg, `Iglesia E2E Registro ${ts}`)
  const res = await fetch(`${baseUrl}/registro/crear`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nombreIglesia: iglesia.nombre,
      nombre: 'E2E',
      apellido: 'Registro',
      email,
      password: 'E2eRegistro123!',
      plan: 'STARTER',
      pais: 'AR',
      divisa: 'ARS',
      idioma: 'es',
    }),
  })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.ok(body.ok, 'registro ok')
  assert.ok(typeof body.verificationEmailSent === 'boolean', 'verificationEmailSent presente')
  assert.ok(body.token, 'token de acceso devuelto')
  assert.ok(body.refreshToken, 'refresh token devuelto')

  const user = await pg.pgOne('SELECT id, email, "emailVerificado" FROM "User" WHERE lower("email")=lower($1) LIMIT 1', [email])
  assert.ok(user, 'usuario creado en DB')
  assert.equal(user.email, email)
  assert.equal(user.emailVerificado, false)

  await pg.pgExec('DELETE FROM sesiones_auth WHERE usuario_id=$1', [user.id]).catch(() => {})
})

test('verificacion email: POST /verificacion/verificar → 200, emailVerificado=true', { skip: !hasDb }, async () => {
  const email = uniqueEmail()
  const password = 'E2eVerifica123!'
  const iglesia = await seedIglesia(pg, `Iglesia E2E Verifica ${ts}`)
  const user = await seedUser(pg, iglesia.id, email, password, 'PASTOR_GENERAL', false)

  const codigo = '123456'
  const expira = new Date(Date.now() + 15 * 60 * 1000).toISOString()
  await pg.pgExec(
    'UPDATE "User" SET "codigoVerif"=$1, "codigoExpira"=$2, "codigoContexto"=$3, "updatedAt"=CURRENT_TIMESTAMP WHERE "id"=$4',
    [codigo, expira, 'EMAIL_VERIFY', user.id]
  )

  const res = await fetch(`${baseUrl}/verificacion/verificar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, codigo }),
  })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.ok(body.ok, 'verificación ok')

  const updated = await pg.pgOne('SELECT "emailVerificado" FROM "User" WHERE "id"=$1', [user.id])
  assert.equal(updated.emailVerificado, true)

  await pg.pgExec('DELETE FROM sesiones_auth WHERE usuario_id=$1', [user.id]).catch(() => {})
})

test('login: POST /auth/login → 200, token y cookie de refresh', { skip: !hasDb }, async () => {
  const email = uniqueEmail()
  const password = 'E2eLogin123!'
  const iglesia = await seedIglesia(pg, `Iglesia E2E Login ${ts}`)
  const user = await seedUser(pg, iglesia.id, email, password, 'PASTOR_GENERAL', true)

  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, rememberMe: true }),
  })
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.ok(body.token, 'token de acceso')
  assert.ok(body.refreshToken, 'refresh token')
  assert.ok(body.expiresIn, 'expiración')

  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie().join('; ') : (res.headers.get('set-cookie') || '')
  const m = setCookie.match(/church_refresh=([^;]+)/)
  assert.ok(m, 'cookie church_refresh presente')

  await pg.pgExec('DELETE FROM sesiones_auth WHERE usuario_id=$1', [user.id]).catch(() => {})
})

test('reset password: POST /auth/forgot-password → 200 (respuesta neutra, no revela si existe)', { skip: !hasDb }, async () => {
  const emailExistente = uniqueEmail()
  const emailInexistente = `noexiste-${ts}@test.local`

  const iglesia = await seedIglesia(pg, `Iglesia E2E Reset ${ts}`)
  await seedUser(pg, iglesia.id, emailExistente, 'E2eReset123!', 'PASTOR_GENERAL', true)

  const r1 = await fetch(`${baseUrl}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: emailExistente }),
  })
  assert.equal(r1.status, 200)
  const b1 = await r1.json()
  assert.equal(b1.ok, true)

  const r2 = await fetch(`${baseUrl}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: emailInexistente }),
  })
  assert.equal(r2.status, 200)
  const b2 = await r2.json()
  assert.equal(b2.ok, true)
})

test('acceso protegido: GET /auth/me sin token → 401; con token válido → 200', { skip: !hasDb }, async () => {
  const email = uniqueEmail()
  const password = 'E2eProtected123!'
  const iglesia = await seedIglesia(pg, `Iglesia E2E Protected ${ts}`)
  const user = await seedUser(pg, iglesia.id, email, password, 'PASTOR_GENERAL', true)

  const sinToken = await fetch(`${baseUrl}/auth/me`)
  assert.equal(sinToken.status, 401)

  const login = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  assert.equal(login.status, 200)
  const { token } = await login.json()

  const conToken = await fetch(`${baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  assert.equal(conToken.status, 200)
  const me = await conToken.json()
  assert.equal(me.email, email)

  await pg.pgExec('DELETE FROM sesiones_auth WHERE usuario_id=$1', [user.id]).catch(() => {})
})
