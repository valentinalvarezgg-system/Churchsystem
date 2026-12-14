import { useEffect, useState } from 'react'
import { apiFetch, getUser } from '../services/api.js'
import { toast } from './Toast.jsx'

// Gate de términos versionados para módulos sensibles (Finanzas/Oración):
// muestra el texto vigente del servidor y pide aceptación explícita.
// Solo PASTOR_GENERAL puede aceptar, en representación de la iglesia.
export default function TerminosGate({ modulo, onAceptado, children }) {
  const [estado, setEstado] = useState(null) // null = cargando
  const [leido, setLeido] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const user = getUser()
  const esPastorGeneral = user?.rol === 'PASTOR_GENERAL'

  useEffect(() => {
    apiFetch(`/terminos/estado?modulo=${modulo}`)
      .then(setEstado)
      .catch(() => setEstado({ error: true }))
  }, [modulo])

  async function aceptar() {
    setGuardando(true)
    try {
      await apiFetch('/terminos/aceptar', { method: 'POST', body: JSON.stringify({ modulo }) })
      toast.success('Términos aceptados')
      onAceptado?.()
      setEstado(prev => ({ ...prev, aceptado: true }))
    } catch (e) {
      toast.error(e.message || 'No se pudo aceptar los términos')
    } finally {
      setGuardando(false)
    }
  }

  if (!estado) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><span className="spinner" /></div>
  }
  if (estado.error || estado.aceptado) return children

  return (
    <div className="card" style={{ padding: 24, maxWidth: 760, margin: '0 auto', width: '100%' }}>
      <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--font-title)', fontSize: 20 }}>{estado.titulo}</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: '0 0 16px' }}>
        Versión {estado.version} · Módulo opcional: leelos completos antes de habilitarlo.
      </p>
      <div style={{ maxHeight: 340, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--r)', padding: '16px 18px', background: 'var(--bg)', marginBottom: 16 }}>
        {(estado.secciones || []).map((s, i) => (
          <div key={i} style={{ marginBottom: 14 }}>
            <h4 style={{ margin: '0 0 6px', fontSize: 14 }}>{s.titulo}</h4>
            {s.parrafos.map((p, j) => (
              <p key={j} style={{ margin: '0 0 8px', fontSize: 13, lineHeight: 1.6, color: 'var(--text-2)' }}>{p}</p>
            ))}
          </div>
        ))}
      </div>
      {esPastorGeneral ? (
        <>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, cursor: 'pointer', marginBottom: 14 }}>
            <input type="checkbox" checked={leido} onChange={e => setLeido(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--primary)' }} />
            <span>He leído y acepto estos términos en representación de la iglesia (versión {estado.version}).</span>
          </label>
          <button type="button" className="btn btn-primary" disabled={!leido || guardando} onClick={aceptar}>
            {guardando ? 'Guardando…' : 'Aceptar y habilitar el módulo'}
          </button>
        </>
      ) : (
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
          Para habilitar este módulo, un Pastor General debe leer y aceptar los términos.
        </p>
      )}
    </div>
  )
}
