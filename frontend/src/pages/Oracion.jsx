import { useEffect, useState } from 'react'
import Layout from '../components/Layout.jsx'
import TerminosGate from '../components/TerminosGate.jsx'
import Icons from '../components/Icons.jsx'
import { apiFetch, getUser } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import { ConfirmModal } from '../components/Modal.jsx'
import { makeI18n } from '../lib/i18n.js'

const ESTADOS = ['ACTIVA', 'EN_ESPERA', 'RESPONDIDA', 'ARCHIVADA']

const ORA_I18N = {
  es: { title:'Oración', subtitle:'Pedidos de oración de la iglesia', disabled:'Módulo no habilitado', disabledTxt:'El módulo de oración todavía no está activado en el servidor.',
    loadError:'Error al cargar oraciones', titleRequired:'El título es obligatorio', supportError:'Error al registrar el apoyo',
    pray:'Pedir oración', titlePh:'Título del pedido', descPh:'Contanos un poco más (opcional)…', privado:'Pedido privado (solo vos y el pastor general)',
    saving:'Publicando…', publish:'Publicar pedido', todas:'Todas', pedidos:'{total} pedidos', noPrayers:'Sin pedidos en este estado.',
    anterior:'Anterior', pagina:'Página {page} de {pages}', siguiente:'Siguiente',
    delTitle:'¿Borrar pedido de oración?', delMsg:'Se elimina «{titulo}».', delBtn:'Borrar',
    toastPub:'Pedido publicado', toastPubErr:'Error al publicar', toastEstado:'Estado actualizado', toastEstadoErr:'Error al cambiar el estado',
    toastDel:'Pedido eliminado', toastDelErr:'Error al eliminar' },
  pt: { title:'Oração', subtitle:'Pedidos de oração da igreja', disabled:'Módulo não habilitado', disabledTxt:'O módulo de oração ainda não está ativado no servidor.',
    loadError:'Erro ao carregar orações', titleRequired:'O título é obrigatório', supportError:'Erro ao registrar o apoio',
    pray:'Pedir oração', titlePh:'Título do pedido', descPh:'Conte-nos um pouco mais (opcional)…', privado:'Pedido privado (só você e o pastor geral)',
    saving:'Publicando…', publish:'Publicar pedido', todas:'Todas', pedidos:'{total} pedidos', noPrayers:'Sem pedidos neste estado.',
    anterior:'Anterior', pagina:'Página {page} de {pages}', siguiente:'Seguinte',
    delTitle:'Excluir pedido de oração?', delMsg:'Se exclui «{titulo}».', delBtn:'Excluir',
    toastPub:'Pedido publicado', toastPubErr:'Erro ao publicar', toastEstado:'Estado atualizado', toastEstadoErr:'Erro ao mudar o estado',
    toastDel:'Pedido excluído', toastDelErr:'Erro ao excluir' },
  en: { title:'Prayer', subtitle:'Prayer requests of the church', disabled:'Module not enabled', disabledTxt:'The prayer module is not yet enabled on the server.',
    loadError:'Error loading prayers', titleRequired:'Title is required', supportError:'Error registering support',
    pray:'Request prayer', titlePh:'Prayer request title', descPh:'Tell us more (optional)…', privado:'Private request (only you and the senior pastor)',
    saving:'Publishing…', publish:'Publish request', todas:'All', pedidos:'{total} requests', noPrayers:'No requests in this state.',
    anterior:'Previous', pagina:'Page {page} of {pages}', siguiente:'Next',
    delTitle:'Delete prayer request?', delMsg:'Deletes «{titulo}».', delBtn:'Delete',
    toastPub:'Request published', toastPubErr:'Error publishing', toastEstado:'Status updated', toastEstadoErr:'Error changing status',
    toastDel:'Request deleted', toastDelErr:'Error deleting' },
}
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
  const t = makeI18n(ORA_I18N)
  const lang = (localStorage.getItem('church_lang') || 'es').slice(0, 2)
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
      else setError(e.message || t('loadError'))
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [page, filtro])

  async function crear(e) {
    e.preventDefault()
    if (!form.titulo.trim()) { toast.error(t('titleRequired')); return }
    setGuardando(true)
    try {
      await apiFetch('/oracion', { method: 'POST', body: JSON.stringify({ titulo: form.titulo.trim(), descripcion: form.descripcion, privado: !!form.privado }) })
      toast.success(t('toastPub'))
      setForm({ titulo: '', descripcion: '', privado: false })
      setPage(1)
      cargar()
    } catch (err) {
      toast.error(err.message || t('toastPubErr'))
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
      toast.error(err.message || t('supportError'))
    }
  }

  async function cambiarEstado(o, estado) {
    try {
      await apiFetch(`/oracion/${o.id}/estado`, { method: 'PUT', body: JSON.stringify({ estado }) })
      setItems(prev => prev.map(x => x.id === o.id ? { ...x, estado } : x))
      toast.success(t('toastEstado'))
    } catch (err) {
      toast.error(err.message || t('toastEstadoErr'))
    }
  }

  async function borrar() {
    if (!aBorrar) return
    try {
      await apiFetch(`/oracion/${aBorrar.id}`, { method: 'DELETE' })
      toast.success(t('toastDel'))
      setABorrar(null)
      cargar()
    } catch (err) {
      toast.error(err.message || t('toastDelErr'))
    }
  }

  if (fuera) {
    return (
      <Layout>
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-title)' }}>{t('disabled')}</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>{t('disabledTxt')}</p>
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
            <h1 className="page-title">{t('title')}</h1>
            <p className="page-subtitle">{t('subtitle')}</p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="card" onSubmit={crear} style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontFamily: 'var(--font-title)' }}>{t('pray')}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input className="form-input" type="text" placeholder={t('titlePh')} value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} required />
            <textarea className="form-input" rows={3} placeholder={t('descPh')} value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.privado} onChange={e => setForm({ ...form, privado: e.target.checked })} style={{ width: 17, height: 17, accentColor: 'var(--primary)' }} />
              {t('privado')}
            </label>
            <span style={{ flex: 1 }} />
            <button type="submit" className="btn btn-primary" disabled={guardando}>{guardando ? t('saving') : t('publish')}</button>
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
              {est === 'TODAS' ? t('todas') : est.replace('_', ' ')}
            </button>
          ))}
          <span style={{ fontSize: 13, color: 'var(--text-muted)', alignSelf: 'center' }}>{t('pedidos').replace('{total}', total)}</span>
        </div>

        {cargando ? (
          <div style={{ textAlign: 'center', padding: 28 }}><span className="spinner" /></div>
        ) : items.length === 0 ? (
          <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>{t('noPrayers')}</div>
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
          <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>{t('anterior')}</button>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t('pagina').replace('{page}', page).replace('{pages}', pages)}</span>
          <button type="button" className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage(p => Math.min(pages, p + 1))}>{t('siguiente')}</button>
        </div>

        <ConfirmModal
          open={!!aBorrar}
          onClose={() => setABorrar(null)}
          onConfirm={borrar}
          danger
          title={t('delTitle')}
          message={aBorrar ? t('delMsg').replace('{titulo}', aBorrar.titulo) : ''}
          confirmLabel={t('delBtn')}
        />
      </div>
      </TerminosGate>
    </Layout>
  )
}
