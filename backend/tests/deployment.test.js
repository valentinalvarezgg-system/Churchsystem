/**
 * Regression checks for Render readiness and CORS configuration.
 * Run with: node --test backend/tests/*.test.js
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '../..')
const renderHost = 'church-system-s7hp.onrender.com'

function readRootFile(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8')
}

test('Render Blueprint permite el hostname real del servicio para CORS', () => {
  const yaml = readRootFile('render.yaml')
  assert.ok(yaml.includes(`https://${renderHost}`), 'ALLOWED_ORIGINS debe incluir el hostname real de Render')
})

test('runtime CORS permite el hostname real del servicio Render', () => {
  const server = readRootFile('backend/src/server.js')
  assert.ok(server.includes(`'https://${renderHost}'`), 'allowedOrigins debe incluir el hostname real')
  assert.ok(server.includes("error.code = 'CORS_ORIGIN_REJECTED'"), 'CORS debe clasificar el rechazo')
  const security = readRootFile('backend/src/middlewares/security.js')
  assert.ok(security.includes("err.code === 'CORS_ORIGIN_REJECTED'"), 'el rechazo debe responder con el caso CORS')
  assert.ok(security.includes("res.status(403).json({ error: 'Origen no permitido por CORS' })"), 'origen rechazado debe devolver 403, no 500')
})

test('diagnósticos Render usan el hostname real por defecto', () => {
  for (const file of [
    'scripts/diagnose-render-candidate.mjs',
    'scripts/verify-prod.mjs',
    'scripts/preflight-render-cutover.mjs',
  ]) {
    assert.ok(readRootFile(file).includes(`https://${renderHost}`), `${file} debe usar el hostname actual`)
  }
})
