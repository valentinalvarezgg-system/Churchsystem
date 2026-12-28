/**
 * tests/mensajes-provider-error.test.js — El error del proveedor de mensajería
 * nunca llega crudo al cliente (un 502 HTML del gateway se filtraba como
 * SyntaxError y terminaba en la UI y en "Mensaje".error). Helper puro,
 * sin DB ni red: solo se importa el mapper.
 *
 * Ejecutar: node --test backend/tests/mensajes-provider-error.test.js
 */

import { test, before } from 'node:test'
import assert from 'node:assert/strict'

// lib/pg.js exige DATABASE_URL al importarse (el router lo importa): dummy local.
process.env.DATABASE_URL ||= 'postgres://postgres@127.0.0.1:1/nope'
process.env.JWT_SECRET ||= 'test-jwt-secret-fase3-0123456789'

let mensajeErrorProveedor = null
before(async () => {
  ;({ mensajeErrorProveedor } = await import('../src/routes/mensajes.js'))
})

test('proveedor no configurado → mensaje propio por canal', () => {
  const wa = mensajeErrorProveedor(new Error('Twilio no configurado'), 'WHATSAPP')
  assert.match(wa, /WhatsApp no está conectado/)
  const em = mensajeErrorProveedor(new Error('Resend not configured'), 'EMAIL')
  assert.match(em, /El email no está configurado/)
})

test('502 HTML del gateway → genérico, jamás HTML en el mensaje', () => {
  const html502 = new SyntaxError('Unexpected token \'<!DOCTYPE html>"...is not valid JSON')
  const conHtml = new Error('<!DOCTYPE html><html><head><title>502: Bad gateway</title></head>')
  for (const e of [html502, conHtml]) {
    const m = mensajeErrorProveedor(e, 'WHATSAPP')
    assert.match(m, /El proveedor no respondió/)
    assert.ok(!m.includes('<'), 'el mensaje nunca debe contener HTML: ' + m)
  }
})

test('fallo de red genérico → genérico sin detalles crudos', () => {
  const m = mensajeErrorProveedor(new TypeError('fetch failed'), 'WHATSAPP')
  assert.equal(m, 'El proveedor no respondió. Intentá de nuevo en unos minutos.')
  assert.ok(!m.includes('<'))
})

test('límite de WhatsApp del plan → mensaje propio, no genérico', () => {
  const msg = 'Alcanzaste el límite mensual de WhatsApp de tu plan (100 mensajes). Mejorá tu plan para seguir enviando.'
  const err = Object.assign(new Error(msg), { code: 'WHATSAPP_QUOTA' })
  assert.equal(mensajeErrorProveedor(err, 'WHATSAPP'), msg)
})
