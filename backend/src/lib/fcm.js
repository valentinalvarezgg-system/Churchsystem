import crypto from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import logger from './logger.js'

// FCM HTTP v1 sin SDK: JWT de service account firmado con crypto nativo +
// canje OAuth2. Credencial por defecto: ~/.config/church-system/
// firebase-service-account.json (600, fuera de git), o GOOGLE_APPLICATION_CREDENTIALS.

let cachedSa = null
let cachedToken = null

function loadServiceAccount() {
  if (cachedSa) return cachedSa
  const candidates = [
    process.env.GOOGLE_APPLICATION_CREDENTIALS,
    path.join(process.env.HOME || '', '.config/church-system/firebase-service-account.json'),
  ].filter(Boolean)
  for (const p of candidates) {
    try {
      if (existsSync(p)) {
        cachedSa = JSON.parse(readFileSync(p, 'utf8'))
        return cachedSa
      }
    } catch (e) {
      logger.warn({ err: e.message }, 'FCM: credencial ilegible')
    }
  }
  return null
}

const b64url = (input) => Buffer.from(input).toString('base64url')

async function accessToken(sa) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60000) return cachedToken.value
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const payload = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }))
  const signer = crypto.createSign('RSA-SHA256')
  signer.update(`${header}.${payload}`)
  const assertion = `${header}.${payload}.${signer.sign(sa.private_key, 'base64url')}`

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.access_token) throw new Error(`FCM token HTTP ${res.status}`)
  cachedToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in || 3600) * 1000 }
  return cachedToken.value
}

// Envía una push a un token FCM. Devuelve { ok } | { skipped } | { ok:false, unregistered }.
export async function sendFcmToToken(token, { title, body, url } = {}) {
  const sa = loadServiceAccount()
  if (!sa?.project_id || !sa?.client_email || !sa?.private_key) return { skipped: true }
  try {
    const access = await accessToken(sa)
    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          token,
          notification: { title: title || 'Church System', body: body || '' },
          ...(url ? { data: { url: String(url) } } : {}),
          android: { priority: 'HIGH' },
        },
      }),
    })
    if (res.ok) return { ok: true }
    const errBody = await res.json().catch(() => null)
    const code = String(errBody?.error?.status || '')
    logger.warn({ status: res.status, code }, 'FCM send failed')
    return { ok: false, unregistered: code === 'UNREGISTERED' || code === 'INVALID_ARGUMENT' }
  } catch (e) {
    logger.warn({ err: e.message }, 'FCM send error')
    return { ok: false }
  }
}
