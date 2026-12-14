import { useEffect, useState, useCallback, useRef } from 'react'
import Icons from '../components/Icons.jsx'
import { useNavigate } from 'react-router-dom'
import Menu from '../components/Menu.jsx'
import { apiFetch } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import { useOrientation } from '../hooks/useOrientation.js'
import { makeI18n } from '../lib/i18n.js'

const I18N = {
  es: {
    title: 'Discipulado',
    list: 'Lista',
    tree: 'Árbol',
    searchPlaceholder: 'Buscar...',
    clear: 'Limpiar',
    loading: 'Cargando...',
    loadingTree: 'Cargando árbol...',
    noResults: 'Sin resultados',
    noPeople: 'No hay personas registradas',
    addPerson: 'Agregar persona',
    addRelation: '+ Agregar relación',
    addRelationTitle: 'Agregar relación de discipulado',
    refresh: 'Actualizar',
    indicators: 'Indicadores',
    baptizedWater: 'Bautizado agua',
    baptizedSpirit: 'Bautizado espíritu',
    discipleshipComplete: 'Discipulado completo',
    discipledBy: 'Fue discipulado por',
    discipling: 'Discipula a',
    remove: '× Quitar',
    removeRelation: '× Eliminar relación',
    searchPerson: 'Buscar persona',
    filterByName: 'Filtrar por nombre...',
    discipler: 'Discipulador (quien discipula)',
    discipled: 'Discipulado (quien es discipulado)',
    selectPlaceholder: '— Seleccionar —',
    startDate: 'Fecha de inicio',
    notes: 'Notas',
    optional: 'Opcional...',
    cancel: 'Cancelar',
    saving: 'Guardando...',
    saveRelation: 'Guardar relación',
    relationSaved: 'Relación registrada',
    relationDeleted: 'Relación eliminada',
    selectBoth: 'Seleccioná discipulador y discipulado',
    samePerson: 'No puede ser la misma persona',
    completed: 'Completado',
    viewProgress: 'Ver progreso',
    treeEmpty: 'El árbol está vacío',
    treeEmptyHint: 'Usá el botón + Agregar relación para registrar quién discipuló a quién y el árbol se va a construir solo.',
    treeHint: 'Hacé scroll con la rueda para hacer zoom · Arrastrá para mover · Clic en un nodo para ver detalles',
    confirmDeleteTitle: '¿Eliminar relación de discipulado?',
    confirmDeleteMsg: 'Esta acción no se puede deshacer.',
    colPerson: 'Persona',
    colStage: 'Etapa',
    colBaptisms: 'Bautismos',
    colMaterials: 'Materiales',
    colActions: 'Acciones',
    statsBaptizedWater: 'Bautizados agua',
    statsBaptizedSpirit: 'Bautizados espíritu',
    statsDiscipleshipComplete: 'Discipulado completo',
    materialsCount: 'materiales',
    peopleCount: 'personas',
    activeRelations: 'relaciones activas',
    pageOf: 'Pág',
    stageNuevoCreyente: 'Nuevo creyente',
    stageConsolidado: 'Consolidado',
    stageDiscipulo: 'Discípulo',
    stageLider: 'Líder',
    stageMinistro: 'Ministro',
    matBibliaBasica: 'Biblia básica',
    matConsolidacion1: 'Consolidación 1',
    matConsolidacion2: 'Consolidación 2',
    matDiscipulado1: 'Discipulado 1',
    matDiscipulado2: 'Discipulado 2',
    matMinisterio: 'Plan Ministerio',
  },
  pt: {
    title: 'Discipulado',
    list: 'Lista',
    tree: 'Árvore',
    searchPlaceholder: 'Buscar...',
    clear: 'Limpar',
    loading: 'Carregando...',
    loadingTree: 'Carregando árvore...',
    noResults: 'Sem resultados',
    noPeople: 'Não há pessoas registradas',
    addPerson: 'Adicionar pessoa',
    addRelation: '+ Adicionar relação',
    addRelationTitle: 'Adicionar relação de discipulado',
    refresh: 'Atualizar',
    indicators: 'Indicadores',
    baptizedWater: 'Batizado água',
    baptizedSpirit: 'Batizado espírito',
    discipleshipComplete: 'Discipulado completo',
    discipledBy: 'Foi discipulado por',
    discipling: 'Discipula a',
    remove: '× Remover',
    removeRelation: '× Remover relação',
    searchPerson: 'Buscar pessoa',
    filterByName: 'Filtrar por nome...',
    discipler: 'Discipulador (quem discipula)',
    discipled: 'Discipulado (quem é discipulado)',
    selectPlaceholder: '— Selecionar —',
    startDate: 'Data de início',
    notes: 'Notas',
    optional: 'Opcional...',
    cancel: 'Cancelar',
    saving: 'Salvando...',
    saveRelation: 'Salvar relação',
    relationSaved: 'Relação registrada',
    relationDeleted: 'Relação excluída',
    selectBoth: 'Selecione discipulador e discipulado',
    samePerson: 'Não pode ser a mesma pessoa',
    completed: 'Concluído',
    viewProgress: 'Ver progresso',
    treeEmpty: 'A árvore está vazia',
    treeEmptyHint: 'Use o botão + Adicionar relação para registrar quem discipulou quem e a árvore será construída automaticamente.',
    treeHint: 'Role a página com a roda para dar zoom · Arraste para mover · Clique em um nó para ver detalhes',
    confirmDeleteTitle: 'Excluir relação de discipulado?',
    confirmDeleteMsg: 'Esta ação não pode ser desfeita.',
    colPerson: 'Pessoa',
    colStage: 'Etapa',
    colBaptisms: 'Batismos',
    colMaterials: 'Materiais',
    colActions: 'Ações',
    statsBaptizedWater: 'Batizados água',
    statsBaptizedSpirit: 'Batizados espírito',
    statsDiscipleshipComplete: 'Discipulado completo',
    materialsCount: 'materiais',
    peopleCount: 'pessoas',
    activeRelations: 'relações ativas',
    pageOf: 'Pág',
    stageNuevoCreyente: 'Novo crente',
    stageConsolidado: 'Consolidado',
    stageDiscipulo: 'Discípulo',
    stageLider: 'Líder',
    stageMinistro: 'Ministro',
    matBibliaBasica: 'Bíblia básica',
    matConsolidacion1: 'Consolidação 1',
    matConsolidacion2: 'Consolidação 2',
    matDiscipulado1: 'Discipulado 1',
    matDiscipulado2: 'Discipulado 2',
    matMinisterio: 'Plano Ministério',
  },
  en: {
    title: 'Discipleship',
    list: 'List',
    tree: 'Tree',
    searchPlaceholder: 'Search...',
    clear: 'Clear',
    loading: 'Loading...',
    loadingTree: 'Loading tree...',
    noResults: 'No results',
    noPeople: 'No people registered',
    addPerson: 'Add person',
    addRelation: '+ Add relationship',
    addRelationTitle: 'Add discipleship relationship',
    refresh: 'Refresh',
    indicators: 'Indicators',
    baptizedWater: 'Baptized water',
    baptizedSpirit: 'Baptized spirit',
    discipleshipComplete: 'Discipleship complete',
    discipledBy: 'Was discipled by',
    discipling: 'Discipling',
    remove: '× Remove',
    removeRelation: '× Remove relationship',
    searchPerson: 'Search person',
    filterByName: 'Filter by name...',
    discipler: 'Discipler (who disciples)',
    discipled: 'Discipled (who is discipled)',
    selectPlaceholder: '— Select —',
    startDate: 'Start date',
    notes: 'Notes',
    optional: 'Optional...',
    cancel: 'Cancel',
    saving: 'Saving...',
    saveRelation: 'Save relationship',
    relationSaved: 'Relationship registered',
    relationDeleted: 'Relationship deleted',
    selectBoth: 'Select discipler and discipled',
    samePerson: 'Cannot be the same person',
    completed: 'Completed',
    viewProgress: 'View progress',
    treeEmpty: 'The tree is empty',
    treeEmptyHint: 'Use the + Add relationship button to record who discipled whom and the tree will build itself.',
    treeHint: 'Scroll with the wheel to zoom · Drag to move · Click a node to see details',
    confirmDeleteTitle: 'Delete discipleship relationship?',
    confirmDeleteMsg: 'This action cannot be undone.',
    colPerson: 'Person',
    colStage: 'Stage',
    colBaptisms: 'Baptisms',
    colMaterials: 'Materials',
    colActions: 'Actions',
    statsBaptizedWater: 'Baptized water',
    statsBaptizedSpirit: 'Baptized spirit',
    statsDiscipleshipComplete: 'Discipleship complete',
    materialsCount: 'materials',
    peopleCount: 'people',
    activeRelations: 'active relationships',
    pageOf: 'Page',
    stageNuevoCreyente: 'New believer',
    stageConsolidado: 'Consolidated',
    stageDiscipulo: 'Disciple',
    stageLider: 'Leader',
    stageMinistro: 'Minister',
    matBibliaBasica: 'Basic Bible',
    matConsolidacion1: 'Consolidation 1',
    matConsolidacion2: 'Consolidation 2',
    matDiscipulado1: 'Discipleship 1',
    matDiscipulado2: 'Discipleship 2',
    matMinisterio: 'Ministry Plan',
  },
}

const ETAPAS     = ['NUEVO_CREYENTE','CONSOLIDADO','DISCIPULO','LIDER','MINISTRO']
const MATERIALES = ['BIBLIA_BASICA','CONSOLIDACION_1','CONSOLIDACION_2','DISCIPULADO_1','DISCIPULADO_2','MINISTERIO']
const ETAPA_COLOR = { NUEVO_CREYENTE:'var(--c-info)',CONSOLIDADO:'var(--c-warning)',DISCIPULO:'var(--c-success)',LIDER:'var(--c-purple)',MINISTRO:'var(--c-danger)' }
const ETAPA_BG    = { NUEVO_CREYENTE:'var(--c-info-bg)',CONSOLIDADO:'var(--c-warning-bg)',DISCIPULO:'var(--c-success-bg)',LIDER:'var(--c-purple-bg)',MINISTRO:'var(--c-danger-bg)' }

function stageLabel(t, code) {
  const map = {
    NUEVO_CREYENTE: t('stageNuevoCreyente'),
    CONSOLIDADO: t('stageConsolidado'),
    DISCIPULO: t('stageDiscipulo'),
    LIDER: t('stageLider'),
    MINISTRO: t('stageMinistro'),
  }
  return map[code] || code
}

function matLabel(t, code) {
  const map = {
    BIBLIA_BASICA: t('matBibliaBasica'),
    CONSOLIDACION_1: t('matConsolidacion1'),
    CONSOLIDACION_2: t('matConsolidacion2'),
    DISCIPULADO_1: t('matDiscipulado1'),
    DISCIPULADO_2: t('matDiscipulado2'),
    MINISTERIO: t('matMinisterio'),
  }
  return map[code] || code
}

// ── Select con búsqueda integrada ────────────────────────────────────
// Reemplaza al <select> nativo (lista interminable sin buscador): el menú
// trae su propio input para filtrar personas por nombre, con debounce.
function PersonaSelect({ label, value, onChange, excludeId, open, onToggle, t }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [labelSel, setLabelSel] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    if (!open) return
    setCargando(true)
    const timer = setTimeout(() => {
      apiFetch(`/discipulado/arbol/personas${q ? `?search=${encodeURIComponent(q)}` : ''}`)
        .then(r => setResults((r || []).filter(p => String(p.id) !== String(excludeId || ''))))
        .catch(() => setResults([]))
        .finally(() => setCargando(false))
    }, 180)
    return () => clearTimeout(timer)
  }, [open, q, excludeId])

  function elegir(p) {
    onChange(String(p.id))
    setLabelSel(`${p.nombre} ${p.apellido || ''}`.trim())
    setQ('')
    if (onToggle) onToggle(false)
  }

  const btnStyle = {
    padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)',
    background: 'var(--bg)', color: value ? 'var(--text)' : 'var(--text-muted)',
    fontSize: 14, width: '100%', display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', gap: 8, cursor: 'pointer', minHeight: 44, textAlign: 'left',
  }

  return (
    <div>
      <label style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4, display: 'block' }}>{label}</label>
      <button type="button" style={btnStyle} onClick={() => onToggle && onToggle(!open)}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{labelSel || t('selectPlaceholder')}</span>
        <span style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}>▾</span>
      </button>
      {open && (
        <div style={{ marginTop: 6, border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface)', padding: 6 }}>
          <input className="form-input" autoFocus placeholder={t('filterByName')} value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 6 }} />
          <div style={{ maxHeight: 230, overflowY: 'auto' }}>
            {cargando && results.length === 0 ? (
              <p style={{ padding: '8px 10px', fontSize: 12, color: 'var(--text-muted)' }}>{t('loading')}</p>
            ) : results.length === 0 ? (
              <p style={{ padding: '8px 10px', fontSize: 12, color: 'var(--text-muted)' }}>{t('noResults')}</p>
            ) : results.map(p => (
              <button key={p.id} type="button" onClick={() => elegir(p)}
                style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', background: String(p.id) === String(value) ? 'var(--primary-soft)' : 'transparent', border: 'none', borderRadius: 8, padding: '9px 10px', cursor: 'pointer', color: 'var(--text)', fontSize: 13, minHeight: 40 }}>
                <span style={{ flex: 1 }}>{p.nombre} {p.apellido}</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{stageLabel(t, p.estadoEspiritual || '')}</span>
                {String(p.id) === String(value) && <span style={{ color: 'var(--primary)', fontWeight: 700 }}>✓</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Modal agregar relación ───────────────────────────────────
function ModalAgregarRelacion({ onClose, onGuardar, t }) {
  const [discipulador, setDiscipulador] = useState('')
  const [discipulado, setDiscipulado]   = useState('')
  const [fechaInicio, setFechaInicio]   = useState('')
  const [notas, setNotas]               = useState('')
  const [loading, setLoading]           = useState(false)
  const [openSelect, setOpenSelect]     = useState(null)

  async function guardar() {
    if (!discipulador || !discipulado) return toast.error(t('selectBoth'))
    if (discipulador === discipulado) return toast.error(t('samePerson'))
    setLoading(true)
    try {
      await apiFetch('/discipulado/arbol', { method:'POST', body: JSON.stringify({ discipuladorId: Number(discipulador), discipuladoId: Number(discipulado), fechaInicio: fechaInicio || undefined, notas: notas || undefined }) })
      toast.success(t('relationSaved'))
      onGuardar()
    } catch(e) { toast.error(e.message) }
    setLoading(false)
  }

  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">{t('addRelationTitle')}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>×</button>
        </div>
        <div className="modal-body" style={{display:'flex',flexDirection:'column',gap:14}}>
          <PersonaSelect label={t('discipler')} value={discipulador} onChange={setDiscipulador} excludeId={discipulado}
            open={openSelect==='discipulador'} onToggle={o => setOpenSelect(o ? 'discipulador' : null)} t={t} />
          <PersonaSelect label={t('discipled')} value={discipulado} onChange={setDiscipulado} excludeId={discipulador}
            open={openSelect==='discipulado'} onToggle={o => setOpenSelect(o ? 'discipulado' : null)} t={t} />
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
            <div>
              <label style={{fontSize:12,color:'var(--text-muted)',marginBottom:4,display:'block'}}>{t('startDate')}</label>
              <input type="date" className="input" value={fechaInicio} onChange={e=>setFechaInicio(e.target.value)}/>
            </div>
            <div>
              <label style={{fontSize:12,color:'var(--text-muted)',marginBottom:4,display:'block'}}>{t('notes')}</label>
              <input className="input" placeholder={t('optional')} value={notas} onChange={e=>setNotas(e.target.value)}/>
            </div>
          </div>
        </div>
        <div className="modal-footer" style={{display:'flex',justifyContent:'flex-end',gap:8,padding:'12px 20px'}}>
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={guardar} disabled={loading}>{loading ? t('saving') : t('saveRelation')}</button>
        </div>
      </div>
    </div>
  )
}

// ── Requisitos de discipulado personalizables ─────────────────────────
// Lista por iglesia guardada en Configuracion (`materiales_discipulado`):
// [{ id, label }]. El editor se comparte entre el wizard inicial y la
// scheda Discipulado de Configuración (preferencias).
export const MATERIALES_DEFAULT = [
  { id: 'BIBLIA_BASICA', label: 'Biblia básica' },
  { id: 'CONSOLIDACION_1', label: 'Consolidación 1' },
  { id: 'CONSOLIDACION_2', label: 'Consolidación 2' },
  { id: 'DISCIPULADO_1', label: 'Discipulado 1' },
  { id: 'DISCIPULADO_2', label: 'Discipulado 2' },
  { id: 'MINISTERIO', label: 'Plan Ministerio' },
]

export function materialesDesdeConfig(raw) {
  try {
    const arr = Array.isArray(raw) ? raw : (typeof raw === 'string' ? JSON.parse(raw) : null)
    if (Array.isArray(arr)) {
      const items = arr
        .filter(m => m && typeof m.id === 'string' && typeof m.label === 'string' && m.label.trim())
        .map(m => ({ id: m.id, label: m.label.trim() }))
      return items.length ? items : null
    }
  } catch {}
  return null
}

export function EditorMateriales({ value, onChange, texts }) {
  const lista = value || []
  const setLabel = (idx, label) => onChange(lista.map((m, i) => (i === idx ? { ...m, label } : m)))
  const mover = (idx, dir) => {
    const j = idx + dir
    if (j < 0 || j >= lista.length) return
    const copy = [...lista]
    ;[copy[idx], copy[j]] = [copy[j], copy[idx]]
    onChange(copy)
  }
  const quitar = (idx) => onChange(lista.filter((_, i) => i !== idx))
  const agregar = () => onChange([...lista, { id: `CUSTOM_${Date.now().toString(36).toUpperCase()}`, label: '' }])
  const ghostBtn = { padding: '6px 10px', fontSize: 12, flexShrink: 0 }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {lista.map((m, i) => (
        <div key={`${m.id}-${i}`} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', width: 22, textAlign: 'center', flexShrink: 0 }}>{i + 1}</span>
          <input className="form-input" style={{ flex: 1, minWidth: 0 }} value={m.label} placeholder={texts.placeholder}
            onChange={e => setLabel(i, e.target.value)} />
          <button type="button" className="btn btn-ghost btn-sm" style={ghostBtn} disabled={i === 0} onClick={() => mover(i, -1)} aria-label="↑">↑</button>
          <button type="button" className="btn btn-ghost btn-sm" style={ghostBtn} disabled={i === lista.length - 1} onClick={() => mover(i, 1)} aria-label="↓">↓</button>
          <button type="button" className="btn btn-ghost btn-sm" style={{ ...ghostBtn, color: 'var(--c-danger)' }} onClick={() => quitar(i)}>{texts.remove}</button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={agregar}>{texts.add}</button>
    </div>
  )
}

// ── Componente principal ─────────────────────────────────────
export function DiscipuladoContenido({ title }) {
  const t = makeI18n(I18N)
  const navigate = useNavigate()
  const { isPhone } = useOrientation()
  const [data, setData]         = useState([])
  const [stats, setStats]       = useState(null)
  const [total, setTotal]       = useState(0)
  const [pages, setPages]       = useState(1)
  const [page, setPage]         = useState(1)
  const [filtroEtapa, setFiltroEtapa] = useState('')
  const [search, setSearch]     = useState('')
  const [modal, setModal]       = useState(null)
  const [materiales, setMateriales] = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)

  const [modalRelacion, setModalRelacion] = useState(false)
  const [materialesCustom, setMaterialesCustom] = useState(null)
  const [materialesTotal, setMaterialesTotal] = useState(MATERIALES.length)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    const p = new URLSearchParams({page,limit:20})
    if (filtroEtapa) p.set('etapa',filtroEtapa)
    if (search) p.set('search',search)
    try { const res = await apiFetch(`/discipulado?${p}`); setData(res.data||[]); setTotal(res.total||0); setPages(res.pages||1); setMaterialesTotal(res.materialesTotal || MATERIALES.length) }
    catch(e) { setError(e.message) }
    setLoading(false)
  }, [page,filtroEtapa,search])

  useEffect(()=>{load()},[load])
  useEffect(()=>{ apiFetch('/discipulado/stats').then(s=>setStats(s)).catch(()=>{}) },[])
  useEffect(()=>{ apiFetch('/config').then(cfg => { const m = materialesDesdeConfig(cfg?.materiales_discipulado); if (m) setMaterialesCustom(m) }).catch(()=>{}) },[])

  const totalMateriales = materialesCustom?.length || materialesTotal

  const totalPorEtapa = ETAPAS.reduce((acc,e)=>({...acc,[e]:0}),{})
  stats?.porEtapa?.forEach(r=>{ if(r.estadoEspiritual) totalPorEtapa[r.estadoEspiritual]=Number(r.total) })

  async function abrirModal(p) {
    setModal(p); try { setMateriales(await apiFetch(`/discipulado/${p.id}/materiales`)||[]) } catch {}
  }
  async function cambiarEtapa(id, etapa) {
    try { await apiFetch(`/discipulado/${id}`,{method:'PUT',body:JSON.stringify({estadoEspiritual:etapa})}); load() } catch(e){toast.error(e.message)}
  }
  async function toggleCheck(campo, valor, id) {
    try { await apiFetch(`/discipulado/${id}`,{method:'PUT',body:JSON.stringify({[campo]:valor?0:1})}); load() } catch(e){toast.error(e.message)}
  }
  async function toggleMaterial(material, completado) {
    try { await apiFetch(`/discipulado/${modal.id}/materiales/${material}`,{method:'PUT',body:JSON.stringify({completado:completado?0:1})}); setMateriales(await apiFetch(`/discipulado/${modal.id}/materiales`)||[]); load() } catch(e){toast.error(e.message)}
  }
  return (
    <>
        <div className="page-header">
          <h1 className="page-title">{title || t('title')}</h1>
          <button className="btn btn-primary btn-sm" onClick={()=>setModalRelacion(true)}>{t('addRelation')}</button>
        </div>

        {/* ── TAB LISTA ── */}
        <>
          <div style={{display:'flex',overflowX:'auto',gap:10,paddingBottom:4,marginBottom:20}}>
            {ETAPAS.map(e=>(
              <div key={e} onClick={()=>setFiltroEtapa(filtroEtapa===e?'':e)}
                style={{padding:'14px 12px',borderRadius:'var(--r-lg)',border:filtroEtapa===e?`2px solid ${ETAPA_COLOR[e]}`:'1px solid var(--border)',background:filtroEtapa===e?ETAPA_BG[e]:'var(--surface)',cursor:'pointer',textAlign:'center',transition:'all .2s',minWidth:100}}>
                <div style={{fontSize:28,fontWeight:800,fontFamily:'var(--font-title)',color:filtroEtapa===e?ETAPA_COLOR[e]:'var(--text)'}}>{totalPorEtapa[e]||0}</div>
                <div style={{fontSize:11,fontWeight:600,color:filtroEtapa===e?ETAPA_COLOR[e]:'var(--text-2)',textTransform:'uppercase',letterSpacing:.4,marginTop:3}}>{stageLabel(t, e)}</div>
              </div>
            ))}
          </div>
          {stats?.bautizados&&(
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:10,marginBottom:16}}>
              {[[stats.bautizados.agua||0,t('statsBaptizedWater')],[stats.bautizados.espiritu||0,t('statsBaptizedSpirit')],[stats.bautizados.discipulado||0,t('statsDiscipleshipComplete')]].map(([v,l])=>(
                <div key={l} className="card" style={{padding:'14px 18px',borderRadius:'var(--r-lg)'}}>
                  <div style={{fontSize:26,fontWeight:800,fontFamily:'var(--font-title)',color:'var(--text)',lineHeight:1}}>{v}</div>
                  <div style={{fontSize:12,fontWeight:600,color:'var(--text-2)',textTransform:'uppercase',letterSpacing:.3,marginTop:4}}>{l}</div>
                </div>
              ))}
            </div>
          )}
          <div className="toolbar">
            <input name="h" className="input input-search" placeholder={t('searchPlaceholder')} value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}}/>
            <button className="btn btn-ghost" onClick={()=>{setFiltroEtapa('');setSearch('');setPage(1)}}>{t('clear')}</button>
          </div>
          <div className="card" style={{padding:0}}>
            {loading ? <div className="empty"><p>{t('loading')}</p></div>
            : error ? <div className="alert alert-error" style={{margin:16}}>{error}</div>
            : data.length===0 ? <div className="empty"><div className="empty-icon"><Icons.Discipleship /></div><p>{t('noResults')}</p></div>
            : isPhone
              ? <DiscipuladoListaPhone data={data} navigate={navigate} abrirModal={abrirModal} t={t} totalMateriales={totalMateriales} />
              : <DiscipuladoListaDesktop data={data} navigate={navigate} abrirModal={abrirModal}
                  cambiarEtapa={cambiarEtapa} toggleCheck={toggleCheck} t={t} totalMateriales={totalMateriales} />
            }
          </div>
          {pages>1&&<div className="pagination"><span className="pag-info">{t('pageOf')} {page}/{pages} · {total}</span><button className="pag-btn" disabled={page===1} onClick={()=>setPage(p=>p-1)}>←</button><button className="pag-btn" disabled={page===pages} onClick={()=>setPage(p=>p+1)}>→</button></div>}
        </>

        {/* ── Modal progreso materiales ── */}
        {modal&&(
          <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
            <div className="modal">
              <div className="modal-header"><h3 className="modal-title"><Icons.Discipleship /> {modal.nombre} {modal.apellido}</h3><button className="btn btn-ghost btn-sm" onClick={()=>setModal(null)}>×</button></div>
              <div className="modal-body">
                {materiales.map(m=>(
                  <div key={m.material} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 0',borderBottom:'1px solid var(--border)'}}>
                    <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
                      <input name="completado" type="checkbox" checked={!!m.completado} onChange={()=>toggleMaterial(m.material,m.completado)} style={{width:18,height:18,accentColor:'var(--c-success)',cursor:'pointer'}}/>
                      <div>
                        <div style={{fontSize:14,fontWeight:m.completado?600:400}}>{m.label || matLabel(t, m.material)}</div>
                        {m.fecha&&<div style={{fontSize:11,color:'var(--c-success)'}}>{m.fecha}</div>}
                      </div>
                    </div>
                    {!!m.completado&&<span className="badge badge-activo">{t('completed')}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Modal agregar relación ── */}
        {modalRelacion && (
          <ModalAgregarRelacion
            onClose={() => setModalRelacion(false)}
            onGuardar={() => setModalRelacion(false)}
            t={t}
          />
        )}
    </>
  )
}

export default function Discipulado(props) {
  return (
    <div className="layout">
      <Menu />
      <main className="main"><DiscipuladoContenido {...props} /></main>
    </div>
  )
}

function DiscipuladoListaPhone({ data, navigate, abrirModal, t, totalMateriales = MATERIALES.length }) {
  return (
    <div className="mobile-list">
      {data.map(p=>(
        <div key={p.id} className="mobile-person-card">
          <div className="mobile-person-main">
            <strong className="persona-link" onClick={()=>navigate(`/personas/${p.id}`)}>{p.nombre} {p.apellido}</strong>
            <span style={{padding:'2px 8px',borderRadius:10,fontSize:11,fontWeight:700,background:ETAPA_BG[p.estadoEspiritual]||'var(--c-info-bg)',color:ETAPA_COLOR[p.estadoEspiritual]||'var(--c-info)'}}>{stageLabel(t, p.estadoEspiritual || 'NUEVO_CREYENTE')}</span>
          </div>
          <div className="mobile-person-meta">
            {p.liderNombre && <span style={{fontSize:11,color:'var(--text-muted)'}}><Icons.Profile /> {p.liderNombre}</span>}
            <span style={{fontSize:11,color:'var(--text-muted)'}}>{p.materialesCompletados||0}/{totalMateriales} {t('materialsCount')}</span>
          </div>
          <button className="btn btn-ghost btn-sm" style={{marginTop:6,width:'100%'}} onClick={()=>abrirModal(p)}>{t('viewProgress')}</button>
        </div>
      ))}
    </div>
  )
}

function DiscipuladoListaDesktop({ data, navigate, abrirModal, cambiarEtapa, toggleCheck, t, totalMateriales = MATERIALES.length }) {
  return (
    <div className="table-responsive">
      <table style={{minWidth:500}}>
        <thead><tr>{[t('colPerson'),t('colStage'),t('colBaptisms'),t('colMaterials'),t('colActions')].map(h=><th key={h} style={{color:'var(--text-2)',fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.4px'}}>{h}</th>)}</tr></thead>
        <tbody>{data.map(p=>(
          <tr key={p.id}>
            <td><strong className="persona-link" onClick={()=>navigate(`/personas/${p.id}`)}>{p.nombre} {p.apellido}</strong>{p.liderNombre&&<div style={{fontSize:12,color:'var(--text-2)'}}>{p.liderNombre}</div>}</td>
            <td>
              <select name="estadoEspiritual" value={p.estadoEspiritual||'NUEVO_CREYENTE'} onChange={e=>cambiarEtapa(p.id,e.target.value)}
                style={{padding:'5px 10px',border:`1.5px solid ${ETAPA_COLOR[p.estadoEspiritual]||'var(--c-info)'}`,borderRadius:20,fontSize:12,fontWeight:600,cursor:'pointer',outline:'none',background:ETAPA_BG[p.estadoEspiritual]||'var(--c-info-bg)',color:ETAPA_COLOR[p.estadoEspiritual]||'var(--c-info)'}}>
                {ETAPAS.map(e=><option key={e} value={e}>{stageLabel(t, e)}</option>)}
              </select>
            </td>
            <td>
              <div style={{display:'flex',gap:14}}>
                <label style={{display:'flex',gap:5,alignItems:'center',fontSize:12,cursor:'pointer',fontWeight:500,color:'var(--text-2)'}}>
                  <input name="bautizadoAgua" type="checkbox" checked={!!p.bautizadoAgua} onChange={()=>toggleCheck('bautizadoAgua',p.bautizadoAgua,p.id)} style={{width:16,height:16,accentColor:'var(--primary)'}}/>
                  <span>Agua</span>
                </label>
                <label style={{display:'flex',gap:5,alignItems:'center',fontSize:12,cursor:'pointer',fontWeight:500,color:'var(--text-2)'}}>
                  <input name="bautizadoEspiritu" type="checkbox" checked={!!p.bautizadoEspiritu} onChange={()=>toggleCheck('bautizadoEspiritu',p.bautizadoEspiritu,p.id)} style={{width:16,height:16,accentColor:'var(--c-purple)'}}/>
                  <span>Espíritu</span>
                </label>
              </div>
            </td>
            <td>
              <div style={{display:'flex',alignItems:'center',gap:8}}>
                <div style={{width:70,height:7,background:'var(--border)',borderRadius:4,overflow:'hidden'}}><div style={{width:`${Math.min(100,(Number(p.materialesCompletados)||0)/totalMateriales*100)}%`,height:'100%',background:'var(--c-success)'}}/></div>
                <span style={{fontSize:12,fontWeight:600,color:'var(--text-2)'}}>{p.materialesCompletados||0}/{totalMateriales}</span>
              </div>
            </td>
            <td><button className="btn btn-ghost btn-sm" onClick={()=>abrirModal(p)}>{t('viewProgress')}</button></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}
