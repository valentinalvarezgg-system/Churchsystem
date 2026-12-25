import { useState } from 'react'
import { getApiUrl } from '../services/api.js'
import { makeI18n } from '../lib/i18n.js'

const LM_I18N = {
  es: {
    title:'Portal del Miembro', sub:'Ingresá con tu cuenta personal',
    email:'Email', placeholderEmail:'tu@email.com',
    password:'Contraseña', placeholderPassword:'••••••••',
    tokenToggle:{true:'▼ ¿Pertenecés a varias iglesias?',false:'▶ ¿Pertenecés a varias iglesias?'},
    tokenPlaceholder:'Código de iglesia (ej: ABC123)',
    submit:'Ingresar', submitting:'Ingresando...',
    errConn:'Error de conexión. Verificá tu red.',
    errLogin:'Error al iniciar sesión',
    noAccount:'Si no tenés cuenta, pedile a tu líder o encargado que active tu acceso.',
  },
  pt: {
    title:'Portal do Membro', sub:'Entre com sua conta pessoal',
    email:'Email', placeholderEmail:'seu@email.com',
    password:'Senha', placeholderPassword:'••••••••',
    tokenToggle:{true:'▼ Pertence a várias igrejas?',false:'▶ Pertence a várias igrejas?'},
    tokenPlaceholder:'Código da igreja (ex: ABC123)',
    submit:'Entrar', submitting:'Entrando...',
    errConn:'Erro de conexão. Verifique sua rede.',
    errLogin:'Erro ao fazer login',
    noAccount:'Se não tem conta, peça ao seu líder ou responsável para ativar seu acesso.',
  },
  en: {
    title:'Member Portal', sub:'Log in with your personal account',
    email:'Email', placeholderEmail:'you@email.com',
    password:'Password', placeholderPassword:'••••••••',
    tokenToggle:{true:'▼ Belong to several churches?',false:'▶ Belong to several churches?'},
    tokenPlaceholder:'Church code (e.g. ABC123)',
    submit:'Sign in', submitting:'Signing in...',
    errConn:'Connection error. Check your network.',
    errLogin:'Error signing in',
    noAccount:"If you don't have an account, ask your leader or person in charge to activate your access.",
  },
}

export default function LoginMiembro({ onLogin }) {
  const t = makeI18n(LM_I18N)
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [iglesiaToken, setIglesia] = useState('')
  const [error, setError]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [mostrarToken, setMostrarToken] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const r = await fetch(`${getApiUrl()}/miembro/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, iglesiaToken: iglesiaToken.trim().toUpperCase() || undefined })
      })
      const data = await r.json()
      if (!r.ok) { setError(data.error || t('errLogin')); setLoading(false); return }
      localStorage.setItem('miembro_token', data.token)
      localStorage.setItem('miembro_persona', JSON.stringify(data.persona))
      onLogin(data.token, data.persona)
    } catch { setError(t('errConn')) }
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 100%)', padding: '20px'
    }}>
      <div style={{
        background: '#fff', borderRadius: 20, padding: '40px 36px', width: '100%', maxWidth: 400,
        boxShadow: '0 24px 64px rgba(0,0,0,.3)'
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, background: 'linear-gradient(135deg,#6D5DFB,#8B5CF6)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, marginBottom: 12, boxShadow: '0 8px 24px rgba(109,93,251,.35)'
          }}>⛪</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0F172A', margin: '0 0 4px' }}>{t('title')}</h1>
          <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>{t('sub')}</p>
        </div>

        {error && (
          <div style={{
            background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 10,
            padding: '10px 14px', fontSize: 13, color: '#DC2626', marginBottom: 20
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>{t('email')}</label>
            <input
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              placeholder={t('placeholderEmail')}
              style={{
                width: '100%', padding: '11px 14px', borderRadius: 10, fontSize: 14, boxSizing: 'border-box',
                border: '1.5px solid #E2E8F0', outline: 'none', color: '#0F172A', background: '#F8FAFC',
                transition: 'border-color .15s'
              }}
              onFocus={e => e.target.style.borderColor = '#6D5DFB'}
              onBlur={e => e.target.style.borderColor = '#E2E8F0'}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>{t('password')}</label>
            <input
              type="password" required value={password} onChange={e => setPassword(e.target.value)}
              placeholder={t('placeholderPassword')}
              style={{
                width: '100%', padding: '11px 14px', borderRadius: 10, fontSize: 14, boxSizing: 'border-box',
                border: '1.5px solid #E2E8F0', outline: 'none', color: '#0F172A', background: '#F8FAFC'
              }}
              onFocus={e => e.target.style.borderColor = '#6D5DFB'}
              onBlur={e => e.target.style.borderColor = '#E2E8F0'}
            />
          </div>

          {/* Token de iglesia — opcional, colapsable */}
          <div>
            <button type="button" onClick={() => setMostrarToken(v => !v)}
              style={{ background: 'none', border: 'none', fontSize: 12, color: '#6D5DFB', cursor: 'pointer', padding: 0, fontWeight: 600 }}>
              {t('tokenToggle')[mostrarToken]}
            </button>
            {mostrarToken && (
              <input
                type="text" value={iglesiaToken} onChange={e => setIglesia(e.target.value)}
                placeholder={t('tokenPlaceholder')}
                style={{
                  width: '100%', padding: '9px 12px', borderRadius: 8, fontSize: 13, marginTop: 6, boxSizing: 'border-box',
                  border: '1.5px solid #E2E8F0', outline: 'none', color: '#0F172A', background: '#F8FAFC',
                  textTransform: 'uppercase', letterSpacing: '1px'
                }}
              />
            )}
          </div>

          <button
            type="submit" disabled={loading}
            style={{
              marginTop: 4, padding: '13px', borderRadius: 12, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: 15, fontWeight: 700, color: '#fff',
              background: loading ? '#94A3B8' : 'linear-gradient(135deg,#6D5DFB,#8B5CF6)',
              boxShadow: loading ? 'none' : '0 4px 16px rgba(109,93,251,.4)',
              transition: 'all .2s'
            }}>
            {loading ? t('submitting') : t('submit')}
          </button>
        </form>

        <p style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', marginTop: 24, lineHeight: 1.5 }}>
          {t('noAccount')}
        </p>
      </div>
    </div>
  )
}
