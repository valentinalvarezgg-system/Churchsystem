#!/usr/bin/env node
/**
 * backfill-iglesia-nombre.mjs — Copia el nombre real de iglesia desde
 * Configuracion.nombre_iglesia a "Iglesia".nombre SOLO donde hoy hay un
 * genérico ('Mi Iglesia'/'Minha Igreja'/'My Church'/'') y Config tiene un
 * nombre real válido (2–80). Idempotente: tras aplicar, las filas ya no
 * matchean. Las iglesias sin nombre real en Config quedan genéricas (GodMode
 * las distingue con el tag #id) y las ya correctas no se tocan.
 *
 * Uso:
 *   node scripts/backfill-iglesia-nombre.mjs            → dry-run (solo conteos)
 *   node scripts/backfill-iglesia-nombre.mjs --apply    → escribe
 *
 * Requiere DATABASE_URL (entorno tiene prioridad sobre backend/.env).
 * Nunca imprime host ni credenciales: solo el nombre de la base.
 */

import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const requireFromBackend = createRequire(new URL('../backend/package.json', import.meta.url))
const { Pool } = requireFromBackend('pg')

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function loadEnv(envPath) {
  if (!existsSync(envPath)) return
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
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

const apply = process.argv.includes('--apply')
const url = process.env.DATABASE_URL
if (!url) {
  console.error('Falta DATABASE_URL (entorno o backend/.env). Aborto sin escribir.')
  process.exit(1)
}
let dbName = 'desconocida'
try { dbName = new URL(url).pathname.replace(/^\//, '') || dbName } catch {}

const MEASURE = `
WITH cfg AS (
  SELECT "iglesiaId", btrim(MAX(valor)) AS cfg_nombre
    FROM "Configuracion" WHERE clave = 'nombre_iglesia' GROUP BY "iglesiaId"
), clasif AS (
  SELECT i.id, coalesce(btrim(i.nombre), '') AS nombre_trim, cfg.cfg_nombre,
         (coalesce(btrim(i.nombre), '') IN ('Mi Iglesia','Minha Igreja','My Church','')) AS es_generica,
         (cfg.cfg_nombre IS NOT NULL
          AND cfg.cfg_nombre NOT IN ('Mi Iglesia','Minha Igreja','My Church','')
          AND length(cfg.cfg_nombre) BETWEEN 2 AND 80) AS cfg_real_valida
    FROM "Iglesia" i LEFT JOIN cfg ON cfg."iglesiaId" = i.id
   WHERE i."deletedAt" IS NULL
)
SELECT count(*) AS total,
  count(*) FILTER (WHERE es_generica AND cfg_real_valida) AS pob_a_copiar,
  count(*) FILTER (WHERE es_generica AND NOT cfg_real_valida) AS pob_b_queda_generica,
  count(*) FILTER (WHERE NOT es_generica) AS pob_c_no_tocar,
  count(*) FILTER (WHERE nombre_trim = '') AS vacios,
  count(*) FILTER (WHERE nombre_trim = '' AND NOT cfg_real_valida) AS vacios_sin_config,
  count(*) FILTER (WHERE NOT es_generica AND cfg_real_valida
                     AND lower(cfg_nombre) <> lower(nombre_trim)) AS mismatch_solo_info
FROM clasif`

const UPDATE = `
UPDATE "Iglesia" i
   SET "nombre" = cfg.cfg_nombre, "updatedAt" = CURRENT_TIMESTAMP
  FROM (SELECT "iglesiaId", btrim(MAX(valor)) AS cfg_nombre
          FROM "Configuracion" WHERE clave = 'nombre_iglesia' GROUP BY "iglesiaId") cfg
 WHERE cfg."iglesiaId" = i.id
   AND i."deletedAt" IS NULL
   AND coalesce(btrim(i.nombre), '') IN ('Mi Iglesia', 'Minha Igreja', 'My Church', '')
   AND cfg.cfg_nombre NOT IN ('Mi Iglesia', 'Minha Igreja', 'My Church', '')
   AND length(cfg.cfg_nombre) BETWEEN 2 AND 80`

const pool = new Pool({ connectionString: url })
try {
  console.log(`DB: ${dbName} | modo: ${apply ? 'APPLY' : 'dry-run (sin flag --apply no escribe)'}`)
  const antes = (await pool.query(MEASURE)).rows[0]
  console.log('Antes:', JSON.stringify(antes))
  if (apply) {
    const r = await pool.query(UPDATE)
    console.log(`Filas actualizadas: ${r.rowCount}`)
    const despues = (await pool.query(MEASURE)).rows[0]
    console.log('Después:', JSON.stringify(despues))
    if (Number(despues.pob_a_copiar) !== 0) {
      console.error('AVISO: pob_a_copiar no quedó en 0 tras aplicar.')
      process.exitCode = 2
    }
  } else {
    console.log(`Dry-run: se copiarían ${antes.pob_a_copiar} iglesias. Nada escrito.`)
  }
} finally {
  await pool.end()
}
