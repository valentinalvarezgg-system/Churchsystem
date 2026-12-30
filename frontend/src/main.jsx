import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'

// Base: tokens, componentes, reset (sin media queries de layout)
import './index.css'
import './theme.css'
import './styles/mobile-pro.css'

// Device layers: se importan al final para que [data-device] tenga mayor
// especificidad (0,2,0) que los selectores genéricos de index.css (0,1,0).
// El orden importa: cada archivo gana sobre los anteriores.
import './styles/device-desktop.css'
import './styles/device-tablet.css'
import './styles/device-mobile.css'

// Inicialización sincrónica: aplica data-device y data-orient en <html>
// antes de que React renderice (ver useDevice.js — módulo-level call).
import './hooks/useDevice.js'
import { initDB } from './lib/indexed-db-helper.js'
import { isNativeApp, syncNativeChrome } from './lib/native.ts'
import { apiFetch, syncContextFromUser, setAuthToken, setRefreshToken } from './services/api.ts'
initDB().catch(err => console.warn('IndexedDB init failed:', err))

// Paleta guardada: aplicar antes del primer render. Reset único a violeta
// (2026-12-20): descarta elecciones guardadas antes del nuevo default.
{ if (!localStorage.getItem('palette_violet_default')) {
    localStorage.removeItem('palette')
    localStorage.setItem('palette_violet_default', '1')
  }
  const p = localStorage.getItem('palette') || 'viola'
  if (p === 'bosco') document.documentElement.removeAttribute('data-palette')
  else document.documentElement.dataset.palette = p
  document.documentElement.setAttribute('data-theme', localStorage.getItem('theme') === 'dark' ? 'dark' : 'light') }

// Retorno OAuth nativo: churchsystem://auth?code=<bridge monouso>.
// Se canjea por la sesión y se guarda igual que el login web.
if (isNativeApp()) {
  document.documentElement.dataset.native = 'true'
  // La pantalla de login es siempre oscura: chrome clara ahí; luego manda el tema guardado.
  syncNativeChrome(localStorage.getItem('theme') === 'dark' || window.location.pathname.includes('/login'))
  import('@capacitor/app').then(async ({ App }) => {
    App.addListener('appUrlOpen', async ({ url }) => {
      try {
        const parsed = new URL(url)
        if (parsed.hostname !== 'auth') return
        const { Browser } = await import('@capacitor/browser').catch(() => ({}))
        Browser?.close?.().catch(() => {})
        const code = parsed.searchParams.get('code')
        if (!code) { window.location.href = '/login'; return }
        const res = await apiFetch('/oauth/app-exchange', { method: 'POST', body: JSON.stringify({ code }), skipAuthRedirect: true })
        setAuthToken(res.token); setRefreshToken(res.refreshToken)
        localStorage.setItem('user', JSON.stringify(res.user))
        syncContextFromUser(res.user)
        if (parsed.searchParams.get('setup') === '1') localStorage.setItem('church_force_setup', '1')
        window.location.href = '/'
      } catch { window.location.href = '/login' }
    })
  }).catch(() => {})
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter basename={isNativeApp() ? '/' : '/app'}><App /></BrowserRouter>
)
