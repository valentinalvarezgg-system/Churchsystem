import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutDashboard, ArrowLeftRight, Building2, Users, CreditCard, Server, LifeBuoy, Mail, AtSign, ScrollText, ShieldCheck, KeyRound, LogOut, ArrowLeft, Tag, Layers, Menu as MenuIcon } from 'lucide-react'
import BrandLogo from '../components/BrandLogo.jsx'
import { apiFetch, clearAuthToken, getRefreshToken, getStoredContext } from '../services/api.js'
import { syncNativeChrome } from '../lib/native.js'
import { toast } from '../components/Toast.jsx'

const PLANES = ['FREE', 'STARTER', 'PRO', 'MAX', 'CHURCH_100', 'CHURCH_500', 'CHURCH_1000']

const SECCIONES = [
  { titulo: 'Operación' },
  { id: 'resumen', label: 'Resumen', Icon: LayoutDashboard },
  { id: 'transferencias', label: 'Transferencias', Icon: ArrowLeftRight },
  { id: 'iglesias', label: 'Iglesias', Icon: Building2 },
  { id: 'usuarios', label: 'Usuarios', Icon: Users },
  { id: 'pagos', label: 'Pagos', Icon: CreditCard },
  { id: 'promo', label: 'Códigos promo', Icon: Tag },
  { titulo: 'Sistema' },
  { id: 'servicios', label: 'Servicios', Icon: Server },
  { id: 'tickets', label: 'Tickets de soporte', Icon: LifeBuoy },
  { id: 'correo', label: 'Correo', Icon: Mail },
  { id: 'contacto', label: 'Contacto', Icon: AtSign },
  { id: 'planes', label: 'Planes en uso', Icon: Layers },
  { id: 'actividad', label: 'Actividad', Icon: ScrollText },
  { id: 'auditoria', label: 'Auditoría GodMode', Icon: ShieldCheck },
  { id: 'oauth', label: 'OAuth', Icon: KeyRound },
]

function GodModeSidebar({ open, active, onGo, onPromo, onApp, onLogout }) {
  const [dark] = useState(() => document.documentElement.getAttribute('data-theme') === 'dark')
  const item = (id, label, Icon, handler) => (
    <a key={id} href={`#${id}`} className={'nav-item' + (!handler && active === id ? ' active' : '')}
      onClick={(e) => { e.preventDefault(); handler ? handler() : onGo(id) }}>
      <span style={{ lineHeight: 1, flexShrink: 0, width: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon size={16} /></span>
      <span style={{ flex: 1 }}>{label}</span>
    </a>
  )
  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>
      <div className="sidebar-logo">
        <BrandLogo variant={dark ? 'dark' : 'light'} size={40} wordmark={false} />
        <div className="sidebar-logo-text">
          GodMode
          <span>Church System · Owner</span>
        </div>
      </div>
      <nav className="sidebar-nav">
        {SECCIONES.map(s => s.titulo ? (
          <div key={s.titulo} className="nav-section">{s.titulo}</div>
        ) : item(s.id, s.label, s.Icon, null))}
      </nav>
      <div className="sidebar-footer">
        {item('promo', 'Códigos promo', Tag, onPromo)}
        {item('app', 'Volver a la app', ArrowLeft, onApp)}
        {item('logout', 'Cerrar sesión', LogOut, onLogout)}
      </div>
    </aside>
  )
}

function Kpi({ label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-lbl">{label}</div>
      <div className="stat-val">{value}</div>
    </div>
  )
}

// Nombre de iglesia + #id siempre visible: dos iglesias pueden llamarse igual.
function IglesiaTag({ nombre, id }) {
  const name = String(nombre || '').trim() || '—'
  if (!id) return <>{name}</>
  return <>{name}<br /><span style={{ color: 'var(--text-muted)', fontSize: 12 }}>#{id}</span></>
}
const opcionIglesia = (b) => `${String(b?.iglesia || '').trim() || '—'} (#${b?.iglesiaId})`

export default function GodMode() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [mailMsg, setMailMsg] = useState('')
  const [alias, setAlias] = useState('soporte')
  const [mode, setMode] = useState('outbound')
  const [pendientes, setPendientes] = useState([])
  const [audit, setAudit] = useState([])
  const [actividad, setActividad] = useState([])
  const [tickets, setTickets] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [uq, setUq] = useState('')
  const [uIglesia, setUIglesia] = useState('')
  const [q, setQ] = useState('')
  const [planSel, setPlanSel] = useState({})
  const [credIglesia, setCredIglesia] = useState('')
  const [credGroq, setCredGroq] = useState('')
  const [credResend, setCredResend] = useState('')
  const [busy, setBusy] = useState('')
  const [sbOpen, setSbOpen] = useState(false)
  const [active, setActive] = useState('resumen')
  const [collapsed, setCollapsed] = useState(() => new Set())
  const [compact, setCompact] = useState(false)
  const [recap, setRecap] = useState(null)
  const [recapHidden, setRecapHidden] = useState(false)
  const [actQ, setActQ] = useState('')
  const [actAccion, setActAccion] = useState('')
  const [actIglesia, setActIglesia] = useState('')
  const [actRango, setActRango] = useState('todo')
  const [tkUrgencia, setTkUrgencia] = useState('ALL')
  const [tkQ, setTkQ] = useState('')
  const [promos, setPromos] = useState([])
  const [promoForm, setPromoForm] = useState({ code: '', dias_extra: 0, descuento_porcentaje: 15, duracion_meses: 3, max_usos: 1, expiresAt: '' })

  function toggleSec(id) {
    setCollapsed(prev => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id); else n.add(id)
      return n
    })
  }
  const contraerTodo = () => setCollapsed(new Set(SECCIONES.filter(s => s.id).map(s => s.id)))
  const expandirTodo = () => setCollapsed(new Set())
  const limpiarAct = () => { setActQ(''); setActAccion(''); setActIglesia(''); setActRango('todo') }

  const cardHead = (id, title) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
      <h3 style={{ margin: 0 }}>{title}</h3>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleSec(id)}>
        {collapsed.has(id) ? 'Expandir' : 'Contraer'}
      </button>
    </div>
  )

  function goTo(id) {
    setActive(id)
    setSbOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function logout() {
    try { await apiFetch('/auth/logout', { method: 'POST', skipAuthRedirect: true, body: JSON.stringify({ refreshToken: getRefreshToken() || undefined }) }) } catch {}
    clearAuthToken()
    localStorage.removeItem('user')
    syncNativeChrome(true)
    navigate('/login')
  }

  const fetchUsuarios = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (uq.trim()) params.set('buscar', uq.trim())
      if (uIglesia) params.set('iglesiaId', uIglesia)
      const qs = params.toString()
      const r = await apiFetch(`/godmode/usuarios${qs ? `?${qs}` : ''}`)
      setUsuarios(r?.items || [])
    } catch { setUsuarios([]) }
  }, [uq, uIglesia])

  useEffect(() => {
    const t = setTimeout(fetchUsuarios, 400)
    return () => clearTimeout(t)
  }, [fetchUsuarios])

  const loadAll = useCallback(async () => {
    try {
      const overview = await apiFetch('/godmode/overview')
      setData(overview)
      setErr('')
    } catch (e) {
      setErr(e.message)
      return
    }
    const safe = async (path, setter) => {
      try {
        const r = await apiFetch(path)
        setter(r?.items || r?.pendientes || [])
      } catch { /* la sección queda vacía; el overview es la fuente principal */ }
    }
    await Promise.all([
      safe('/godmode/transferencias', setPendientes),
      safe('/godmode/audit-log', setAudit),
      safe('/godmode/actividad', setActividad),
      safe('/godmode/soporte-tickets', setTickets),
      fetchUsuarios(),
    ])
    try {
      const r = await apiFetch('/godmode/recap')
      if (r?.ok) setRecap(r)
    } catch { /* el recap es decorativo: el panel funciona sin él */ }
    try {
      const r = await apiFetch('/promo-codes')
      setPromos(Array.isArray(r) ? r : [])
    } catch { setPromos([]) }
  }, [fetchUsuarios])

  useEffect(() => { loadAll() }, [loadAll])

  async function sendMailTest() {
    setMailMsg('')
    try {
      const r = await apiFetch('/godmode/mail-test', {
        method: 'POST',
        body: JSON.stringify({ alias, mode }),
      })
      setData(prev => prev ? { ...prev, contactMail: r.contactMail || prev.contactMail } : prev)
      setMailMsg(r?.ok ? `${mode === 'inbound' ? 'Smoke inbound' : 'Smoke outbound'}: ${r.publicEmail} -> ${r.routedTo}` : 'No se pudo enviar prueba')
    } catch (e) {
      setMailMsg(e.message)
    }
  }

  async function act(key, fn, okMsg) {
    setBusy(key)
    try {
      await fn()
      toast.success(okMsg)
      await loadAll()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy('')
    }
  }

  const planDe = (id, actual) => planSel[id] || actual || 'PRO'
  const iglesias = (data?.billing || []).filter(b => {
    const needle = q.trim().toLowerCase()
    if (!needle) return true
    const byName = String(b.iglesia || '').toLowerCase().includes(needle)
    const digits = needle.replace(/^#/, '')
    const byId = /^\d+$/.test(digits) && String(b.iglesiaId ?? '').includes(digits)
    return byName || byId
  })
  const planesIglesia = PLANES
    .map(p => ({ p, n: (data?.billing || []).filter(b => (b.plan || '') === p).length }))
    .filter(x => x.n > 0)
  const services = data?.services || {}
  const fecha = (v) => v ? String(v).slice(0, 10) : '—'

  function inviteLink(code) {
    const ctx = getStoredContext()
    const qp = new URLSearchParams({ promo: code })
    if (ctx.country) qp.set('country', ctx.country)
    if (ctx.currency) qp.set('currency', ctx.currency)
    if (ctx.lang) qp.set('lang', ctx.lang)
    return `${window.location.origin}/app/registro?${qp.toString()}`
  }

  const actAcciones = [...new Set(actividad.map(a => a.action).filter(Boolean))]
  const actividadFiltrada = actividad.filter(a => {
    if (actAccion && a.action !== actAccion) return false
    if (actIglesia && String(a.iglesiaId) !== String(actIglesia)) return false
    if (actQ) {
      const hay = `${a.usuario || ''} ${a.iglesia || ''} ${a.action || ''} ${a.entity || ''}`.toLowerCase()
      if (!hay.includes(actQ.trim().toLowerCase())) return false
    }
    if (actRango !== 'todo') {
      const ms = actRango === 'hoy' ? 864e5 : actRango === '7d' ? 7 * 864e5 : 30 * 864e5
      if (!a.createdAt || Date.now() - new Date(a.createdAt).getTime() > ms) return false
    }
    return true
  })

  const ticketsFiltrados = tickets.filter(t => {
    if (tkUrgencia !== 'ALL' && t.urgencia !== tkUrgencia) return false
    if (tkQ) {
      const hay = `${t.iglesia || ''} ${t.categoria || ''} ${t.detalle || ''} ${t.estado || ''}`.toLowerCase()
      if (!hay.includes(tkQ.trim().toLowerCase())) return false
    }
    return true
  })

  return (
    <div className="layout">
      <GodModeSidebar
        open={sbOpen}
        active={active}
        onGo={goTo}
        onPromo={() => goTo('promo')}
        onApp={() => { setSbOpen(false); navigate('/dashboard') }}
        onLogout={logout}
      />
      <div className={`sidebar-overlay${sbOpen ? ' open' : ''}`} onClick={() => setSbOpen(false)} />
      <main className="main">
        <div className="page-header">
          <button type="button" className="gm-menu-btn" onClick={() => setSbOpen(true)} aria-label="Abrir menú GodMode">
            <MenuIcon size={18} />
          </button>
          <div>
            <h1 className="page-title">GodMode</h1>
            <p className="page-subtitle">Control global de iglesias, usuarios, cobros, correo y actividad de todo el sistema.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadAll} disabled={busy}>Actualizar</button>
          </div>
        </div>

        {err && <div className="alert alert-error">{err}</div>}
        {!data && !err && <div className="empty"><p>Cargando panel global...</p></div>}

        {data && (
          <div className={`page-shell${compact ? ' gm-compact' : ''}`}>
            {recap && !recapHidden && (
              <div className="card" style={{ borderColor: 'var(--primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                  <h3 style={{ margin: 0 }}>Resumen de acceso</h3>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRecapHidden(true)}>Cerrar</button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  {[
                    ['Usuarios', `${recap.stats.totalUsers} (+${recap.stats.usuariosNuevos7d} esta semana)`],
                    ['Iglesias', `${recap.stats.totalChurches} (+${recap.stats.iglesiasNuevas7d})`],
                    ['Transferencias pend.', recap.stats.transferenciasPendientes],
                    ['Tickets ALTA', recap.stats.ticketsAltas],
                    ['Suscripciones vencidas', recap.stats.suscripcionesVencidas],
                  ].map(([l, v]) => (
                    <span key={l} style={{ fontSize: 12, padding: '5px 11px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--surface)' }}>{l}: <b>{v}</b></span>
                  ))}
                </div>
                {(recap.alertas || []).length ? (
                  <ul style={{ margin: '0 0 12px', paddingLeft: 18, display: 'grid', gap: 4 }}>
                    {recap.alertas.map((a, i) => (
                      <li key={i} style={{ fontSize: 13, color: 'var(--text)' }}><span style={{ color: a.tipo === 'error' ? 'var(--c-danger)' : 'var(--c-warning)', fontWeight: 700 }}>●</span> {a.texto}</li>
                    ))}
                  </ul>
                ) : <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>Sin alertas importantes.</p>}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 16 }}>
                  <div>
                    <h4 style={{ marginBottom: 6 }}>Tickets graves</h4>
                    {(recap.ticketsGraves || []).length === 0
                      ? <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin tickets ALTA abiertos.</p>
                      : recap.ticketsGraves.map(t => (
                        <div key={t.id} style={{ fontSize: 13, padding: '4px 0' }}><b>#{t.id}</b> <IglesiaTag nombre={t.iglesia} id={t.iglesiaId} />: {String(t.detalle || '').slice(0, 80)}</div>
                      ))}
                  </div>
                  <div>
                    <h4 style={{ marginBottom: 6 }}>Últimos ingresos</h4>
                    {(recap.ingresos || []).length === 0
                      ? <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin ingresos registrados.</p>
                      : recap.ingresos.map((g, i) => (
                        <div key={i} style={{ fontSize: 13, padding: '4px 0' }}>{g.usuario || '—'} · <IglesiaTag nombre={g.iglesia} id={g.iglesiaId} /> · {g.createdAt ? String(g.createdAt).slice(0, 16).replace('T', ' ') : ''}</div>
                      ))}
                    {(recap.altas || []).length > 0 && (
                      <>
                        <h4 style={{ margin: '10px 0 6px' }}>Altas esta semana</h4>
                        {recap.altas.map((a, i) => (
                          <div key={i} style={{ fontSize: 13, padding: '4px 0' }}>{a.nombre || a.email} · <IglesiaTag nombre={a.iglesia} id={a.iglesiaId} /> · {fecha(a.createdAt)}</div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={contraerTodo}>Contraer todo</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={expandirTodo}>Expandir todo</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCompact(c => !c)} aria-pressed={compact}>{compact ? 'Vista confortable' : 'Vista compacta'}</button>
            </div>

            <div id="resumen" className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 12, scrollMarginTop: 16 }}>
              <Kpi label="Usuarios" value={data.kpis.totalUsers} />
              <Kpi label="Iglesias" value={data.kpis.totalChurches} />
              <Kpi label="Con pago" value={data.kpis.paidChurches} />
              <Kpi label="Sin pago" value={data.kpis.unpaidChurches} />
            </div>

            <div className={`card${collapsed.has('servicios') ? ' gm-collapsed' : ''}`} id="servicios" style={{ scrollMarginTop: 16 }}>
              {cardHead('servicios', 'Servicios')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 10 }}>
                {[
                  ['Email (Resend)', services.resend ? 'Configurado' : 'Sin configurar'],
                  ['Push (FCM)', services.fcm ? 'Configurado' : 'Sin configurar'],
                  ['Mercado Pago', services.mercadoPago === 'live' ? 'En vivo' : services.mercadoPago === 'test' ? 'Modo test' : 'Sin configurar'],
                  ['Backup R2', services.backupR2 ? 'Configurado' : 'Sin configurar'],
                ].map(([label, value]) => (
                  <div key={label} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)' }}>
                    <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`card${collapsed.has('transferencias') ? ' gm-collapsed' : ''}`} id="transferencias" style={{ scrollMarginTop: 16 }}>
              {cardHead('transferencias', 'Transferencias pendientes')}
              {pendientes.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin transferencias pendientes de aprobación.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Iglesia</th><th>Plan</th><th>Monto</th><th>Fecha</th><th>Acción</th>
                </tr></thead><tbody>
                  {pendientes.map(t => (
                    <tr key={t.iglesiaId}>
                      <td><IglesiaTag nombre={t.iglesia} id={t.iglesiaId} /></td>
                      <td>
                        <select className="form-input" style={{ minWidth: 130 }} value={planDe(t.iglesiaId, t.plan)}
                          onChange={e => setPlanSel(prev => ({ ...prev, [t.iglesiaId]: e.target.value }))}>
                          {PLANES.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </td>
                      <td>{t.monto || '—'}</td>
                      <td>{t.fecha || '—'}</td>
                      <td>
                        <button type="button" className="btn btn-primary btn-sm" disabled={busy === `apr-${t.iglesiaId}`}
                          onClick={() => act(`apr-${t.iglesiaId}`, () => apiFetch('/godmode/transferencias/aprobar', {
                            method: 'POST', body: JSON.stringify({ iglesiaId: t.iglesiaId, plan: planDe(t.iglesiaId, t.plan) }),
                          }), 'Transferencia aprobada')}>
                          Aprobar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className={`card${collapsed.has('iglesias') ? ' gm-collapsed' : ''}`} id="iglesias" style={{ scrollMarginTop: 16 }}>
              {cardHead('iglesias', 'Iglesias')}
              {planesIglesia.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  {planesIglesia.map(({ p, n }) => (
                    <span key={p} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--surface)' }}>{p}: <b>{n}</b></span>
                  ))}
                </div>
              )}
              <div style={{ marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Credenciales IA / Email por iglesia</div>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 10px' }}>
                  Las claves de IA (Groq) y de email (Resend) ya no se configuran desde Configuración de cada iglesia: solo acá, como owner. Vacío = no cambiar.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <select className="form-input" style={{ minWidth: 200 }} value={credIglesia} onChange={e => setCredIglesia(e.target.value)}>
                    <option value="">Elegir iglesia…</option>
                    {(data.billing || []).map(b => (
                      <option key={b.iglesiaId} value={b.iglesiaId}>{opcionIglesia(b)}</option>
                    ))}
                  </select>
                  <input className="form-input" type="password" autoComplete="off" style={{ minWidth: 220, flex: 1 }} placeholder="Groq API key (gsk_…)" value={credGroq} onChange={e => setCredGroq(e.target.value)} />
                  <input className="form-input" type="password" autoComplete="off" style={{ minWidth: 220, flex: 1 }} placeholder="Resend API key (re_…)" value={credResend} onChange={e => setCredResend(e.target.value)} />
                  <button type="button" className="btn btn-primary btn-sm" disabled={busy === 'credenciales' || !credIglesia || (!credGroq && !credResend)}
                    onClick={() => act('credenciales', () => apiFetch('/godmode/iglesias/credenciales', {
                      method: 'POST', body: JSON.stringify({ iglesiaId: Number(credIglesia), groq_key: credGroq || undefined, resend_key: credResend || undefined }),
                    }), 'Credenciales guardadas')}>
                    Guardar credenciales
                  </button>
                </div>
              </div>
              <input className="form-input" style={{ maxWidth: 320, marginBottom: 12 }} placeholder="Buscar iglesia o #id…"
                value={q} onChange={e => setQ(e.target.value)} />
              {iglesias.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin iglesias para mostrar.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Iglesia</th><th>Alta</th><th>Plan</th><th>Pago</th><th>Vence</th><th>Activa</th><th>Acciones</th>
                </tr></thead><tbody>
                  {iglesias.map(ig => (
                    <tr key={ig.iglesiaId}>
                      <td><IglesiaTag nombre={ig.iglesia} id={ig.iglesiaId} /></td>
                      <td>{fecha(ig.createdAt)}</td>
                      <td>
                        <select className="form-input" style={{ minWidth: 130 }} value={planDe(ig.iglesiaId, ig.plan)}
                          onChange={e => setPlanSel(prev => ({ ...prev, [ig.iglesiaId]: e.target.value }))}>
                          {PLANES.map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </td>
                      <td>{ig.pagoRegistrado ? 'Sí' : 'No'}</td>
                      <td>{ig.suscripcionVence || '—'}</td>
                      <td>{ig.suscripcionActiva ? 'Sí' : 'No'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-primary btn-sm" disabled={busy === `plan-${ig.iglesiaId}`}
                            onClick={() => act(`plan-${ig.iglesiaId}`, () => apiFetch('/godmode/iglesias/plan', {
                              method: 'POST', body: JSON.stringify({ iglesiaId: ig.iglesiaId, plan: planDe(ig.iglesiaId, ig.plan) }),
                            }), 'Plan actualizado')}>
                            Cambiar plan
                          </button>
                          <button type="button" className="btn btn-secondary btn-sm" disabled={busy === `ext-${ig.iglesiaId}`}
                            onClick={() => act(`ext-${ig.iglesiaId}`, () => apiFetch('/godmode/iglesias/extender', {
                              method: 'POST', body: JSON.stringify({ iglesiaId: ig.iglesiaId, dias: 30 }),
                            }), 'Suscripción extendida 30 días')}>
                            +30 días
                          </button>
                          <button type="button" className="btn btn-secondary btn-sm" disabled={busy === `sus-${ig.iglesiaId}`}
                            onClick={() => act(`sus-${ig.iglesiaId}`, () => apiFetch('/godmode/iglesias/suspender', {
                              method: 'POST', body: JSON.stringify({ iglesiaId: ig.iglesiaId, suspender: !!ig.suscripcionActiva }),
                            }), ig.suscripcionActiva ? 'Iglesia suspendida' : 'Iglesia reactivada')}>
                            {ig.suscripcionActiva ? 'Suspender' : 'Reactivar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className={`card${collapsed.has('usuarios') ? ' gm-collapsed' : ''}`} id="usuarios" style={{ scrollMarginTop: 16 }}>
              {cardHead('usuarios', 'Usuarios y cuentas')}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <input className="form-input" style={{ maxWidth: 280 }} placeholder="Buscar por nombre o email…"
                  value={uq} onChange={e => setUq(e.target.value)} />
                <select className="form-input" style={{ minWidth: 180 }} value={uIglesia} onChange={e => setUIglesia(e.target.value)}>
                  <option value="">Todas las iglesias</option>
                  {(data.billing || []).map(b => (
                    <option key={b.iglesiaId} value={b.iglesiaId}>{opcionIglesia(b)}</option>
                  ))}
                </select>
              </div>
              {usuarios.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin usuarios para mostrar con ese filtro.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Usuario</th><th>Iglesia</th><th>Rol</th><th>Plan</th><th>Alta</th><th>Estado</th><th>Acciones</th>
                </tr></thead><tbody>
                  {usuarios.map(u => (
                    <tr key={u.id}>
                      <td>{u.nombre || '—'}<br /><span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{u.email}</span></td>
                      <td><IglesiaTag nombre={u.iglesia} id={u.iglesiaId} /></td>
                      <td>{u.rol}</td>
                      <td>{u.plan || '—'}</td>
                      <td>{fecha(u.createdAt)}</td>
                      <td>{u.es_superadmin ? 'Superadmin' : u.activo ? 'Activo' : 'Desactivado'}</td>
                      <td>
                        {!u.es_superadmin && (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-secondary btn-sm" disabled={busy === `uact-${u.id}`}
                              onClick={() => act(`uact-${u.id}`, () => apiFetch('/godmode/usuarios/activo', {
                                method: 'POST', body: JSON.stringify({ userId: u.id, activo: !u.activo }),
                              }), u.activo ? 'Usuario desactivado' : 'Usuario activado')}>
                              {u.activo ? 'Desactivar' : 'Activar'}
                            </button>
                            <button type="button" className="btn btn-secondary btn-sm" disabled={busy === `urev-${u.id}`}
                              onClick={() => act(`urev-${u.id}`, () => apiFetch('/godmode/usuarios/revocar-sesiones', {
                                method: 'POST', body: JSON.stringify({ userId: u.id }),
                              }), 'Sesiones revocadas')}>
                              Revocar sesiones
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className={`card${collapsed.has('pagos') ? ' gm-collapsed' : ''}`} id="pagos" style={{ scrollMarginTop: 16 }}>
              {cardHead('pagos', 'Pagos recientes')}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                {[
                  ['Stripe', 'https://dashboard.stripe.com', 'stripe'],
                  ['PayPal', 'https://www.paypal.com', 'paypal'],
                  ['Mercado Pago', 'https://www.mercadopago.com.ar', 'mercadopago'],
                ].map(([label, href, slug]) => (
                  <a key={slug} href={href} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 7, textDecoration: 'none' }}>
                    <img src={`${import.meta.env.BASE_URL}vendor-logos/${slug}.svg`} alt="" width="16" height="16" style={{ display: 'block' }} />
                    {label}
                  </a>
                ))}
              </div>
              {(data.recentPayments || []).length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>Sin pagos registrados todavía.</p>
              ) : (
                <div className="table-wrap" style={{ marginBottom: 14 }}><table><thead><tr>
                  <th>Iglesia</th><th>Último pago</th>
                </tr></thead><tbody>
                  {(data.recentPayments || []).map((p, i) => (
                    <tr key={i}><td><IglesiaTag nombre={p.iglesia} id={p.iglesiaId ?? p.iglesiaid} /></td><td>{p.ultimoPago || '—'}</td></tr>
                  ))}
                </tbody></table></div>
              )}
              <h4 style={{ marginBottom: 8 }}>Suscripciones Mercado Pago</h4>
              {(data.suscripciones || []).length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin suscripciones MP todavía (modo test).</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Iglesia</th><th>Plan</th><th>Estado</th><th>Monto</th><th>Próximo cobro</th>
                </tr></thead><tbody>
                  {(data.suscripciones || []).map(s => (
                    <tr key={s.id}>
                      <td><IglesiaTag nombre={s.iglesia} id={s.iglesia_id} /></td><td>{s.plan}</td><td>{s.estado}</td>
                      <td>{s.monto_ars ? `$${s.monto_ars}` : s.monto_usd ? `US$${s.monto_usd}` : '—'}</td>
                      <td>{fecha(s.proximo_cobro_at)}</td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className={`card${collapsed.has('promo') ? ' gm-collapsed' : ''}`} id="promo" style={{ scrollMarginTop: 16 }}>
              {cardHead('promo', 'Códigos promo')}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 14 }}>
                {[
                  ['Código', 'code', 'text'],
                  ['Días extra', 'dias_extra', 'number'],
                  ['Descuento (%)', 'descuento_porcentaje', 'number'],
                  ['Duración (meses)', 'duracion_meses', 'number'],
                  ['Usos máx. (0 = ∞)', 'max_usos', 'number'],
                  ['Vence (opcional)', 'expiresAt', 'date'],
                ].map(([label, key, type]) => (
                  <label key={key} style={{ display: 'grid', gap: 4, fontSize: 12, color: 'var(--text-muted)' }}>
                    {label}
                    <input type={type} className="form-input" style={{ minWidth: 120, textTransform: key === 'code' ? 'uppercase' : undefined }}
                      value={promoForm[key]}
                      onChange={e => setPromoForm(f => ({ ...f, [key]: type === 'number' ? (parseInt(e.target.value) || 0) : e.target.value }))} />
                  </label>
                ))}
                <button type="button" className="btn btn-primary btn-sm" disabled={busy === 'promo-create'}
                  onClick={() => act('promo-create', async () => {
                    if (!promoForm.code.trim()) throw new Error('Ingresá un código')
                    await apiFetch('/promo-codes', {
                      method: 'POST',
                      body: JSON.stringify({ code: promoForm.code.trim().toUpperCase(), dias_extra: promoForm.dias_extra, descuento_porcentaje: promoForm.descuento_porcentaje, duracion_meses: promoForm.duracion_meses, max_usos: promoForm.max_usos, expiresAt: promoForm.expiresAt || null }),
                    })
                    setPromoForm({ code: '', dias_extra: 0, descuento_porcentaje: 15, duracion_meses: 3, max_usos: 1, expiresAt: '' })
                  }, 'Código creado')}>
                  Crear código
                </button>
              </div>
              {promos.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin códigos promo creados.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Código</th><th>Beneficio</th><th>Usos</th><th>Enlace</th><th>Estado</th><th>Creado</th><th>Acción</th>
                </tr></thead><tbody>
                  {promos.map(c => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>{c.code}</td>
                      <td>{Number(c.descuento_porcentaje || 0) > 0 ? `${c.descuento_porcentaje}% OFF por ${c.duracion_meses || 0} meses` : `${c.dias_extra || 0} días extra`}</td>
                      <td>{c.usos || 0}/{Number(c.max_usos || 0) === 0 ? '∞' : c.max_usos}</td>
                      <td>
                        <button type="button" className="btn btn-secondary btn-sm"
                          onClick={async () => { try { await navigator.clipboard.writeText(inviteLink(c.code)); toast.success('Enlace copiado') } catch { toast.error('No se pudo copiar el enlace') } }}>
                          Copiar enlace
                        </button>
                      </td>
                      <td>{c.disponible ? 'Disponible' : Number(c.activo ?? 1) !== 1 ? 'Desactivado' : 'Usado'}</td>
                      <td>{fecha(c.createdAt)}</td>
                      <td>
                        <button type="button" className="btn btn-secondary btn-sm" disabled={busy === `promo-toggle-${c.id}`}
                          onClick={() => act(`promo-toggle-${c.id}`, () => apiFetch('/promo-codes/toggle', {
                            method: 'POST', body: JSON.stringify({ id: c.id, activo: Number(c.activo ?? 1) !== 1 }),
                          }), Number(c.activo ?? 1) !== 1 ? 'Código activado' : 'Código desactivado')}>
                          {Number(c.activo ?? 1) !== 1 ? 'Activar' : 'Desactivar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className={`card${collapsed.has('tickets') ? ' gm-collapsed' : ''}`} id="tickets" style={{ scrollMarginTop: 16 }}>
              {cardHead('tickets', 'Tickets de soporte recientes')}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <input className="form-input" style={{ maxWidth: 260 }} placeholder="Buscar en tickets…"
                  value={tkQ} onChange={e => setTkQ(e.target.value)} />
                <select className="form-input" style={{ minWidth: 150 }} value={tkUrgencia} onChange={e => setTkUrgencia(e.target.value)}>
                  <option value="ALL">Todas las urgencias</option>
                  <option value="ALTA">ALTA</option>
                  <option value="NORMAL">NORMAL</option>
                  <option value="BAJA">BAJA</option>
                </select>
                {(tkQ || tkUrgencia !== 'ALL') && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setTkQ(''); setTkUrgencia('ALL') }}>Limpiar filtros</button>
                )}
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Mostrando {ticketsFiltrados.length} de {tickets.length}</p>
              {ticketsFiltrados.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin tickets para ese filtro.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>#</th><th>Iglesia</th><th>Categoría</th><th>Urgencia</th><th>Detalle</th><th>Estado</th><th>Fecha</th>
                </tr></thead><tbody>
                  {ticketsFiltrados.map(t => (
                    <tr key={t.id}>
                      <td>{t.id}</td><td><IglesiaTag nombre={t.iglesia} id={t.iglesiaId} /></td><td>{t.categoria}</td><td>{t.urgencia}</td>
                      <td>{String(t.detalle || '').slice(0, 90)}</td><td>{t.estado}</td><td>{fecha(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className={`card${collapsed.has('correo') ? ' gm-collapsed' : ''}`} id="correo" style={{ scrollMarginTop: 16 }}>
              {cardHead('correo', 'Inbox central')}
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>
                {data.mailboxHint?.ownerInboxConfigured
                  ? `Owner inbox: ${data.mailboxHint.ownerInbox}`
                  : 'OWNER_REPORTS_EMAIL no está configurado todavía.'}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <select className="form-input" value={alias} onChange={e => setAlias(e.target.value)} style={{ minWidth: 140 }}>
                  {(data.contactMail?.aliases || []).map(item => (
                    <option key={item.key} value={item.key}>{item.label}</option>
                  ))}
                </select>
                <select className="form-input" value={mode} onChange={e => setMode(e.target.value)} style={{ minWidth: 140 }}>
                  <option value="outbound">Smoke outbound</option>
                  <option value="inbound">Smoke inbound</option>
                </select>
                <button type="button" className="btn btn-primary btn-sm" onClick={sendMailTest}>Ejecutar</button>
              </div>
              {!!mailMsg && <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-2)' }}>{mailMsg}</div>}
            </div>

            <div className={`card${collapsed.has('contacto') ? ' gm-collapsed' : ''}`} id="contacto" style={{ scrollMarginTop: 16 }}>
              {cardHead('contacto', 'Estado de contacto')}
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                Fallback actual: {data.contactMail?.adminFallbackEmail || 'admin@churchsystem.com.ar'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
                {(data.contactMail?.aliases || []).map(item => (
                  <div key={item.key} style={{ padding: '10px 12px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)' }}>
                    <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>{item.label}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>{item.publicEmail}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.5 }}>
                      Destino: {item.targetEmail}
                      <br />
                      {item.usingFallback ? 'Fallback admin activo' : `Configurado via ${item.resolvedFrom}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`card${collapsed.has('planes') ? ' gm-collapsed' : ''}`} id="planes" style={{ scrollMarginTop: 16 }}>
              {cardHead('planes', 'Planes en uso')}
              {(data.plans || []).map(p => <div key={p.plan} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{p.plan}</span><b>{p.total}</b></div>)}
            </div>

            <div className={`card${collapsed.has('auditoria') ? ' gm-collapsed' : ''}`} id="auditoria" style={{ scrollMarginTop: 16 }}>
              {cardHead('auditoria', 'Auditoría GodMode')}
              {audit.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin movimientos de auditoría todavía.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th>
                </tr></thead><tbody>
                  {audit.map(a => (
                    <tr key={a.id}>
                      <td>{a.creado_at ? String(a.creado_at).slice(0, 16).replace('T', ' ') : '—'}</td>
                      <td>{a.email || `#${a.usuario_id}`}</td>
                      <td>{a.accion}</td>
                      <td>{JSON.stringify(a.detalle || {}).slice(0, 120)}{a.iglesiaId ? <><br /><IglesiaTag nombre={a.iglesia} id={a.iglesiaId} /></> : null}</td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className={`card${collapsed.has('actividad') ? ' gm-collapsed' : ''}`} id="actividad" style={{ scrollMarginTop: 16 }}>
              {cardHead('actividad', 'Actividad reciente (todas las iglesias)')}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <input className="form-input" style={{ maxWidth: 240 }} placeholder="Buscar usuario, iglesia, acción…"
                  value={actQ} onChange={e => setActQ(e.target.value)} />
                <select className="form-input" style={{ minWidth: 160 }} value={actAccion} onChange={e => setActAccion(e.target.value)}>
                  <option value="">Todas las acciones</option>
                  {actAcciones.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
                <select className="form-input" style={{ minWidth: 180 }} value={actIglesia} onChange={e => setActIglesia(e.target.value)}>
                  <option value="">Todas las iglesias</option>
                  {(data.billing || []).map(b => (
                    <option key={b.iglesiaId} value={b.iglesiaId}>{opcionIglesia(b)}</option>
                  ))}
                </select>
                <select className="form-input" style={{ minWidth: 150 }} value={actRango} onChange={e => setActRango(e.target.value)}>
                  <option value="todo">Todo el tiempo</option>
                  <option value="hoy">Hoy</option>
                  <option value="7d">Últimos 7 días</option>
                  <option value="30d">Últimos 30 días</option>
                </select>
                {(actQ || actAccion || actIglesia || actRango !== 'todo') && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={limpiarAct}>Limpiar filtros</button>
                )}
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Mostrando {actividadFiltrada.length} de {actividad.length}</p>
              {actividadFiltrada.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin actividad para ese filtro.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Fecha</th><th>Iglesia</th><th>Usuario</th><th>Acción</th><th>Entidad</th>
                </tr></thead><tbody>
                  {actividadFiltrada.map(a => (
                    <tr key={a.id}>
                      <td>{a.createdAt ? String(a.createdAt).slice(0, 16).replace('T', ' ') : '—'}</td>
                      <td><IglesiaTag nombre={a.iglesia} id={a.iglesiaId} /></td>
                      <td>{a.usuario || '—'}</td>
                      <td>{a.action}</td>
                      <td>{a.entity || '—'}</td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className={`card${collapsed.has('oauth') ? ' gm-collapsed' : ''}`} id="oauth" style={{ scrollMarginTop: 16 }}>
              {cardHead('oauth', 'Cuentas OAuth vinculadas')}
              <div className="table-wrap"><table><thead><tr><th>Email</th><th>Iglesia</th><th>Proveedor</th></tr></thead><tbody>
                {(data.oauthAccounts || []).slice(0, 20).map(r => <tr key={r.id}><td>{r.email}</td><td><IglesiaTag nombre={r.iglesia} id={r.iglesiaId} /></td><td>{r.oauth_provider}</td></tr>)}
              </tbody></table></div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
