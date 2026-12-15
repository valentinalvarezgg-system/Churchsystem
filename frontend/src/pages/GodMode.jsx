import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutDashboard, ArrowLeftRight, Building2, Users, CreditCard, Server, LifeBuoy, Mail, AtSign, ScrollText, ShieldCheck, KeyRound, LogOut, ArrowLeft, Tag, Layers, Menu as MenuIcon } from 'lucide-react'
import BrandLogo from '../components/BrandLogo.jsx'
import { apiFetch, clearAuthToken, getRefreshToken } from '../services/api.js'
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
  const [busy, setBusy] = useState('')
  const [sbOpen, setSbOpen] = useState(false)
  const [active, setActive] = useState('resumen')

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
  const iglesias = (data?.billing || []).filter(b =>
    !q.trim() || String(b.iglesia || '').toLowerCase().includes(q.trim().toLowerCase())
  )
  const planesIglesia = PLANES
    .map(p => ({ p, n: (data?.billing || []).filter(b => (b.plan || '') === p).length }))
    .filter(x => x.n > 0)
  const services = data?.services || {}
  const fecha = (v) => v ? String(v).slice(0, 10) : '—'

  return (
    <div className="layout">
      <GodModeSidebar
        open={sbOpen}
        active={active}
        onGo={goTo}
        onPromo={() => { setSbOpen(false); navigate('/promo-codes') }}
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
          <div className="page-shell">
            <div id="resumen" className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 12, scrollMarginTop: 16 }}>
              <Kpi label="Usuarios" value={data.kpis.totalUsers} />
              <Kpi label="Iglesias" value={data.kpis.totalChurches} />
              <Kpi label="Con pago" value={data.kpis.paidChurches} />
              <Kpi label="Sin pago" value={data.kpis.unpaidChurches} />
            </div>

            <div className="card" id="servicios" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Servicios</h3>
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

            <div className="card" id="transferencias" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Transferencias pendientes</h3>
              {pendientes.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin transferencias pendientes de aprobación.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Iglesia</th><th>Plan</th><th>Monto</th><th>Fecha</th><th>Acción</th>
                </tr></thead><tbody>
                  {pendientes.map(t => (
                    <tr key={t.iglesiaId}>
                      <td>{t.iglesia || `#${t.iglesiaId}`}</td>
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

            <div className="card" id="iglesias" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Iglesias</h3>
              {planesIglesia.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  {planesIglesia.map(({ p, n }) => (
                    <span key={p} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--surface)' }}>{p}: <b>{n}</b></span>
                  ))}
                </div>
              )}
              <input className="form-input" style={{ maxWidth: 320, marginBottom: 12 }} placeholder="Buscar iglesia…"
                value={q} onChange={e => setQ(e.target.value)} />
              {iglesias.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin iglesias para mostrar.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Iglesia</th><th>Alta</th><th>Plan</th><th>Pago</th><th>Vence</th><th>Activa</th><th>Acciones</th>
                </tr></thead><tbody>
                  {iglesias.map(ig => (
                    <tr key={ig.iglesiaId}>
                      <td>{ig.iglesia || `#${ig.iglesiaId}`}</td>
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

            <div className="card" id="usuarios" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Usuarios y cuentas</h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <input className="form-input" style={{ maxWidth: 280 }} placeholder="Buscar por nombre o email…"
                  value={uq} onChange={e => setUq(e.target.value)} />
                <select className="form-input" style={{ minWidth: 180 }} value={uIglesia} onChange={e => setUIglesia(e.target.value)}>
                  <option value="">Todas las iglesias</option>
                  {(data.billing || []).map(b => (
                    <option key={b.iglesiaId} value={b.iglesiaId}>{b.iglesia || `#${b.iglesiaId}`}</option>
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
                      <td>{u.iglesia || '—'}</td>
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

            <div className="card" id="pagos" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Pagos recientes</h3>
              {(data.recentPayments || []).length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>Sin pagos registrados todavía.</p>
              ) : (
                <div className="table-wrap" style={{ marginBottom: 14 }}><table><thead><tr>
                  <th>Iglesia</th><th>Último pago</th>
                </tr></thead><tbody>
                  {(data.recentPayments || []).map((p, i) => (
                    <tr key={i}><td>{p.iglesia || `#${p.iglesiaId ?? p.iglesiaid}`}</td><td>{p.ultimoPago || '—'}</td></tr>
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
                      <td>{s.iglesia || `#${s.iglesia_id}`}</td><td>{s.plan}</td><td>{s.estado}</td>
                      <td>{s.monto_ars ? `$${s.monto_ars}` : s.monto_usd ? `US$${s.monto_usd}` : '—'}</td>
                      <td>{fecha(s.proximo_cobro_at)}</td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className="card" id="tickets" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Tickets de soporte recientes</h3>
              {tickets.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin tickets cargados.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>#</th><th>Iglesia</th><th>Categoría</th><th>Urgencia</th><th>Detalle</th><th>Estado</th><th>Fecha</th>
                </tr></thead><tbody>
                  {tickets.map(t => (
                    <tr key={t.id}>
                      <td>{t.id}</td><td>{t.iglesia || `#${t.iglesiaId}`}</td><td>{t.categoria}</td><td>{t.urgencia}</td>
                      <td>{String(t.detalle || '').slice(0, 90)}</td><td>{t.estado}</td><td>{fecha(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className="card" id="correo" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Inbox central</h3>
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

            <div className="card" id="contacto" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Estado de contacto</h3>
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

            <div className="card" id="planes" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Planes en uso</h3>
              {(data.plans || []).map(p => <div key={p.plan} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{p.plan}</span><b>{p.total}</b></div>)}
            </div>

            <div className="card" id="auditoria" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Auditoría GodMode</h3>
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
                      <td>{JSON.stringify(a.detalle || {}).slice(0, 120)}</td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className="card" id="actividad" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Actividad reciente (todas las iglesias)</h3>
              {actividad.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin actividad registrada todavía.</p>
              ) : (
                <div className="table-wrap"><table><thead><tr>
                  <th>Fecha</th><th>Iglesia</th><th>Usuario</th><th>Acción</th><th>Entidad</th>
                </tr></thead><tbody>
                  {actividad.map(a => (
                    <tr key={a.id}>
                      <td>{a.createdAt ? String(a.createdAt).slice(0, 16).replace('T', ' ') : '—'}</td>
                      <td>{a.iglesia || '—'}</td>
                      <td>{a.usuario || '—'}</td>
                      <td>{a.action}</td>
                      <td>{a.entity || '—'}</td>
                    </tr>
                  ))}
                </tbody></table></div>
              )}
            </div>

            <div className="card" id="oauth" style={{ scrollMarginTop: 16 }}>
              <h3 style={{ marginBottom: 10 }}>Cuentas OAuth vinculadas</h3>
              <div className="table-wrap"><table><thead><tr><th>Email</th><th>Iglesia</th><th>Proveedor</th></tr></thead><tbody>
                {(data.oauthAccounts || []).slice(0, 20).map(r => <tr key={r.id}><td>{r.email}</td><td>{r.iglesia || '—'}</td><td>{r.oauth_provider}</td></tr>)}
              </tbody></table></div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
