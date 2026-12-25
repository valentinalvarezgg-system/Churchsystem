import { test } from 'node:test'
import assert from 'node:assert/strict'

const hasDb = Boolean(process.env.DATABASE_URL)

// pg.js legge DATABASE_URL a livello di modulo e throw se manca: senza DB
// l'intero file si salta (come già accade per auth-http.test.js).
let pgMod = null
if (hasDb) {
  pgMod = (await import('../src/lib/pg.js'))
}

test('pgOne / pgMany / pgExec sono esportati come funzioni', { skip: !hasDb }, async () => {
  assert.equal(typeof pgMod.pgOne, 'function')
  assert.equal(typeof pgMod.pgMany, 'function')
  assert.equal(typeof pgMod.pgExec, 'function')
})

test('pgOne esegue una query con placeholder $1 e restituisce la prima riga', { skip: !hasDb }, async () => {
  const row = await pgMod.pgOne('SELECT $1::text AS val', ['ciao'])
  assert.equal(row.val, 'ciao')
})

test('pgMany esegue una query con placeholder $1 e restituisce tutte le righe', { skip: !hasDb }, async () => {
  const rows = await pgMod.pgMany('SELECT $1::int AS n UNION ALL SELECT $2::int', [1, 2])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].n, 1)
  assert.equal(rows[1].n, 2)
})

test('pgExec esegue una query con placeholder $1 e restituisce rowCount', { skip: !hasDb }, async () => {
  const res = await pgMod.pgExec('SELECT $1::text AS x', ['prova'])
  assert.equal(res.rowCount, 1)
})
