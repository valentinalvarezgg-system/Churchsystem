import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Menu from '../components/Menu.jsx'
import Icons from '../components/Icons.jsx'
import { apiFetch } from '../services/api.js'
import { useOrientation } from '../hooks/useOrientation.js'
import { makeI18n } from '../lib/i18n.js'

const MG_I18N = {
  es: { title:'Árbol genealógico', arbol:'Árbol', red:'Red de personas y grupos', buscar:'Buscar persona...',
    irDiscipulado:'Ir a Discipulado', verArbol:'Ver en el árbol', abrirGrupos:'Abrir en Grupos', verPerfil:'Ver perfil completo',
    cargando:'Cargando árbol...', sinRel:'Todavía no hay relaciones de discipulado', sinRelTxt:'Este árbol se construye solo cuando registrás quién discipuló a quién.',
    discipuladoPor:'Discipulado por', raiz:'Raíz: discipula a otros', discipulaA:'Discipula a', sinDiscipulos:'Todavía no discipula a nadie',
    bautizadoAgua:'Bautizado en agua', bautizadoEsp:'Bautizado en el Espíritu', discipuladoCompl:'Discipulado completo',
    fueDiscipulado:'Fue discipulado por', raizTxt:'Es una raíz en el árbol.', redSuma:'Su red de discipulado suma', personas:'personas',
    gestionar:'Gestionar relaciones en Discipulado', telefono:'Teléfono', email:'Email', estado:'Estado', grupo:'Grupo', culto:'Culto',
    ingreso:'Ingreso', lider:'Líder', miembros:'Miembros', sinMiembros:'Todavía no tiene miembros', sinLider:'Sin líder asignado',
    sinCulto:'Sin culto asignado', descripcion:'Descripción' },
  pt: { title:'Árvore genealógica', arbol:'Árvore', red:'Rede de pessoas e grupos', buscar:'Buscar pessoa...',
    irDiscipulado:'Ir para Discipulado', verArbol:'Ver na árvore', abrirGrupos:'Abrir em Grupos', verPerfil:'Ver perfil completo',
    cargando:'Carregando árvore...', sinRel:'Ainda não há relações de discipulado', sinRelTxt:'Esta árvore se constrói só quando você registra quem discipulou quem.',
    discipuladoPor:'Discipulado por', raiz:'Raiz: discipula a outros', discipulaA:'Discipula a', sinDiscipulos:'Todavía não discipula a ninguém',
    bautizadoAgea:'Batizado em água', bautizadoEsp:'Batizado no Espírito', discipuladoCompl:'Discipulado completo',
    fueDiscipulado:'Foi discipulado por', raizTxt:'É uma raiz na árvore.', redSuma:'Sua rede de discipulado soma', pessoas:'pessoas',
    gestionar:'Gerenciar relações em Discipulado', telefono:'Telefone', email:'Email', estado:'Estado', grupo:'Grupo', culto:'Culto',
    ingreso:'Entrada', lider:'Líder', membros:'Membros', sinMiembros:'Ainda não tem membros', sinLider:'Sem líder atribuído',
    sinCulto:'Sem culto atribuído', descripcion:'Descrição' },
  en: { title:'Family Tree', arbol:'Tree', red:'Network of people and groups', buscar:'Search person...',
    irDiscipulado:'Go to Discipleship', verArbol:'View in tree', abrirGrupos:'Open in Groups', verPerfil:'View full profile',
    cargando:'Loading tree...', sinRel:'No discipleship relationships yet', sinRelTxt:'This tree is built only when you register who discipled whom.',
    discipuladoPor:'Discipled by', raiz:'Root: discipled others', discipulaA:'Discipled', sinDiscipulos:'Has not discipled anyone yet',
    bautizadoAgua:'Baptized in water', bautizadoEsp:'Baptized in the Spirit', discipuladoCompl:'Discipleship complete',
    fueDiscipulado:'Was discipled by', raizTxt:'Is a root in the tree.', redSuma:'His discipleship network totals', pessoas:'people',
    gestionar:'Manage relationships in Discipleship', telefono:'Phone', email:'Email', estado:'Status', grupo:'Group', culto:'Service',
    ingreso:'Joining', lider:'Leader', membros:'Members', sinMiembros:'No members yet', sinLider:'No leader assigned',
    sinCulto:'No service assigned', descripcion:'Description' },
}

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
function DatoFila({ label, value }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px', color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 14, color: 'var(--text)' }}>{value}</div>
    </div>
  )
}
function EtapaChip({ code }) {
  const color = ETAPA_COLOR[code] || 'var(--text-muted)'
  return (
    <span style={{
      display: 'inline-block', fontSize: 11, fontWeight: 600, padding: '1px 7px',
      borderRadius: 20, background: ETAPA_BG[code] || 'var(--bg-2)', color,
    }}>{stageLabel(code)}</span>
  )
}

// ── Red (grafo único de personas + grupos) ────────────────────────────
// Nodos: personas y grupos. Arcos: discipulado (mentor→discípulo),
// membresía (persona→grupo) y liderazgo (líder→grupo).
function construirRed(personas, grupos, linksActivos) {
  const nodes = []
  const byKey = new Map()
  ;(grupos || []).forEach(g => {
    const n = { key: `g:${g.id}`, type: 'grupo', id: g.id, nombre: g.nombre || '', liderId: g.liderId || null, cultoDia: g.cultoDia || '', cultoTurno: g.cultoTurno || 0, descripcion: g.descripcion || '' }
    nodes.push(n); byKey.set(n.key, n)
  })
  ;(personas || []).forEach(p => {
    const n = { key: `p:${p.id}`, type: 'persona', id: p.id, nombre: p.nombre || '', apellido: p.apellido || '', estado: p.estado || '', estadoEspiritual: p.estadoEspiritual || '', grupoId: p.grupoId || null, grupoNombre: p.grupoNombre || '' }
    nodes.push(n); byKey.set(n.key, n)
  })
  const edges = []
  const pairKey = (a, b) => [a, b].sort().join('|')
  const liderPairs = new Set()
  ;(grupos || []).forEach(g => {
    if (g.liderId && byKey.has(`p:${g.liderId}`)) {
      const s = `p:${g.liderId}`, t = `g:${g.id}`
      edges.push({ s, t, type: 'lider' }); liderPairs.add(pairKey(s, t))
    }
  })
  ;(personas || []).forEach(p => {
    if (p.grupoId && byKey.has(`g:${p.grupoId}`)) {
      const s = `p:${p.id}`, t = `g:${p.grupoId}`
      if (!liderPairs.has(pairKey(s, t))) edges.push({ s, t, type: 'miembro' })
    }
  })
  ;(linksActivos || []).forEach(l => {
    const s = `p:${l.discipuladorId}`, t = `p:${l.discipuladoId}`
    if (byKey.has(s) && byKey.has(t)) edges.push({ s, t, type: 'discipulado' })
  })
  return { nodes, edges, byKey }
}

// Layout determinista: semillas por grupo (miembros orbitan su grupo) y
// relajación de fuerzas (repulsión + resortes + centro) precalculada.
function layoutRed(nodes, edges) {
  const pos = new Map()
  let seed = 1234567
  const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }
  const grupos = nodes.filter(n => n.type === 'grupo')
  const personas = nodes.filter(n => n.type === 'persona')
  grupos.forEach((g, i) => {
    const a = (i / Math.max(grupos.length, 1)) * Math.PI * 2
    pos.set(g.key, { x: Math.cos(a) * 250, y: Math.sin(a) * 250 })
  })
  const grupoPos = new Map(grupos.map(g => [g.id, pos.get(g.key)]))
  personas.forEach((p, i) => {
    const gp = p.grupoId ? grupoPos.get(p.grupoId) : null
    if (gp) {
      const a = rnd() * Math.PI * 2, r = 95 + rnd() * 55
      pos.set(p.key, { x: gp.x + Math.cos(a) * r, y: gp.y + Math.sin(a) * r })
    } else {
      const a = (i / Math.max(personas.length, 1)) * Math.PI * 2
      pos.set(p.key, { x: Math.cos(a) * 430, y: Math.sin(a) * 430 })
    }
  })
  const REST = { miembro: 95, discipulado: 140, lider: 75 }
  for (let iter = 0; iter < 170; iter++) {
    const disp = new Map(nodes.map(n => [n.key, { x: 0, y: 0 }]))
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = pos.get(nodes[i].key), b = pos.get(nodes[j].key)
        let dx = a.x - b.x, dy = a.y - b.y
        let d2 = dx * dx + dy * dy
        if (d2 < 0.01) { dx = rnd() - 0.5; dy = rnd() - 0.5; d2 = dx * dx + dy * dy }
        const d = Math.sqrt(d2)
        const f = Math.min(1600 / d2, 1.2)
        const ux = (dx / d) * f, uy = (dy / d) * f
        const da = disp.get(nodes[i].key), db = disp.get(nodes[j].key)
        da.x += ux; da.y += uy; db.x -= ux; db.y -= uy
      }
    }
    edges.forEach(e => {
      const a = pos.get(e.s), b = pos.get(e.t)
      if (!a || !b) return
      const dx = b.x - a.x, dy = b.y - a.y
      const d = Math.hypot(dx, dy) || 1
      const f = ((d - (REST[e.type] || 110)) / d) * 0.09
      const da = disp.get(e.s), db = disp.get(e.t)
      da.x += dx * f; da.y += dy * f; db.x -= dx * f; db.y -= dy * f
    })
    nodes.forEach(n => {
      const p = pos.get(n.key), d = disp.get(n.key)
      d.x += -p.x * 0.004; d.y += -p.y * 0.004
      const len = Math.hypot(d.x, d.y)
      const scale = len > 7 ? 7 / len : 1
      p.x += d.x * scale; p.y += d.y * scale
    })
  }
  return pos
}

function boundsDe(pos) {
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity
  pos.forEach(p => { minx = Math.min(minx, p.x); miny = Math.min(miny, p.y); maxx = Math.max(maxx, p.x); maxy = Math.max(maxy, p.y) })
  const pad = 90
  return { x: minx - pad, y: miny - pad, w: (maxx - minx) + pad * 2, h: (maxy - miny) + pad * 2 }
}

export function MapaGruposContenido({ onAbrirGrupo }) {
  const navigate = useNavigate()
  const { isPhone } = useOrientation()
  const [data, setData] = useState({ nodos: [], links: [], raices: [] })
  const t = makeI18n(MG_I18N)
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const [collapsed, setCollapsed] = useState({})
  const [query, setQuery] = useState('')
  const [vista, setVista] = useState('arbol') // 'arbol' | 'red'
  const [redData, setRedData] = useState(null)
  const [posiciones, setPosiciones] = useState(null)
  const [vb, setVb] = useState(null)
  const [redSel, setRedSel] = useState(null) // { type:'persona'|'grupo', id }
  const [perfil, setPerfil] = useState(null)
  const svgRef = useRef(null)
  const dragRef = useRef(null)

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

  // ── Vista Red: datos, layout y CV ──
  useEffect(() => {
    if (vista !== 'red' || redData) return
    let vivo = true
    ;(async () => {
      try {
        const [rp, rg] = await Promise.all([apiFetch('/personas?limit=1000'), apiFetch('/grupos')])
        if (vivo) setRedData({ personas: rp?.data || [], grupos: rg || [] })
      } catch {}
    })()
    return () => { vivo = false }
  }, [vista, redData])

  const red = useMemo(
    () => (redData ? construirRed(redData.personas, redData.grupos, activeLinks) : null),
    [redData, activeLinks],
  )

  useEffect(() => {
    if (!red || posiciones) return
    const pos = layoutRed(red.nodes, red.edges)
    setPosiciones(pos)
    setVb(boundsDe(pos))
  }, [red, posiciones])

  useEffect(() => {
    if (redSel?.type !== 'persona') { setPerfil(null); return }
    let vivo = true
    apiFetch(`/personas/${redSel.id}`).then(p => { if (vivo) setPerfil(p) }).catch(() => {})
    return () => { vivo = false }
  }, [redSel])

  const redSelKey = redSel ? `${redSel.type === 'grupo' ? 'g' : 'p'}:${redSel.id}` : null
  const redSelNode = redSelKey && red ? red.byKey.get(redSelKey) : null

  function svgPoint(e) {
    const svg = svgRef.current
    if (!svg || !vb) return null
    const r = svg.getBoundingClientRect()
    return { x: vb.x + (e.clientX - r.left) / r.width * vb.w, y: vb.y + (e.clientY - r.top) / r.height * vb.h }
  }
  function onNodeDown(e, key) {
    e.stopPropagation()
    const pt = svgPoint(e), orig = posiciones?.get(key)
    if (!pt || !orig) return
    dragRef.current = { kind: 'node', key, start: pt, orig: { ...orig }, moved: false }
  }
  function onSvgMove(e) {
    const d = dragRef.current
    if (!d) return
    const pt = svgPoint(e)
    if (!pt) return
    const dx = pt.x - d.start.x, dy = pt.y - d.start.y
    if (Math.hypot(dx, dy) > 2) d.moved = true
    if (d.kind === 'node') {
      setPosiciones(prev => { const m = new Map(prev); m.set(d.key, { x: d.orig.x + dx, y: d.orig.y + dy }); return m })
    } else if (d.kind === 'pan') {
      setVb(prev => (prev ? { ...prev, x: d.orig.x - dx, y: d.orig.y - dy } : prev))
    }
  }
  function onSvgUp() {
    const d = dragRef.current
    dragRef.current = null
    if (!d || d.moved) return
    if (d.kind === 'node') {
      const n = red?.byKey.get(d.key)
      if (n) setRedSel({ type: n.type, id: n.id })
    } else if (d.kind === 'pan') {
      setRedSel(null)
    }
  }
  function onSvgDown(e) {
    if (e.target !== svgRef.current) return
    const pt = svgPoint(e)
    if (!pt || !vb) return
    dragRef.current = { kind: 'pan', start: pt, orig: { x: vb.x, y: vb.y }, moved: false }
  }
  function zoomBy(factor) {
    if (!vb) return
    const nw = Math.max(160, Math.min(4000, vb.w * factor))
    const nh = vb.h * (nw / vb.w)
    const cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2
    setVb({ x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh })
  }

  const selected = selectedId ? byId.get(selectedId) : null
  const mentorDe = selected ? byId.get(parentById.get(selected.id)) : null
  const discipulosDe = selected ? (childrenById.get(selected.id) || []) : []

  // Relaciones del nodo elegido en la Red (desde los arcos del grafo)
  const redMentorNodo = redSelNode?.type === 'persona' && red
    ? red.byKey.get(red.edges.find(e => e.type === 'discipulado' && e.t === redSelNode.key)?.s) : null
  const redDiscipulos = redSelNode?.type === 'persona' && red
    ? red.edges.filter(e => e.type === 'discipulado' && e.s === redSelNode.key).map(e => red.byKey.get(e.t)).filter(Boolean) : []
  const redGrupoNodo = redSelNode?.type === 'persona' && red
    ? red.byKey.get(red.edges.find(e => (e.type === 'miembro' || e.type === 'lider') && e.s === redSelNode.key)?.t) : null
  const redEsLider = !!(redSelNode?.type === 'persona' && red && red.edges.some(e => e.type === 'lider' && e.s === redSelNode.key))
  const redMiembrosGrupo = redSelNode?.type === 'grupo' && red
    ? red.edges.filter(e => e.t === redSelNode.key && (e.type === 'miembro' || e.type === 'lider')).map(e => red.byKey.get(e.s)).filter(Boolean) : []
  function descendientesRed(key) {
    if (!red) return 0
    const seen = new Set([key]); const stack = [key]; let total = 0
    while (stack.length) {
      const cur = stack.pop()
      for (const e of red.edges) {
        if (e.type === 'discipulado' && e.s === cur && !seen.has(e.t)) { seen.add(e.t); total++; stack.push(e.t) }
      }
    }
    return total
  }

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
    <>
        <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 className="page-title">
              <span style={{ display: 'inline-flex', verticalAlign: '-3px', marginRight: 8 }}><Icons.Users size={22} /></span>
              {t('title')}
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>
              {loading
                ? t('cargando')
                : vista === 'red' && redData
                  ? `${redData.personas.length} personas · ${redData.grupos.length} grupos · ${activeLinks.length} relaciones de discipulado`
                  : `${data.nodos.length} personas · ${activeLinks.length} relaciones activas · ${roots.length} raíces`}
            </p>
          </div>
          <div style={{ position: 'relative', width: isPhone ? '100%' : 260 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'inline-flex' }}>
              <Icons.Search size={16} />
            </span>
            <input className="form-input" style={{ paddingLeft: 34 }} placeholder={t('buscar')}
              value={query} onChange={e => setQuery(e.target.value)} />
          </div>
        </div>

        {!loading && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            {[['arbol', 'Árbol'], ['red', 'Red de personas y grupos']].map(([v, l]) => (
              <button key={v} type="button" onClick={() => setVista(v)}
                style={{ padding: '8px 16px', borderRadius: 20, fontSize: 13, fontWeight: 700, cursor: 'pointer', minHeight: 38, border: `1px solid ${vista === v ? 'var(--primary)' : 'var(--border)'}`, background: vista === v ? 'var(--primary-soft)' : 'transparent', color: vista === v ? 'var(--primary)' : 'var(--text-2)' }}>
                {l}
              </button>
            ))}
          </div>
        )}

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
            {t('cargando')}
          </div>
        )}

        {!loading && vista === 'arbol' && data.nodos.length === 0 && (
          <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
            <div style={{
              width: 72, height: 72, margin: '0 auto 16px', borderRadius: '50%',
              background: 'var(--primary-soft)', color: 'var(--primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}><Icons.Users size={34} /></div>
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 8px' }}>{t('sinRel')}</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 460, margin: '0 auto', lineHeight: 1.5 }}>
              Este árbol se construye solo cuando registrás quién discipuló a quién.
              Las relaciones se cargan en Discipulado, y acá aparecen como un árbol familiar.
            </p>
            <button type="button" className="btn btn-primary" style={{ marginTop: 18 }} onClick={() => navigate('/discipulado')}>
              {t('irDiscipulado')}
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
                  onClick={() => { setSelectedId(n.id); setRedSel({ type: 'persona', id: n.id }); setQuery('') }}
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

        {!loading && vista === 'arbol' && data.nodos.length > 0 && !queryNorm && (
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexDirection: isPhone ? 'column' : 'row' }}>
            <div className="card" style={{ flex: 1, minWidth: 0, width: '100%', padding: 18, overflowX: 'auto' }}>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14, lineHeight: 1.5 }}>
                El árbol crece desde las raíces: quienes discipulan sin haber sido discipulados en la iglesia: hacia sus discípulos y los discípulos de sus discípulos. Tocá una persona para ver a su mentor y a quienes discipula.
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

        {!loading && vista === 'red' && !queryNorm && (
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexDirection: isPhone ? 'column' : 'row' }}>
            <div className="card" style={{ flex: 1, minWidth: 0, width: '100%', padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, color: 'var(--text-2)', alignItems: 'center' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 22, borderTop: '2px solid var(--primary)', display: 'inline-block' }} />Discipulado</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 22, borderTop: '2px dashed var(--border-strong)', display: 'inline-block' }} />Miembro de un grupo</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 22, borderTop: '2px solid var(--c-warning)', display: 'inline-block' }} />Lidera el grupo</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--primary-fill)', display: 'inline-block' }} />Grupo (n.º de miembros)</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => zoomBy(1.25)} aria-label="Alejar">−</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => zoomBy(0.8)} aria-label="Acercar">+</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => posiciones && setVb(boundsDe(posiciones))}>Reiniciar vista</button>
                </div>
              </div>

              {!redData || !posiciones || !vb ? (
                <p style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>Cargando red...</p>
              ) : (
                <svg ref={svgRef} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
                  style={{ width: '100%', height: isPhone ? 440 : 560, display: 'block', background: 'var(--bg)', borderRadius: 'var(--r)', border: '1px solid var(--border)', touchAction: 'none', cursor: 'grab' }}
                  onPointerDown={onSvgDown} onPointerMove={onSvgMove} onPointerUp={onSvgUp}
                  onWheel={e => zoomBy(e.deltaY > 0 ? 1.15 : 0.87)}>
                  <defs>
                    <marker id="red-flecha" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M0,0L10,5L0,10z" fill="var(--primary)" />
                    </marker>
                  </defs>
                  {red.edges.map((e, i) => {
                    const a = posiciones.get(e.s), b = posiciones.get(e.t)
                    if (!a || !b) return null
                    const tNode = red.byKey.get(e.t)
                    const trim = tNode?.type === 'grupo' ? 30 : 20
                    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1
                    const activa = redSelKey && (e.s === redSelKey || e.t === redSelKey)
                    const atenuada = redSelKey && !activa
                    const op = atenuada ? 0.07 : activa ? 1 : undefined
                    const coords = { x1: a.x, y1: a.y, x2: b.x - (dx / len) * trim, y2: b.y - (dy / len) * trim }
                    if (e.type === 'discipulado') return <line key={i} {...coords} stroke="var(--primary)" strokeWidth={activa ? 2.6 : 1.8} opacity={op ?? 0.45} markerEnd="url(#red-flecha)" />
                    if (e.type === 'lider') return <line key={i} {...coords} stroke="var(--c-warning)" strokeWidth={2} opacity={op ?? 0.65} />
                    return <line key={i} {...coords} stroke="var(--border-strong)" strokeWidth={1.3} strokeDasharray="4 4" opacity={op ?? 0.6} />
                  })}
                  {red.nodes.map(n => {
                    const p = posiciones.get(n.key)
                    if (!p) return null
                    const esGrupo = n.type === 'grupo'
                    const r = esGrupo ? 21 : 13
                    const sel = redSelKey === n.key
                    const relacionado = redSelKey && red.edges.some(e => (e.s === redSelKey && e.t === n.key) || (e.t === redSelKey && e.s === n.key))
                    const atenuado = redSelKey && !sel && !relacionado
                    const miembrosGrupo = esGrupo ? red.edges.filter(e => e.t === n.key && (e.type === 'miembro' || e.type === 'lider')).length : 0
                    return (
                      <g key={n.key} opacity={atenuado ? 0.25 : 1} style={{ cursor: 'grab' }} onPointerDown={e => onNodeDown(e, n.key)}>
                        <title>{esGrupo ? n.nombre : nombreCompleto(n)}</title>
                        {sel && <circle cx={p.x} cy={p.y} r={r + 6} fill="none" stroke="var(--primary)" strokeWidth={2.5} />}
                        {esGrupo ? (
                          <>
                            <circle cx={p.x} cy={p.y} r={r} fill="var(--primary)" stroke="var(--surface)" strokeWidth={2.5} />
                            <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={800} fill="#fff">{miembrosGrupo}</text>
                            <text x={p.x} y={p.y - r - 10} textAnchor="middle" fontSize={13} fontWeight={800} fill="var(--text)" style={{ paintOrder: 'stroke', stroke: 'var(--surface)', strokeWidth: 4 }}>{n.nombre}</text>
                          </>
                        ) : (
                          <>
                            <circle cx={p.x} cy={p.y} r={r} fill={ETAPA_BG[n.estadoEspiritual] || 'var(--bg-2)'} stroke={ETAPA_COLOR[n.estadoEspiritual] || 'var(--text-muted)'} strokeWidth={sel ? 3 : 2} />
                            <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={10} fontWeight={800} fill={ETAPA_COLOR[n.estadoEspiritual] || 'var(--text)'}>{iniciales(n)}</text>
                            <text x={p.x} y={p.y + r + 15} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="var(--text)" style={{ paintOrder: 'stroke', stroke: 'var(--surface)', strokeWidth: 3.5 }}>{nombreCompleto(n)}</text>
                          </>
                        )}
                      </g>
                    )
                  })}
                </svg>
              )}
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10, lineHeight: 1.5 }}>
                Una sola red: los nodos grandes son los grupos (con su cantidad de miembros), los chicos son personas coloreadas por etapa. Arrastrá para mover, usá la rueda o los botones para acercar, y tocá un nodo para ver su resumen.
              </p>
            </div>

            {redSelNode?.type === 'persona' && (
              <aside className="card" style={{ width: isPhone ? '100%' : 300, flexShrink: 0, padding: 18, position: isPhone ? 'static' : 'sticky', top: 16 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
                  <Avatar nodo={perfil && Number(perfil.id) === redSelNode.id ? perfil : redSelNode} size={48} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{nombreCompleto(perfil && Number(perfil.id) === redSelNode.id ? perfil : redSelNode)}</div>
                    <EtapaChip code={(perfil?.estadoEspiritual) || redSelNode.estadoEspiritual} />
                  </div>
                  <button type="button" aria-label="Cerrar resumen" onClick={() => setRedSel(null)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 18, lineHeight: 1, padding: 2 }}>
                    <Icons.X size={18} />
                  </button>
                </div>

                {(perfil?.bautizadoAgua || perfil?.bautizadoEspiritu || perfil?.discipuladoCompletado) && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                    {perfil.bautizadoAgua && <span style={{ fontSize: 11, background: 'var(--c-info-bg)', color: 'var(--c-info)', padding: '2px 8px', borderRadius: 20 }}>Bautizado en agua</span>}
                    {perfil.bautizadoEspiritu && <span style={{ fontSize: 11, background: 'var(--c-purple-bg)', color: 'var(--c-purple)', padding: '2px 8px', borderRadius: 20 }}>Bautizado en el Espíritu</span>}
                    {perfil.discipuladoCompletado && <span style={{ fontSize: 11, background: 'var(--c-success-bg)', color: 'var(--c-success)', padding: '2px 8px', borderRadius: 20 }}>Discipulado completo</span>}
                  </div>
                )}

                <DatoFila label="Teléfono" value={perfil?.telefono || '—'} />
                <DatoFila label="Email" value={perfil?.email || '—'} />
                <DatoFila label="Estado" value={perfil?.estado || redSelNode.estado || '—'} />
                <DatoFila label="Grupo" value={redGrupoNodo ? `${redGrupoNodo.nombre}${redEsLider ? ' · Líder de este grupo' : ''}` : 'Sin grupo'} />
                <DatoFila label="Culto" value={perfil?.cultoDia ? `${perfil.cultoDia} · Turno ${Number(perfil.cultoTurno || 0) + 1}` : '—'} />
                <DatoFila label="Ingreso" value={perfil?.fechaIngreso ? new Date(String(perfil.fechaIngreso).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'} />

                <div style={{ marginTop: 4, marginBottom: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px', color: 'var(--text-muted)', marginBottom: 6 }}>Fue discipulado por</div>
                  {redMentorNodo ? (
                    <button type="button" onClick={() => setRedSel({ type: 'persona', id: redMentorNodo.id })}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                      <Avatar nodo={redMentorNodo} size={28} />
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>{nombreCompleto(redMentorNodo)}</span>
                    </button>
                  ) : (
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Es una raíz en la red.</span>
                  )}
                </div>

                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px', color: 'var(--text-muted)', marginBottom: 6 }}>
                    Discipula a ({redDiscipulos.length})
                  </div>
                  {redDiscipulos.length === 0 ? (
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Todavía no discipula a nadie.</span>
                  ) : redDiscipulos.map(h => (
                    <button key={h.id} type="button" onClick={() => setRedSel({ type: 'persona', id: h.id })}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0' }}>
                      <Avatar nodo={h} size={28} />
                      <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', flex: 1 }}>{nombreCompleto(h)}</span>
                      <EtapaChip code={h.estadoEspiritual} />
                    </button>
                  ))}
                  {descendientesRed(redSelNode.key) > redDiscipulos.length && (
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                      Su red suma {descendientesRed(redSelNode.key)} personas entre todas las generaciones.
                    </p>
                  )}
                </div>

                <button type="button" className="btn btn-primary btn-sm" style={{ width: '100%', marginBottom: 8 }} onClick={() => navigate(`/personas/${redSelNode.id}`)}>
                  {t('verPerfil')}
                </button>
                {byId.has(redSelNode.id) && (
                  <button type="button" className="btn btn-ghost btn-sm" style={{ width: '100%' }} onClick={() => { setVista('arbol'); setSelectedId(redSelNode.id) }}>
                    {t('verArbol')}
                  </button>
                )}
              </aside>
            )}

            {redSelNode?.type === 'grupo' && (
              <aside className="card" style={{ width: isPhone ? '100%' : 300, flexShrink: 0, padding: 18, position: isPhone ? 'static' : 'sticky', top: 16 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
                  <span style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--primary-fill)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icons.Groups size={24} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{redSelNode.nombre}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-2)' }}>{redSelNode.cultoDia ? `${redSelNode.cultoDia} · Turno ${Number(redSelNode.cultoTurno || 0) + 1}` : 'Sin culto asignado'}</div>
                  </div>
                  <button type="button" aria-label="Cerrar resumen" onClick={() => setRedSel(null)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 18, lineHeight: 1, padding: 2 }}>
                    <Icons.X size={18} />
                  </button>
                </div>

                <DatoFila label="Líder" value={redSelNode.liderId && redData ? (nombreCompleto(redData.personas.find(p => Number(p.id) === Number(redSelNode.liderId))) || '—') : 'Sin líder asignado'} />
                <DatoFila label="Miembros" value={String(redMiembrosGrupo.length)} />
                {redSelNode.descripcion && <DatoFila label="Descripción" value={redSelNode.descripcion} />}

                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.4px', color: 'var(--text-muted)', marginBottom: 6 }}>
                    Miembros ({redMiembrosGrupo.length})
                  </div>
                  {redMiembrosGrupo.length === 0 ? (
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Todavía no tiene miembros.</span>
                  ) : redMiembrosGrupo.map(m => (
                    <button key={m.id} type="button" onClick={() => setRedSel({ type: 'persona', id: m.id })}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0' }}>
                      <Avatar nodo={m} size={28} />
                      <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', flex: 1 }}>{nombreCompleto(m)}</span>
                      <EtapaChip code={m.estadoEspiritual} />
                    </button>
                  ))}
                </div>

                <button type="button" className="btn btn-primary btn-sm" style={{ width: '100%' }} onClick={() => (onAbrirGrupo ? onAbrirGrupo(redSelNode.id) : navigate('/grupos'))}>
                  {t('abrirGrupos')}
                </button>
              </aside>
            )}
          </div>
        )}
    </>
  )
}

export default function MapaGrupos() {
  return (
    <div className="layout"><Menu />
      <main className="main"><MapaGruposContenido /></main>
    </div>
  )
}
