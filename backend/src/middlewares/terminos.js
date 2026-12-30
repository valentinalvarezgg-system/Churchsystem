import { pgExec, pgOne } from '../lib/pg.js'
import { getTerminosDef } from '../lib/terminos.js'

let schemaPromise = null
export function ensureTerminosSchema() {
  if (!schemaPromise) {
    schemaPromise = pgExec(`
      CREATE TABLE IF NOT EXISTS aceptacion_terminos (
        id SERIAL PRIMARY KEY,
        "iglesiaId" INTEGER NOT NULL,
        modulo TEXT NOT NULL,
        version TEXT NOT NULL,
        "userId" INTEGER,
        ip TEXT,
        "createdAt" TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE ("iglesiaId", modulo, version)
      )
    `).catch(e => { schemaPromise = null; throw e })
  }
  return schemaPromise
}

export async function terminosAceptados(iglesiaId, modulo, pais = 'AR') {
  const def = getTerminosDef(modulo, pais)
  if (!def) return false
  await ensureTerminosSchema()
  const row = await pgOne(
    'SELECT version FROM aceptacion_terminos WHERE "iglesiaId"=$1 AND modulo=$2 ORDER BY "createdAt" DESC LIMIT 1',
    [iglesiaId, modulo]
  )
  return row?.version === def.version
}

// Gate de módulos sensibles: sin aceptación vigente de la versión actual
// de los términos, la API responde 403 TERMINOS_PENDIENTES.
export function requireTerminos(modulo) {
  return async (req, res, next) => {
    try {
      const iglesiaId = Number(req.user?.iglesiaId || 0)
      if (!iglesiaId) return res.status(400).json({ error: 'Tenant inválido' })
      const def = getTerminosDef(modulo, req.user?.pais)
      if (!def || !(await terminosAceptados(iglesiaId, modulo, req.user?.pais))) {
        return res.status(403).json({
          error: 'Términos del módulo no aceptados',
          code: 'TERMINOS_PENDIENTES',
          modulo,
          version: def?.version,
        })
      }
      next()
    } catch (e) {
      next(e)
    }
  }
}
