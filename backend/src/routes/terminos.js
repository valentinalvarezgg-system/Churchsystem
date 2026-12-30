import { Router } from 'express'
import { pgExec } from '../lib/pg.js'
import { requireAuth, requireRol } from '../middlewares/auth.js'
import { TERMINOS, getTerminosDef } from '../lib/terminos.js'
import { ensureTerminosSchema, terminosAceptados } from '../middlewares/terminos.js'

const router = Router()
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

function moduloValido(req, res) {
  const modulo = String(req.query.modulo || req.body?.modulo || '').trim()
  if (!TERMINOS[modulo]) {
    res.status(400).json({ error: 'Módulo inválido' })
    return null
  }
  return modulo
}

// GET /terminos/estado?modulo=finanzas|oracion — estado + texto vigente.
router.get('/estado', requireAuth, wrap(async (req, res) => {
  const modulo = moduloValido(req, res)
  if (!modulo) return
  const def = getTerminosDef(modulo, req.user.pais)
  const aceptado = await terminosAceptados(Number(req.user.iglesiaId), modulo, req.user.pais)
  return res.json({ modulo, version: def.version, titulo: def.titulo, secciones: def.secciones, aceptado })
}))

// POST /terminos/aceptar {modulo} — solo PASTOR_GENERAL, en nombre de la iglesia.
router.post('/aceptar', requireAuth, requireRol('PASTOR_GENERAL'), wrap(async (req, res) => {
  const modulo = moduloValido(req, res)
  if (!modulo) return
  const def = getTerminosDef(modulo, req.user.pais)
  await ensureTerminosSchema()
  await pgExec(
    `INSERT INTO aceptacion_terminos ("iglesiaId", modulo, version, "userId", ip, "createdAt")
     VALUES ($1,$2,$3,$4,$5,NOW())
     ON CONFLICT ("iglesiaId", modulo, version)
     DO UPDATE SET "userId"=EXCLUDED."userId", ip=EXCLUDED.ip`,
    [Number(req.user.iglesiaId), modulo, def.version, Number(req.user.id), String(req.ip || '')]
  )
  return res.json({ ok: true, modulo, version: def.version })
}))

export default router
