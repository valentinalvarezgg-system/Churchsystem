import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Menu from '../components/Menu.jsx'
import Icons from '../components/Icons.jsx'
import { apiFetch } from '../services/api.js'
import { useOrientation } from '../hooks/useOrientation.js'

// Árbol genealógico de discipulado: quién discipuló a quién, como un árbol
// familiar. Datos: GET /discipulado/arbol ({ nodos, links, raices }).
// Las relaciones se cargan en Discipulado; esta página solo las visualiza.

const ETAPAS = ['NUEVO_CREYENTE', 'CONSOLIDADO', 'DISCIPULO', 'LIDER', 'MINISTRO']
const ETAPA_LABEL = {
  NUEVO_CREYENTE: 'Nuevo creyente',
  CONSOLIDADO: 'Consolidado',
  DISCIPULO: 'Discípulo',
  LIDER: 'Líder',
  MINISTRO: 'Ministro',
}
const ETAPA_COLOR = {
  NUEVO_CREYENTE: 'var(--c-info)', CONSOLIDADO: 'var(--c-warning)',
  DISCIPULO: 'var(--c-success)', LIDER: 'var(--c-purple)', MINISTRO: 'var(--c-danger)',
}
const ETAPA_BG = {
  NUEVO_CREYENTE: 'var(--c-info-bg)', CONSOLIDADO: 'var(--c-warning-bg)',
  DISCIPULO: 'var(--c-success-bg)', LIDER: 'var(--c-purple-bg)', MINISTRO: 'var(--c-danger-bg)',
}

const toggleBtnStyle = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  width: 28, height: 28, borderRadius: 8, flexShrink: 0, cursor: 'pointer',
  border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-muted)',
}

function nombreCompleto(n) {
  return `${n?.nombre || ''} ${n?.apellido || ''}`.trim()
}
function iniciales(n) {
  return (((n?.nombre || '')[0] || '') + ((n?.apellido || '')[0] || '')).toUpperCase() || '?'
}
function stageLabel(code) {
  return ETAPA_LABEL[code] || code || 'Sin etapa'
}
function sinAcentos(s) {
  return (s || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}
function Avatar({ nodo, size = 34 }) {
  const color = ETAPA_COLOR[nodo.estadoEspiritual] || 'var(--text-muted)'
  return (
    <span style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      background: ETAPA_BG[nodo.estadoEspiritual] || 'var(--bg-2)',
      color, border: `1px solid ${color}`,
      fontSize: size >= 44 ? 16 : 12, fontWeight: 700,
    }}>{iniciales(nodo)}</span>
  )
}
function EtapaChip({ code }) {
  const color = ETAPA_COLOR[code] || 'var(--text-muted)'
  return (
    <span style={{
      display: 'inline-block', fontSize: 10, fontWeight: 600, padding: '1px 7px',
      borderRadius: 20, background: ETAPA_BG[code] || 'var(--bg-2)', color,
    }}>{stageLabel(code)}</span>
  )
}

export default function MapaGrupos() {
  const navigate = useNavigate()
  const { isPhone } = useOrientation()
  const [data, setData] = useState({ nodos: [], links: [], raices: [] })
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const [collapsed, setCollapsed] = useState({})
  const [query, setQuery] = useState('')

  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const r = await apiFetch('/discipulado/arbol')
        if (vivo && r) setData({ nodos: r.nodos || [], links: r.links || [], raices: r.raices || [] })
        if (vivo && r?.nodos?.length) {
          const paramPersona = Number(new URLSearchParams(window.location.search).get('persona'))
          const inicial = r.nodos.find(n => Number(n.id) === paramPersona)
          setSelectedId(inicial ? inicial.id : r.nodos[0].id)
        }
      } catch {}
      if (vivo) setLoading(false)
    })()
    return () => { vivo = false }
  }, [])

  const { byId, childrenById, parentById, roots, activeLinks } = useMemo(() => {
    const byId = new Map(data.nodos.map(n => [n.id, n]))
    const activeLinks = (data.links || []).filter(l => l.activo)
    const childrenById = new Map()
    const parentById = new Map()
    activeLinks.forEach(l => {
      if (!byId.has(l.discipuladorId) || !byId.has(l.discipuladoId)) return
      if (!childrenById.has(l.discipuladorId)) childrenById.set(l.discipuladorId, [])
      childrenById.get(l.discipuladorId).push(byId.get(l.discipuladoId))
      parentById.set(l.discipuladoId, l.discipuladorId)
    })
    const porNombre = (a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b), 'es')
    childrenById.forEach(list => list.sort(porNombre))
    const roots = data.nodos
      .filter(n => { const p = parentById.get(n.id); return !p || !byId.has(p) })
      .sort(porNombre)
    return { byId, childrenById, parentById, roots, activeLinks }
  }, [data])

  function descendientes(id, seen = new Set()) {
    if (seen.has(id)) return 0
    seen.add(id)
    let total = 0
    for (const hijo of childrenById.get(id) || []) {
      total += 1 + descendientes(hijo.id, new Set(seen))
    }
    return total
  }

  const selected = selectedId ? byId.get(selectedId) : null
  const mentorDe = selected ? byId.get(parentById.get(selected.id)) : null
  const discipulosDe = selected ? (childrenById.get(selected.id) || []) : []

  const queryNorm = sinAcentos(query.trim())
  const resultados = queryNorm
    ? data.nodos.filter(n => sinAcentos(nombreCompleto(n)).includes(queryNorm))
    : []
  const etapasPresentes = ETAPAS.filter(e => data.nodos.some(n => n.estadoEspiritual === e))

  function renderNode(nodo, path) {
    const hijos = childrenById.get(nodo.id) || []
    const hijosVisibles = hijos.filter(h => !path.has(h.id))
    const isCollapsed = !!collapsed[nodo.id]
    const isSel = selectedId === nodo.id
    const totalDesc = descendientes(nodo.id)
    return (
      <div key={nodo.id}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '5px 6px',
          borderRadius: 12,
          background: isSel ? 'var(--primary-soft)' : 'transparent',
          border: `1px solid ${isSel ? 'var(--primary)' : 'transparent'}`,
        }}>
          {hijos.length > 0 ? (
            <button type="button" style={toggleBtnStyle} aria-label={isCollapsed ? 'Expandir rama' : 'Contraer rama'}
              onClick={() => setCollapsed(p => ({ ...p, [nodo.id]: !p[nodo.id] }))}>
              <Icons.ChevronDown size={16} style={{ transform: isCollapsed ? 'rotate(-90deg)' : 'none', transition: 'transform .15s' }} />
            </button>
          ) : <span style={{ width: 28, flexShrink: 0 }} />}
          <button type="button" onClick={() => setSelectedId(nodo.id)}
            style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            <Avatar nodo={nodo} />
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {nombreCompleto(nodo)}
              </span>
              <EtapaChip code={nodo.estadoEspiritual} />
            </span>
            {hijos.length > 0 && (
              <span style={{ marginLeft: 'auto', flexShrink: 0, fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                {hijos.length} directos
              </span>
            )}
            {totalDesc > hijos.length && (
              <span style={{ flexShrink: 0, fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                {totalDesc} en su red
              </span>
            )}
          </button>
        </div>
        {!isCollapsed && hijosVisibles.length > 0 && (
          <div style={{ marginLeft: 20, paddingLeft: 16, borderLeft: '2px solid var(--border)', marginTop: 2 }}>
            {hijosVisibles.map(h => renderNode(h, new Set([...path, nodo.id])))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="layout"><Menu />
      <main className="main" style={{ padding: isPhone ? 16 : 24 }}>
        <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 className="page-title">
              <span style={{ display: 'inline-flex', verticalAlign: '-3px', marginRight: 8 }}><Icons.Users size={22} /></span>
              Árbol genealógico
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>
              {loading
                ? 'Cargando árbol...'
                : `${data.nodos.length} personas · ${activeLinks.length} relaciones activas · ${roots.length} raíces`}
            </p>
          </div>
          <div style={{ position: 'relative', width: isPhone ? '100%' : 260 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
              <Icons.Search size={16} />
            </span>
            <input className="form-input" style={{ paddingLeft: 34 }} placeholder="Buscar persona..."
              value={query} onChange={e => setQuery(e.target.value)} />
          </div>
        </div>

        {!loading && etapasPresentes.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {etapasPresentes.map(e => (
              <span key={e} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600,
                padding: '3px 10px', borderRadius: 20,
                background: ETAPA_BG[e], color: ETAPA_COLOR[e], border: `1px solid ${ETAPA_COLOR[e]}`,
              }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: ETAPA_COLOR[e] }} />
                {stageLabel(e)}
              </span>
            ))}
          </div>
        )}

        {loading && (
          <div className="card" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
            Cargando árbol...
          </div>
        )}

        {!loading && data.nodos.length === 0 && (
          <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
            <div style={{
              width: 72, height: 72, margin: '0 auto 16px', borderRadius: '50%',
              background: 'var(--primary-soft)', color: 'var(--primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}><Icons.Users size={34} /></div>
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 8px' }}>Todavía no hay relaciones de discipulado</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 460, margin: '0 auto', lineHeight: 1.5 }}>
              Este árbol se construye solo cuando registrás quién discipuló a quién.
              Las relaciones se cargan en Discipulado, y acá aparecen como un árbol familiar.
            </p>
            <button type="button" className="btn btn-primary" style={{ marginTop: 18 }} onClick={() => navigate('/discipulado')}>
              Ir a Discipulado
            </button>
          </div>
        )}

        {!loading && data.nodos.length > 0 && queryNorm && (
          <div className="card" style={{ padding: 8 }}>
            {resultados.length === 0 ? (
              <p style={{ padding: '16px 12px', color: 'var(--text-muted)', fontSize: 13 }}>Sin resultados para “{query.trim()}”</p>
            ) : resultados.map(n => {
              const mentor = byId.get(parentById.get(n.id))
              return (
                <button key={n.id} type="button"
                  onClick={() => { setSelectedId(n.id); setQuery('') }}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: '8px 10px', borderRadius: 10 }}>
                  <Avatar nodo={n} />
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span style={{ display: 'block', fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{nombreCompleto(n)}</span>
                    <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>
                      {mentor ? `Discipulado por ${nombreCompleto(mentor)}` : 'Raíz: discipula a otros'}
                    </span>
                  </span>
                  <EtapaChip code={n.estadoEspiritual} />
                </button>
              )
            })}
          </div>
        )}

        {!loading && data.nodos.length > 0 && !queryNorm && (
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexDirection: isPhone ? 'column' : 'row' }}>
            <div className="card" style={{ flex: 1, minWidth: 0, width: '100%', padding: 18, overflowX: 'auto' }}>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14, lineHeight: 1.5 }}>
                El árbol crece desde las raíces — quienes discipulan sin haber sido discipulados en la iglesia — hacia sus discípulos y los discípulos de sus discípulos. Tocá una persona para ver a su mentor y a quienes discipula.
              </p>
              {roots.map(r => renderNode(r, new Set()))}
            </div>

            {selected && (
              <aside className="card" style={{
                width: isPhone ? '100%' : 300, flexShrink: 0, padding: 18,
                position: isPhone ? 'static' : 'sticky', top: 16,
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
                  <Avatar nodo={selected} size={44} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{nombreCompleto(selected)}</div>
                    <EtapaChip code={selected.estadoEspiritual} />
                  </div>
                  <button type="button" aria-label="Cerrar detalle" onClick={() => setSelectedId(null)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 18, lineHeight: 1, padding: 2 }}>
                    <Icons.X size={18} />
                  </button>
                </div>

                {(selected.bautizadoAgua || selected.bautizadoEspiritu || selected.discipuladoCompletado) && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                    {selected.bautizadoAgua && <span style={{ fontSize: 11, background: 'var(--c-info-bg)', color: 'var(--c-info)', padding: '2px 8px', borderRadius: 20 }}>Bautizado en agua</span>}
                    {selected.bautizadoEspiritu && <span style={{ fontSize: 11, background: 'var(--c-purple-bg)', color: 'var(--c-purple)', padding: '2px 8px', borderRadius: 20 }}>Bautizado en el Espíritu</span>}
                    {selected.discipuladoCompletado && <span style={{ fontSize: 11, background: 'var(--c-success-bg)', color: 'var(--c-success)', padding: '2px 8px', borderRadius: 20 }}>Discipulado completo</span>}
                  </div>
                )}

                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px', color: 'var(--text-muted)', marginBottom: 6 }}>
                    Fue discipulado por
                  </div>
                  {mentorDe ? (
                    <button type="button" onClick={() => setSelectedId(mentorDe.id)}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                      <Avatar nodo={mentorDe} size={28} />
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>{nombreCompleto(mentorDe)}</span>
                    </button>
                  ) : (
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Es una raíz en el árbol.</span>
                  )}
                </div>

                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px', color: 'var(--text-muted)', marginBottom: 6 }}>
                    Discipula a ({discipulosDe.length})
                  </div>
                  {discipulosDe.length === 0 ? (
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Todavía no discipula a nadie.</span>
                  ) : discipulosDe.map(h => (
                    <button key={h.id} type="button" onClick={() => setSelectedId(h.id)}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0' }}>
                      <Avatar nodo={h} size={28} />
                      <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', flex: 1 }}>{nombreCompleto(h)}</span>
                      <EtapaChip code={h.estadoEspiritual} />
                    </button>
                  ))}
                </div>

                {descendientes(selected.id) > 0 && (
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
                    Su red de discipulado suma {descendientes(selected.id)} personas entre discípulos, discípulos de discípulos y siguientes generaciones.
                  </p>
                )}

                <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/discipulado')}>
                  Gestionar relaciones en Discipulado
                </button>
              </aside>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
