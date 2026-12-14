import { useEffect, useState } from 'react'
import Layout from '../components/Layout.jsx'
import TerminosGate from '../components/TerminosGate.jsx'
import Icons from '../components/Icons.jsx'
import { apiFetch, getUser } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import { ConfirmModal } from '../components/Modal.jsx'

const ESTADOS = ['ACTIVA', 'EN_ESPERA', 'RESPONDIDA', 'ARCHIVADA']
const ESTADO_STYLES = {
  ACTIVA: { bg: 'var(--primary-soft)', color: 'var(--primary)' },
  EN_ESPERA: { bg: 'var(--c-warning-bg)', color: 'var(--c-warning)' },
  RESPONDIDA: { bg: 'var(--c-success-bg)', color: 'var(--c-success)' },
  ARCHIVADA: { bg: 'var(--bg-2)', color: 'var(--text-muted)' },
}

export default function Oracion() {
  const user = getUser()
  const esPastorGeneral = user?.rol === 'PASTOR_GENERAL'
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [filtro, setFiltro] = useState('ACTIVA')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [fuera, setFuera] = useState(false)
  const [form, setForm] = useState({ titulo: '', descripcion: '', privado: false })
  const [guardando, setGuardando] = useState(false)
  const [apoyados, setApoyados] = useState(() => new Set())
  const [aBorrar, setABorrar] = useState(null)

  async function cargar() {
    setCargando(true)
    setError('')
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '20' })
      if (filtro !== 'TODAS') qs.set('estado', filtro)
      const r = await apiFetch(`/oracion?${qs}`)
      setItems(r.data || [])
      setTotal(r.total || 0)
      setPages(r.pages || 1)
      setFuera(false)
    } catch (e) {
      if (e.status === 404) setFuera(true)
      else setError(e.message || 'Error al cargar oraciones')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [page, filtro])

  async function crear(e) {
    e.preventDefault()
    if (!form.titulo.trim()) { toast.error('El título es obligatorio'); return }
    setGuardando(true)
    try {
      await apiFetch('/oracion', { method: 'POST', body: JSON.stringify({ titulo: form.titulo.trim(), descripcion: form.descripcion, privado: !!form.privado }) })
      toast.success('Pedido publicado')
      setForm({ titulo: '', descripcion: '', privado: false })
      setPage(1)
      cargar()
    } catch (err) {
      toast.error(err.message || 'Error al publicar')
    } finally {
      setGuardando(false)
    }
  }

  async function toggleApoyo(o) {
    try {
      const r = await apiFetch(`/oracion/${o.id}/apoyo`, { method: 'POST' })
      const delta = r.accion === 'agregado' ? 1 : -1
      setItems(prev => prev.map(x => x.id === o.id ? { ...x, apoyos: Math.max(0, Number(x.apoyos || 0) + delta) } : x))
      setApoyados(prev => {
        const next = new Set(prev)
        if (r.accion === 'agregado') next.add(o.id)
        else next.delete(o.id)
        return next
      })
    } catch (err) {
      toast.error(err.message || 'Error al registrar el apoyo')
    }
  }

  async function cambiarEstado(o, estado) {
    try {
      await apiFetch(`/oracion/${o.id}/estado`, { method: 'PUT', body: JSON.stringify({ estado }) })
      setItems(prev => prev.map(x => x.id === o.id ? { ...x, estado } : x))
      toast.success('Estado actualizado')
    } catch (err) {
      toast.error(err.message || 'Error al cambiar el estado')
    }
  }

  async function borrar() {
    if (!aBorrar) return
    try {
      await apiFetch(`/oracion/${aBorrar.id}`, { method: 'DELETE' })
      toast.success('Pedido eliminado')
      setABorrar(null)
      cargar()
    } catch (err) {
      toast.error(err.message || 'Error al eliminar')
    }
  }

  if (fuera) {
    return (
      <Layout>
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-title)' }}>Módulo no habilitado</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>El módulo de oración todavía no está activado en el servidor.</p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <TerminosGate modulo="oracion" onAceptado={() => cargar()}>
      <div className="page-shell">
        <div className="page-header" style={{ marginBottom: 4 }}>
          <div>
            <h1 className="page-title">Oración</h1>
            <p className="page-subtitle">Pedidos de oración de la iglesia</p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="card" onSubmit={crear} style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontFamily: 'var(--font-title)' }}>Pedir oración</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input className="form-input" type="text" placeholder="Título del pedido" value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} required />
            <textarea className="form-input" rows={3} placeholder="Contanos un poco más (opcional)…" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.privado} onChange={e => setForm({ ...form, privado: e.target.checked })} style={{ width: 17, height: 17, accentColor: 'var(--primary)' }} />
              Pedido privado (solo vos y el pastor general)
            </label>
            <span style={{ flex: 1 }} />
            <button type="submit" className="btn btn-primary" disabled={guardando}>{guardando ? 'Publicando…' : 'Publicar pedido'}</button>
          </div>
        </form>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['TODAS', ...ESTADOS].map(est => (
            <button
              key={est}
              type="button"
              onClick={() => { setFiltro(est); setPage(1) }}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 20,
                fontSize: 13, fontWeight: 700, cursor: 'pointer', minHeight: 38,
                border: `1px solid ${filtro === est ? 'var(--primary)' : 'var(--border)'}`,
                background: filtro === est ? 'var(--primary-soft)' : 'transparent',
                color: filtro === est ? 'var(--primary)' : 'var(--text-2)',
              }}
            >
              {est === 'TODAS' ? 'Todas' : est.replace('_', ' ')}
            </button>
          ))}
          <span style={{ fontSize: 13, color: 'var(--text-muted)', alignSelf: 'center' }}>{total} pedidos</span>
        </div>

        {cargando ? (
          <div style={{ textAlign: 'center', padding: 28 }}><span className="spinner" /></div>
        ) : items.length === 0 ? (
          <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>Sin pedidos en este estado.</div>
        ) : (
          items.map(o => {
            const esMio = Number(o.userId) === Number(user?.id)
            const puedeGestionar = esMio || esPastorGeneral
            const st = ESTADO_STYLES[o.estado] || ESTADO_STYLES.ACTIVA
            return (
              <div key={o.id} className="card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <h3 style={{ margin: '0 0 4px', fontSize: 16, fontFamily: 'var(--font-title)' }}>{o.titulo}</h3>
                    {o.descripcion && <p style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--text-2)', lineHeight: 1.5 }}>{o.descripcion}</p>}
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span>{o.privado ? 'Pedido privado' : (o.autorNombre || '—')}</span>
                      {o.privado && <Icons.Shield size={13} />}
                      <span>·</span>
                      <span>{o.createdAt ? new Date(o.createdAt).toLocaleDateString('es-AR') : ''}</span>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 20, background: st.bg, color: st.color }}>{o.estado.replace('_', ' ')}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
                  <button
                    type="button"
                    className={apoyados.has(o.id) ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
                    onClick={() => toggleApoyo(o)}
                  >
                    <Icons.Heart size={14} /> {apoyados.has(o.id) ? 'Estás orando' : 'Orando por esto'} ({o.apoyos || 0})
                  </button>
                  {puedeGestionar && (
                    <>
                      <select
                        className="form-input"
                        style={{ width: 'auto', minHeight: 36 }}
                        value={o.estado}
                        onChange={e => cambiarEstado(o, e.target.value)}
                        aria-label="Estado del pedido"
                      >
                        {ESTADOS.map(est => <option key={est} value={est}>{est.replace('_', ' ')}</option>)}
                      </select>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--c-danger)' }} onClick={() => setABorrar(o)}>Borrar</button>
                    </>
                  )}
                </div>
              </div>
            )
          })
        )}

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Anterior</button>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Página {page} de {pages}</span>
          <button type="button" className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage(p => Math.min(pages, p + 1))}>Siguiente</button>
        </div>

        <ConfirmModal
          open={!!aBorrar}
          onClose={() => setABorrar(null)}
          onConfirm={borrar}
          danger
          title="¿Borrar pedido de oración?"
          message={aBorrar ? `Se elimina «${aBorrar.titulo}».` : ''}
          confirmLabel="Borrar"
        />
      </div>
      </TerminosGate>
    </Layout>
  )
}
