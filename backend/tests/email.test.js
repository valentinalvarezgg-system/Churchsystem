/**
 * tests/email.test.js — sendSystemEmail senza dipendere da Resend reale.
 *
 * Caso coperto dal requisito: senza RESEND_API_KEY in produzione
 * sendSystemEmail deve restituire { skipped: true }.
 * Non richiede DATABASE_URL: non tocca il database.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

// Senza API key e in produzione → skipped
delete process.env.RESEND_API_KEY
process.env.NODE_ENV = 'production'

const {
  sendSystemEmail, isEmailConfigured,
} = await import('../src/lib/email.js')

test('sendSystemEmail restituisce { skipped: true } senza RESEND_API_KEY in produzione', async () => {
  const result = await sendSystemEmail({
    to: 'pastor@iglesia.com.ar',
    subject: 'Verificá tu cuenta',
    html: '<p>Código: 123456</p>',
    text: 'Código: 123456',
  })
  assert.equal(result.skipped, true)
})

test('isEmailConfigured è false senza RESEND_API_KEY', () => {
  assert.equal(isEmailConfigured(), false)
})

test('sendSystemEmail restituisce { skipped: true, reason: missing_to } senza destinatario', async () => {
  const result = await sendSystemEmail({
    to: '',
    subject: 's',
    html: '<b>x</b>',
    text: 'x',
  })
  assert.equal(result.skipped, true)
  assert.equal(result.reason, 'missing_to')
})
