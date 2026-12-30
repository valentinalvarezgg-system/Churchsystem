/**
 * tests/mp-planes-cache.test.js — El catálogo de planes no debe devolver 304.
 * Antes: ETag en /mp/planes + fetch con If-None-Match → 304 → apiFetch lo
 * tomaba como error ("Error 304") y el registro quedaba sin precios.
 * Monta los routers reales sin DB (los handlers de catálogo son puros) y
 * verifica Cache-Control no-store y que un If-None-Match no produzca 304.
 *
 * Ejecutar: node --test backend/tests/mp-planes-cache.test.js
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'

// pg.js exige DATABASE_URL al importarse; el catálogo de planes no consulta la DB.
process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:1/church_test'

let server = null
let baseUrl = null

before(async () => {
  const { default: mpRouter } = await import('../src/routes/mercadopago.js')
  const { default: planRouter } = await import('../src/routes/plan.js')
  const app = express()
  // Aun con ETag activo, no-store/no-cache debe impedir el 304.
  app.set('etag', true)
  app.use('/mp', mpRouter)
  app.use('/plan', planRouter)
  server = app.listen(0)
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) {
    server.closeAllConnections?.()
    await new Promise(r => server.close(r))
  }
})

test('/mp/planes responde 200 con precios válidos y sin caché', async () => {
  const res = await fetch(`${baseUrl}/mp/planes?country=AR&lang=es`)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('cache-control') || '', /no-store/)
  const list = await res.json()
  assert.ok(Array.isArray(list) && list.length > 0)
  const free = list.find(p => p.free)
  assert.equal(free.precio, 0)
  for (const plan of list.filter(p => !p.free)) {
    assert.ok(Number.isFinite(Number(plan.precio)) && Number(plan.precio) > 0, `precio inválido en ${plan.id}`)
  }
})

test('If-None-Match no devuelve 304 en /mp/planes ni /plan/lista', async () => {
  for (const url of [
    `${baseUrl}/mp/planes?country=AR&lang=es`,
    `${baseUrl}/plan/lista?country=AR&lang=es`,
  ]) {
    const first = await fetch(url)
    assert.equal(first.status, 200)
    const etag = first.headers.get('etag')
    const second = await fetch(url, { headers: { 'If-None-Match': etag || 'W/"stale"' } })
    assert.equal(second.status, 200, `${url} devolvió ${second.status} ante If-None-Match`)
    const list = await second.json()
    assert.ok(Array.isArray(list) && list.length > 0)
  }
})
