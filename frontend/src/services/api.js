// Detecta automáticamente la URL del backend:
// - En dev (localhost): usa localhost:4000
// - En red local: usa la IP de la red:4000
// - En Cloudflare Tunnel (https://xxx.trycloudflare.com): usa el mismo origen
//   porque el backend sirve también el frontend
import { isNativeApp } from '../lib/native.js'

const getApiBase = () => {
  // Webview Capacitor: el origen es https://localhost / capacitor://localhost,
  // NO el backend. API absoluta de producción (override en build: VITE_API_URL).
  if (isNativeApp()) return import.meta.env.VITE_API_URL || 'https://churchsystem.com.ar'

  const { protocol, hostname, port } = window.location

  // Cloudflare Tunnel o cualquier HTTPS sin puerto → mismo origen
  if (protocol === 'https:') return ''

  // Si el backend ya está sirviendo la SPA, usar el mismo origen.
  if (port && port !== '5173') return ''

  // Vite dev → backend en :4000
  return `http://${hostname}:4000`
}

const API = getApiBase()

// Token de acceso: en web vive solo en memoria (nada persistente legible
// por un XSS); al recargar se renueva desde la cookie httpOnly de refresh.
// En nativo (Capacitor) sigue en localStorage: la cookie cross-origin de
// la webview no persiste entre reinicios de la app.
let tokenMemoria = null
export function getAuthToken() {
  return isNativeApp() ? localStorage.getItem('token') : tokenMemoria
}
export function setAuthToken(t) {
  tokenMemoria = t || null
  if (isNativeApp()) {
    if (t) localStorage.setItem('token', t)
    else { localStorage.removeItem('token'); localStorage.removeItem('refreshToken') }
  } else {
    // Limpia cualquier token legacy persistido antes de la migración a memoria.
    localStorage.removeItem('token')
  }
}
export function clearAuthToken() { setAuthToken(null); clearCsrfToken() }

// CSRF token: legado alla sessione, restituito da GET /auth/csrf-token dopo
// il login. Inviato in X-CSRF-Token su POST/PUT/PATCH/DELETE.
let csrfTokenMemoria = null
export function getCsrfToken() { return csrfTokenMemoria }
export function setCsrfToken(t) { csrfTokenMemoria = t || null }
export function clearCsrfToken() { csrfTokenMemoria = null }

// Refresh token: en web la cookie httpOnly alcanza; en nativo se guarda
// junto al access (mismo nivel de exposición actual) para renovar sin
// re-login. Endurecer con storage seguro (Keychain/Keystore) es mejora futura.
export function getRefreshToken() {
  return isNativeApp() ? localStorage.getItem('refreshToken') : null
}
export function setRefreshToken(r) {
  if (!isNativeApp()) return
  if (r) localStorage.setItem('refreshToken', r)
  else localStorage.removeItem('refreshToken')
}

async function refreshAccessToken() {
  try {
    const rt = getRefreshToken()
    const res = await fetch(`${API}/auth/refresh`, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: rt ? JSON.stringify({ refreshToken: rt }) : undefined,
    })
    if (!res.ok) return false
    const data = await res.json().catch(() => null)
    if (!data?.token) return false
    setAuthToken(data.token)
    setRefreshToken(data.refreshToken)
    if (data.user) localStorage.setItem('user', JSON.stringify(data.user))
    return true
  } catch { return false }
}

let bootPromise = null
export function bootSession() {
  if (!bootPromise) {
    bootPromise = (async () => {
      if (getAuthToken()) return
      await refreshAccessToken()
    })()
  }
  return bootPromise
}

const SAFE_METHOD = new Set(['GET', 'HEAD', 'OPTIONS'])
const DATA_EVENT = 'church:data-changed'
const channel = typeof BroadcastChannel !== 'undefined'
  ? new BroadcastChannel('church-system-sync')
  : null

function normalizeAppContext() {
  const params = new URLSearchParams(window.location.search)
  const mappings = [
    ['lang', 'church_lang'],
    ['country', 'church_country'],
    ['currency', 'church_currency'],
    ['promo', 'church_promo'],
  ]
  for (const [param, key] of mappings) {
    const value = params.get(param)
    if (value) localStorage.setItem(key, value)
  }
  document.documentElement.lang = localStorage.getItem('church_lang') || 'es'
}

normalizeAppContext()

export function syncContextFromUser(user) {
  if (!user) return
  const nextLang = (localStorage.getItem('church_lang') || user.idioma || 'es').slice(0, 2)
  const nextCountry = (localStorage.getItem('church_country') || user.pais || 'AR').toUpperCase()
  const nextCurrency = (localStorage.getItem('church_currency') || user.divisa || 'ARS').toUpperCase()
  localStorage.setItem('church_lang', nextLang)
  localStorage.setItem('church_country', nextCountry)
  localStorage.setItem('church_currency', nextCurrency)
  document.documentElement.lang = nextLang
  emitDataChanged({ source: 'user-context' })
}

export function emitDataChanged(detail = {}) {
  const payload = { ...detail, at: Date.now() }
  window.dispatchEvent(new CustomEvent(DATA_EVENT, { detail: payload }))
  channel?.postMessage(payload)
}

if (channel) {
  channel.onmessage = event => {
    window.dispatchEvent(new CustomEvent(DATA_EVENT, { detail: event.data || {} }))
  }
}

function getOrCreateSessionId() {
  let sid = localStorage.getItem('church_session_id')
  if (!sid) {
    sid = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10)
    localStorage.setItem('church_session_id', sid)
  }
  return sid
}

export async function apiFetch(path, options = {}) {
  await bootSession()
  const token = getAuthToken()
  const url   = `${API}${path}`
  const method = (options.method || 'GET').toUpperCase()
  const lang = localStorage.getItem('church_lang')
  const skipAuthRedirect = options.skipAuthRedirect === true
  const sessionId = getOrCreateSessionId()
  const body = options.body
  const isNativeBody = body instanceof FormData
    || body instanceof URLSearchParams
    || body instanceof Blob
    || body instanceof ArrayBuffer
  const hasContentType = Object.keys(options.headers || {})
    .some(key => key.toLowerCase() === 'content-type')
  let res
  try {
    res = await fetch(url, {
      ...options,
      credentials: options.credentials || 'include',
      headers: {
        ...(!isNativeBody && !hasContentType ? { 'Content-Type': 'application/json' } : {}),
        ...(lang ? { 'Accept-Language': lang } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'x-session-id': sessionId,
        ...(options.headers || {}),
        ...(csrfTokenMemoria && !SAFE_METHOD.has(method) ? { 'X-CSRF-Token': csrfTokenMemoria } : {}),
      }
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revisá tu conexión e intentá nuevamente.')
  }

  // Access vencido pero refresh vivo: renovar una vez y reintentar.
  if (res.status === 401 && token && !skipAuthRedirect && !options._sinReintentar) {
    if (await refreshAccessToken()) {
      return apiFetch(path, { ...options, _sinReintentar: true })
    }
  }

  if (res.status === 401 && token && !skipAuthRedirect) {
    clearAuthToken()
    localStorage.removeItem('user')
    // La pantalla pública de check-in (scan QR, sin cuenta) nunca debe ser
    // secuestrada por una sesión vencida de otro contexto: cualquiera con
    // el link tiene que llegar al formulario, no al login.
    if (!window.location.pathname.includes('/checkin/')) {
      window.location.href = isNativeApp() ? '/login' : '/app/login'
    }
    return
  }

  const raw = await res.text()
  let data = {}
  try { data = raw ? JSON.parse(raw) : {} } catch { data = { error: `Error ${res.status} del servidor. Intentá de nuevo en unos minutos.` } }
  if (!res.ok) {
    const err = new Error(data.error || `Error ${res.status}`)
    if (data.code) err.code = data.code
    err.status = res.status
    throw err
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    emitDataChanged({ path, method })
  }
  return data
}

export function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null }
}

export function hasRol(...roles) {
  const u = getUser()
  return u && roles.includes(u.rol)
}

export function getApiUrl() {
  return API || window.location.origin
}

export function getStoredContext() {
  return {
    lang: localStorage.getItem('church_lang') || 'es',
    country: localStorage.getItem('church_country') || 'AR',
    currency: localStorage.getItem('church_currency') || 'ARS',
    promo: localStorage.getItem('church_promo') || '',
  }
}

export function setStoredContext({ lang, country, currency, promo } = {}) {
  if (lang) localStorage.setItem('church_lang', String(lang).slice(0, 2))
  if (country) localStorage.setItem('church_country', String(country).toUpperCase())
  if (currency) localStorage.setItem('church_currency', String(currency).toUpperCase())
  if (promo !== undefined) localStorage.setItem('church_promo', String(promo || ''))
  document.documentElement.lang = localStorage.getItem('church_lang') || 'es'
  emitDataChanged({ source: 'context-selector' })
}
