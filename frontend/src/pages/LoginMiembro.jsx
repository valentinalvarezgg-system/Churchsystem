import { useState } from 'react'
import { getApiUrl } from '../services/api.js'

export default function LoginMiembro({ onLogin }) {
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
      if (!r.ok) { setError(data.error || 'Error al iniciar sesión'); setLoading(false); return }
      localStorage.setItem('miembro_token', data.token)
      localStorage.setItem('miembro_persona', JSON.stringify(data.persona))
      onLogin(data.token, data.persona)
    } catch { setError('Error de conexión. Verificá tu red.') }
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: '20px'
    }}>
      <div style={{
        background: 'var(--surface-raised)', borderRadius: 20, padding: '40px 36px', width: '100%', maxWidth: 400,
        boxShadow: 'var(--shadow-lg)'
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, background: 'var(--gradient)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, marginBottom: 12, boxShadow: 'color-mix(in srgb, var(--primary) 35%, transparent)'
          }}>⛪</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', margin: '0 0 4px' }}>Portal del Miembro</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Ingresá con tu cuenta personal</p>
        </div>

        {error && (
          <div style={{
            background: 'var(--c-danger-bg)', border: '1px solid var(--c-danger-brd)', borderRadius: 10,
            padding: '10px 14px', fontSize: 13, color: 'var(--c-danger)', marginBottom: 20
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 5 }}>Email</label>
            <input
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              placeholder="tu@email.com"
              style={{
                width: '100%', padding: '11px 14px', borderRadius: 10, fontSize: 14, boxSizing: 'border-box',
                border: '1.5px solid var(--border-med)', outline: 'none', color: 'var(--text)', background: 'var(--surface)',
                transition: 'border-color .15s'
              }}
              onFocus={e => e.target.style.borderColor = 'var(--primary)'}
              onBlur={e => e.target.style.borderColor = 'var(--border-med)'}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 5 }}>Contraseña</label>
            <input
              type="password" required value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                width: '100%', padding: '11px 14px', borderRadius: 10, fontSize: 14, boxSizing: 'border-box',
                border: '1.5px solid var(--border-med)', outline: 'none', color: 'var(--text)', background: 'var(--surface)'
              }}
              onFocus={e => e.target.style.borderColor = 'var(--primary)'}
              onBlur={e => e.target.style.borderColor = 'var(--border-med)'}
            />
          </div>

          {/* Token de iglesia — opcional, colapsable */}
          <div>
            <button type="button" onClick={() => setMostrarToken(v => !v)}
              style={{ background: 'none', border: 'none', fontSize: 12, color: 'var(--primary)', cursor: 'pointer', padding: 0, fontWeight: 600 }}>
              {mostrarToken ? '▼' : '▶'} ¿Pertenecés a varias iglesias?
            </button>
            {mostrarToken && (
              <input
                type="text" value={iglesiaToken} onChange={e => setIglesia(e.target.value)}
                placeholder="Código de iglesia (ej: ABC123)"
                style={{
                  width: '100%', padding: '9px 12px', borderRadius: 8, fontSize: 13, marginTop: 6, boxSizing: 'border-box',
                  border: '1.5px solid var(--border-med)', outline: 'none', color: 'var(--text)', background: 'var(--surface)',
                  textTransform: 'uppercase', letterSpacing: '1px'
                }}
              />
            )}
          </div>

          <button
            type="submit" disabled={loading}
            style={{
              marginTop: 4, padding: '13px', borderRadius: 12, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: 15, fontWeight: 700, color: 'var(--text)',
              background: loading ? 'var(--text-muted)' : 'var(--gradient)',
              boxShadow: loading ? 'none' : 'color-mix(in srgb, var(--primary) 40%, transparent)',
              transition: 'all .2s'
            }}>
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', marginTop: 24, lineHeight: 1.5 }}>
          Si no tenés cuenta, pedile a tu líder o encargado que active tu acceso.
        </p>
      </div>
    </div>
  )
}
