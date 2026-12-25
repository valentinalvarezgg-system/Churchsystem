import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  EMAIL_REGEX, CODIGO_REGEX, isValidEmail, isValidCodigoVerificacion, cleanEmail,
} from '../src/lib/validation.js'

test('email regex accetta indirizzi validi', () => {
  for (const email of ['a@b.c', 'nome.cognome@dominio.es', 'x+1@y.org', 'PASTOR@IGLESIA.COM.AR']) {
    assert.ok(EMAIL_REGEX.test(email), `accetta ${email}`)
    assert.ok(isValidEmail(email), `isValidEmail(${email})`)
  }
})

test('email regex rifiuta indirizzi non validi', () => {
  for (const email of ['', 'nouser@', '@dominio.com', 'a b@c.d', 'dominio.com', 'a@b']) {
    assert.ok(!EMAIL_REGEX.test(email), `rifiuta ${email}`)
    assert.ok(!isValidEmail(email), `isValidEmail rifiuta ${email}`)
  }
})

test('cleanEmail normalizza minuscolo e trim', () => {
  assert.equal(cleanEmail('  Esempio@Dominio.COM  '), 'esempio@dominio.com')
  assert.equal(cleanEmail(''), '')
})

test('codice di verifica accetta solo esattamente 6 cifre', () => {
  assert.ok(CODIGO_REGEX.test('123456'))
  assert.ok(CODIGO_REGEX.test('000000'))
  assert.ok(CODIGO_REGEX.test('999999'))
  assert.ok(isValidCodigoVerificacion('123456'))
  assert.ok(isValidCodigoVerificacion('000000'))

  assert.ok(!CODIGO_REGEX.test('12345'), '5 cifre rifiutate')
  assert.ok(!CODIGO_REGEX.test('1234567'), '7 cifre rifiutate')
  assert.ok(!CODIGO_REGEX.test('abcdef'), 'lettere rifiutate')
  assert.ok(!CODIGO_REGEX.test('12a456'), 'misto rifiutato')
  assert.ok(!isValidCodigoVerificacion('12345'))
  assert.ok(!isValidCodigoVerificacion('abcdef'))
})
