import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch, setAuthToken, setRefreshToken } from '../services/api.js'
import BrandLogo from '../components/BrandLogo.jsx'

export default function GodModeLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  async function submit(e) {
    e.preventDefault()
    setErr('')
    setLoading(true)
    try {
      const r = await apiFetch('/godmode/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        skipAuthRedirect: true,
      })
      // Defensa en profundidad: la garantía es server-side (/godmode/login
      // solo emite sesión a superadmins); acá solo se valida antes de guardar.
      if (!r?.token || !r?.user?.es_superadmin || r.user?.rol !== 'GODMODE') {
        throw new Error('Credenciales inválidas')
      }
      setAuthToken(r.token); setRefreshToken(r.refreshToken)
      localStorage.setItem('user', JSON.stringify(r.user))
      navigate('/godmode')
    } catch (e2) { setErr(e2.message) }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg)' }}>
      <form onSubmit={submit} className="card" style={{ width: '100%', maxWidth: 380, padding: 20 }}>
        <div style={{ display:'flex', justifyContent:'center', marginBottom: 14 }}>
          <BrandLogo variant="light" size={56} wordmark={false} />
        </div>
        <h2 style={{ marginBottom: 10 }}>Secure Access</h2>
        <input className="form-input" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        <input className="form-input" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} style={{ marginTop: 10 }} />
        {err && <div className="alert alert-error" style={{ marginTop: 10 }}>{err}</div>}
        <button className="btn btn-primary" style={{ width: '100%', marginTop: 12 }} disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
      </form>
    </div>
  )
}
