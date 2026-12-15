#!/usr/bin/env node
/**
 * make-superadmin.mjs — Activa el acceso GodMode (superadmin) para un email.
 *
 * Uso:
 *   node scripts/make-superadmin.mjs <email>            → promueve un usuario existente
 *   node scripts/make-superadmin.mjs <email> --create   → crea la cuenta owner dedicada
 *
 * Qué hace:
 *   1. Busca el usuario por email en la DB.
 *   2. Setea es_superadmin = true y rol = 'GODMODE'.
 *   3. El usuario puede ingresar desde /vault-login con sus credenciales.
 *   Con --create (email inexistente) crea la cuenta en GODMODE-ROOT sin tocar
 *   ninguna cuenta pastoral; la password se pide por prompt oculto (TTY) o
 *   OWNER_PASSWORD en el entorno — nunca por argv. Si el email ya existe,
 *   --create aborta sin cambios (la password jamás se sobrescribe).
 *   Ojo: promover mueve al usuario a GODMODE-ROOT (pierde su iglesia habitual).
 *
 * Prerrequisitos:
 *   - DATABASE_URL en backend/.env (o en el entorno actual).
 *   - El email debe pertenecer a un usuario existente en "User".
 */

import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const requireFromBackend = createRequire(new URL('../backend/package.json', import.meta.url))
const bcrypt = requireFromBackend('bcryptjs')
const { Pool } = requireFromBackend('pg')

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

// ── Cargar .env del backend manualmente ─────────────────────────────────────
function loadEnv(envPath) {
  if (!existsSync(envPath)) return
  const lines = readFileSync(envPath, 'utf8').split('\n')
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    const key = trimmed.slice(0, idx).trim()
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '')
    if (key && !process.env[key]) process.env[key] = val
  }
}

loadEnv(path.join(ROOT, 'backend', '.env'))
loadEnv(path.join(ROOT, '.env'))

const createFlag = process.argv.includes('--create')
const email = (process.argv.find(a => a.includes('@')) || '').trim().toLowerCase()
if (!email || !email.includes('@')) {
  console.error('Uso: node scripts/make-superadmin.mjs <email> [--create]')
  process.exit(1)
}

// Password oculta por TTY (nunca argv: queda en `ps`/historial). Alternativa:
// OWNER_PASSWORD en el entorno (fuera de git).
function promptPassword() {
  if (!process.stdin.isTTY) {
    return Promise.reject(new Error('Sin TTY interactivo: seteá OWNER_PASSWORD en el entorno.'))
  }
  process.stdout.write('Password del owner (oculta): ')
  return new Promise((resolve) => {
    let out = ''
    const cleanup = () => {
      process.stdin.setRawMode(false)
      process.stdin.pause()
      process.stdin.removeListener('data', onData)
      process.stdout.write('\n')
    }
    const onData = (buf) => {
      const s = buf.toString()
      if (s.includes('\r') || s.includes('\n')) { cleanup(); resolve(out) }
      else if (s === '\x03') { cleanup(); process.exit(130) }
      else if (s === '\x7f' || s === '\b') { out = out.slice(0, -1) }
      else { out += s }
    }
    process.stdin.setRawMode(true)
    process.stdin.resume()
    process.stdin.on('data', onData)
  })
}

const DATABASE_URL = process.env.DATABASE_URL
if (!DATABASE_URL) {
  console.error('Error: DATABASE_URL no está configurado.')
  console.error('Agregalo en backend/.env o pasalo como variable de entorno.')
  process.exit(1)
}

// ── SSL ──────────────────────────────────────────────────────────────────────
const CA_PATHS = [
  '/etc/ssl/cert.pem',
  '/etc/ssl/certs/ca-certificates.crt',
  '/etc/pki/tls/certs/ca-bundle.crt',
]
let sslConfig = { rejectUnauthorized: false }
for (const p of CA_PATHS) {
  if (existsSync(p)) {
    try { sslConfig = { rejectUnauthorized: true, ca: readFileSync(p, 'utf8') }; break }
    catch { /* siguiente */ }
  }
}

function cleanUrl(raw) {
  try { const u = new URL(raw); u.searchParams.delete('sslmode'); return u.toString() }
  catch { return raw }
}

// Localhost sin SSL (mismo criterio que backend/src/lib/pg.js): el Postgres
// local no soporta conexiones SSL y forzarlas rompe el script.
const isLocalhost = /localhost|127\.0\.0\.1/.test(DATABASE_URL)
const pool = new Pool({ connectionString: cleanUrl(DATABASE_URL), ssl: isLocalhost ? false : sslConfig })

async function run() {
  const client = await pool.connect()
  try {
    // Asegurarse de que la columna existe
    await client.query(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "es_superadmin" BOOLEAN NOT NULL DEFAULT false`)

    // Buscar usuario
    const { rows } = await client.query(
      'SELECT id, email, nombre, rol, "activo", "deletedAt" FROM "User" WHERE lower(email) = $1 LIMIT 1',
      [email]
    )
    const user = rows[0]

    // Crear/asegurar rol GODMODE
    await client.query(
      `INSERT INTO "Rol" ("codigo","nombre","createdAt","updatedAt")
       VALUES ('GODMODE','GodMode',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
       ON CONFLICT ("codigo") DO UPDATE SET "updatedAt"=CURRENT_TIMESTAMP`
    )
    const { rows: roleRows } = await client.query(
      'SELECT id FROM "Rol" WHERE "codigo"=\'GODMODE\' LIMIT 1'
    )
    const roleId = roleRows[0]?.id

    // Crear/asegurar iglesia GODMODE-ROOT
    await client.query(
      `INSERT INTO "Iglesia" ("nombre","token","createdAt","updatedAt")
       VALUES ('GodMode','GODMODE-ROOT',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
       ON CONFLICT ("token") DO UPDATE SET "updatedAt"=CURRENT_TIMESTAMP`
    )
    const { rows: igRows } = await client.query(
      'SELECT id FROM "Iglesia" WHERE "token"=\'GODMODE-ROOT\' LIMIT 1'
    )
    const iglesiaId = igRows[0]?.id

    if (!user) {
      if (!createFlag) {
        console.error(`\n✗ No se encontró ningún usuario con email: ${email}`)
        console.error('  Verificá que el email esté registrado, o creá la cuenta dedicada con --create.')
        process.exit(1)
      }
      const password = process.env.OWNER_PASSWORD || await promptPassword()
      if (!password || password.length < 8) {
        console.error('\n✗ La password del owner necesita al menos 8 caracteres.')
        process.exit(1)
      }
      const hash = await bcrypt.hash(password, 12)
      const { rows: created } = await client.query(
        `INSERT INTO "User"
           ("nombre","email","password","rol","activo","emailVerificado","plan","iglesiaId","rolId","pais","divisa","idioma","es_superadmin","createdAt","updatedAt")
         VALUES ('GodMode Owner',$1,$2,'GODMODE',true,true,'GODMODE',$3,$4,'AR','ARS','es',true,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
         RETURNING id`,
        [email, hash, iglesiaId, roleId]
      )
      console.log(`\n✓ Cuenta owner creada correctamente`)
      console.log(`  Email:  ${email}`)
      console.log(`  User id: ${created[0].id} · rol GODMODE · iglesia GODMODE-ROOT`)
      console.log(`  Ingresá desde: /vault-login (puerta única; /auth/login la rechaza a propósito)`)
      return
    }

    if (createFlag) {
      console.error(`\n✗ El email ${email} ya existe (id=${user.id}). --create solo crea cuentas nuevas;`)
      console.error('  sin tocar nada: para promoverla corré sin --create (la password no se modifica).')
      process.exit(1)
    }

    if (user.deletedAt) {
      console.error(`\n✗ El usuario ${email} está eliminado (deletedAt=${user.deletedAt}).`)
      process.exit(1)
    }

    if (!user.activo) {
      console.warn(`\n⚠ El usuario ${email} está inactivo. Activándolo también...`)
    }

    // Aplicar cambios
    await client.query(
      `UPDATE "User"
          SET "es_superadmin"=true,
              "rol"='GODMODE',
              "plan"='GODMODE',
              "activo"=true,
              "rolId"=$1,
              "iglesiaId"=$2,
              "updatedAt"=CURRENT_TIMESTAMP
        WHERE "id"=$3`,
      [roleId, iglesiaId, user.id]
    )

    console.log(`\n✓ Superadmin activado correctamente`)
    console.log(`  Email:  ${user.email}`)
    console.log(`  Nombre: ${user.nombre}`)
    console.log(`  Rol anterior: ${user.rol} → GODMODE`)
    console.log(`  es_superadmin: false → true`)
    console.log(`\n  Podés ingresar ahora desde: /vault-login (con tu contraseña normal)`)
  } finally {
    client.release()
    await pool.end()
  }
}

run().catch(err => {
  console.error('\n✗ Error:', err.message)
  process.exit(1)
})
