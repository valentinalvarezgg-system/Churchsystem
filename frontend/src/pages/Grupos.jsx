import { useEffect, useState, useRef, useCallback } from 'react'
import Icons from '../components/Icons.jsx'
import { useNavigate } from 'react-router-dom'
import Menu from '../components/Menu.jsx'
import { apiFetch, getUser } from '../services/api.js'
import { hapticTap } from '../lib/native.js'
import { ConfirmModal } from '../components/Modal.jsx'
import { toast } from '../components/Toast.jsx'
import { makeI18n } from '../lib/i18n.js'
import ChatGrupo from '../components/ChatGrupo.jsx'
import { DiscipuladoContenido } from './Discipulado.jsx'
import { MapaGruposContenido } from './MapaGrupos.jsx'
import { LiderazgoContenido } from './Liderazgo.jsx'
import { useOrientation } from '../hooks/useOrientation.js'

const GRUP_I18N = {
  es: { title:'Grupos', newGroup:'+ Nuevo grupo', noGroups:'No hay grupos',
        editModal:'Editar grupo', newModal:'Nuevo grupo',
        nameLabel:'Nombre *', serviceLabel:'Culto', shiftLabel:'Turno', noLeader:'Sin líder', noAssign:'Sin asignar',
        nameRequired:'El nombre del grupo es obligatorio', namePlaceholder:'Ej: Grupo de jóvenes: Domingo mañana',
        addMember:'Agregar miembro', add:'Agregar', searchMemberPh:'Buscar por nombre o apellido…', searchHint:'Escribí al menos 2 letras para buscar',
        memberAdded:'Miembro agregado al grupo', memberRemoved:'Miembro quitado del grupo', removeMember:'Quitar', currentlyIn:'Actualmente en',
        tabGrupos:'Grupos', tabDiscipulado:'Discipulado', tabArbol:'Árbol genealógico', tabLiderazgo:'Liderazgo',
        members:'miembro(s)', noMembers:'Sin miembros asignados',
        specialCulto:'Sin culto', nameCol:'Nombre', phoneCol:'Teléfono', statusCol:'Estado',
        delTitle:'¿Eliminar grupo?', delSuffix:'será eliminado. Sus miembros quedarán sin grupo.',
        groupDeleted:'Grupo eliminado', stats:'Estadísticas', memberList:'Miembros' },
  pt: { title:'Grupos', newGroup:'+ Novo grupo', noGroups:'Sem grupos',
        editModal:'Editar grupo', newModal:'Novo grupo',
        nameLabel:'Nome *', serviceLabel:'Culto', shiftLabel:'Turno', noLeader:'Sem líder', noAssign:'Sem atribuição',
        nameRequired:'O nome do grupo é obrigatório', namePlaceholder:'Ex: Grupo de jovens: Domingo de manhã',
        addMember:'Adicionar membro', add:'Adicionar', searchMemberPh:'Buscar por nome ou sobrenome…', searchHint:'Digite pelo menos 2 letras para buscar',
        memberAdded:'Membro adicionado ao grupo', memberRemoved:'Membro removido do grupo', removeMember:'Remover', currentlyIn:'Atualmente em',
        tabGrupos:'Grupos', tabDiscipulado:'Discipulado', tabArbol:'Árvore genealógica', tabLiderazgo:'Liderança',
        members:'membro(s)', noMembers:'Sem membros atribuídos',
        specialCulto:'Sem culto', nameCol:'Nome', phoneCol:'Telefone', statusCol:'Estado',
        delTitle:'Excluir grupo?', delSuffix:'será excluído. Seus membros ficarão sem grupo.',
        groupDeleted:'Grupo excluído', stats:'Estatísticas', memberList:'Membros' },
  en: { title:'Groups', newGroup:'+ New group', noGroups:'No groups',
        editModal:'Edit group', newModal:'New group',
        nameLabel:'Name *', serviceLabel:'Service', shiftLabel:'Shift', noLeader:'No leader', noAssign:'Not assigned',
        nameRequired:'Group name is required', namePlaceholder:'E.g.: Youth group: Sunday morning',
        addMember:'Add member', add:'Add', searchMemberPh:'Search by first or last name…', searchHint:'Type at least 2 letters to search',
        memberAdded:'Member added to group', memberRemoved:'Member removed from group', removeMember:'Remove', currentlyIn:'Currently in',
        tabGrupos:'Groups', tabDiscipulado:'Discipleship', tabArbol:'Family tree', tabLiderazgo:'Leadership',
        members:'member(s)', noMembers:'No assigned members',
        specialCulto:'No service', nameCol:'Name', phoneCol:'Phone', statusCol:'Status',
        delTitle:'Delete group?', delSuffix:'will be deleted. Its members will have no group.',
        groupDeleted:'Group deleted', stats:'Statistics', memberList:'Members' },
}

const CULTOS = ['','LUNES','MARTES','MIERCOLES','JUEVES','VIERNES','SABADO','DOMINGO']
const EMPTY  = {nombre:'',cultoDia:'',cultoTurno:0,liderId:'',descripcion:'',tipo:'REGULAR',fechaFin:'',cupo:''}

function TabInscripciones({ grupoId, cupo }) {
  const [inscripciones, setInscripciones] = useState([])
  const [personas, setPersonas]           = useState([])
  const [search, setSearch]               = useState('')
  const [loading, setLoading]             = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try { setInscripciones(await apiFetch(`/grupos/${grupoId}/inscripciones`) || []) } catch {}
    setLoading(false)
  }, [grupoId])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    apiFetch(`/personas?search=${encodeURIComponent(search)}&limit=30`)
      .then(r => setPersonas(r?.data || r || []))
      .catch(() => {})
  }, [search])

  const inscritos = inscripciones.filter(i => i.estado !== 'BAJA')
  const cupoUsado = inscritos.length
  const pct = cupo ? Math.round(cupoUsado / cupo * 100) : null

  async function inscribir(personaId) {
    try { await apiFetch(`/grupos/${grupoId}/inscripciones`,{method:'POST',body:JSON.stringify({personaId})}); toast.success('Inscripto'); load() }
    catch(e) { toast.error(e.message) }
  }

  async function cambiarEstado(i, estado) {
    try { await apiFetch(`/grupos/${grupoId}/inscripciones/${i.id}`,{method:'PUT',body:JSON.stringify({estado})}); load() }
    catch(e) { toast.error(e.message) }
  }

  const ESTADO_COLOR = { INSCRIPTO:'var(--c-info)', COMPLETADO:'var(--c-success)', BAJA:'var(--c-danger)' }

  return (
    <div>
      {cupo && (
        <div style={{marginBottom:14}}>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:4}}>
            <span style={{color:'var(--text-muted)'}}>Cupo utilizado</span>
            <span style={{fontWeight:700}}>{cupoUsado} / {cupo} ({pct}%)</span>
          </div>
          <div style={{height:8,background:'var(--bg-2)',borderRadius:4,overflow:'hidden'}}>
            <div style={{width:`${Math.min(pct,100)}%`,height:'100%',background: pct>=100?'var(--c-danger)':pct>=80?'var(--c-warning)':'var(--c-success)',transition:'width .3s'}}/>
          </div>
        </div>
      )}

      <div style={{marginBottom:12}}>
        <div style={{fontSize:12,color:'var(--text-muted)',marginBottom:6,fontWeight:600}}>Inscribir persona</div>
        <input className="input" placeholder="Buscar por nombre..." value={search} onChange={e=>setSearch(e.target.value)} style={{marginBottom:6}}/>
        <div style={{maxHeight:150,overflowY:'auto',border:'1px solid var(--border)',borderRadius:8}}>
          {personas.filter(p => !inscripciones.find(i=>i.personaId===p.id && i.estado!=='BAJA')).slice(0,15).map(p=>(
            <div key={p.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 10px',borderBottom:'1px solid var(--border)',fontSize:12}}>
              <span>{p.nombre} {p.apellido}</span>
              <button className="btn btn-primary btn-sm" style={{fontSize:11,padding:'2px 8px'}} onClick={()=>inscribir(p.id)}>Inscribir</button>
            </div>
          ))}
          {personas.length===0 && <p style={{padding:'8px 10px',color:'var(--text-muted)',fontSize:12}}>Escribí un nombre para buscar</p>}
        </div>
      </div>

      <div style={{fontSize:12,color:'var(--text-muted)',marginBottom:6,fontWeight:600}}>Inscriptos ({cupoUsado})</div>
      {loading ? <p style={{color:'var(--text-muted)'}}>Cargando...</p>
      : inscripciones.length === 0 ? <p style={{color:'var(--text-muted)',textAlign:'center',padding:'16px 0'}}>Sin inscriptos aún</p>
      : inscripciones.map(i => (
        <div key={i.id} style={{display:'flex',alignItems:'center',gap:10,padding:'7px 10px',background:'var(--bg-2)',borderRadius:8,marginBottom:4,fontSize:12}}>
          <div style={{flex:1}}>
            <span style={{fontWeight:600}}>{i.nombre} {i.apellido}</span>
            {i.telefono && <span style={{color:'var(--text-muted)',marginLeft:8}}>{i.telefono}</span>}
          </div>
          <select value={i.estado}
            onChange={e=>cambiarEstado(i,e.target.value)}
            style={{fontSize:11,padding:'2px 8px',borderRadius:20,border:`1px solid ${ESTADO_COLOR[i.estado]}`,color:ESTADO_COLOR[i.estado],background:'transparent',cursor:'pointer'}}>
            {['INSCRIPTO','COMPLETADO','BAJA'].map(s=><option key={s}>{s}</option>)}
          </select>
        </div>
      ))}
    </div>
  )
}

const ETAPA_COLOR = {
  NUEVO_CREYENTE:'#527A4D', CONSOLIDADO:'#F59E0B', DISCIPULO:'#22C55E',
  LIDER:'#A78BFA', MINISTRO:'#F43F5E', null:'#94A3B8', undefined:'#94A3B8'
}
const ESTADO_COLOR = { ACTIVO:'#22C55E', VISITANTE:'#527A4D', INACTIVO:'#94A3B8' }

function StatsPanel({ grupoId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const barRef  = useRef(null)
  const donutEtapaRef  = useRef(null)
  const donutEstadoRef = useRef(null)
  const chartsRef = useRef([])

  useEffect(() => {
    setLoading(true)
    apiFetch(`/grupos/${grupoId}/stats`)
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [grupoId])

  useEffect(() => {
    if (!data || loading) return
    if (window.__chartjs_loaded) { renderCharts(); return }
    const s = document.createElement('script')
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js'
    s.onload = () => { window.__chartjs_loaded = true; renderCharts() }
    document.head.appendChild(s)
  }, [data, loading])

  function renderCharts() {
    const Chart = window.Chart
    if (!Chart) return

    // Destruir charts previos
    chartsRef.current.forEach(c => { try { c.destroy() } catch {} })
    chartsRef.current = []

    // Colores legibles sobre el tema actual (Chart.js dibuja en canvas:
    // los var(--...) se resuelven a su valor computado acá).
    const cs = getComputedStyle(document.documentElement)
    const tickColor = cs.getPropertyValue('--text-2').trim() || '#A6AFBF'
    const primaryColor = cs.getPropertyValue('--primary').trim() || '#3E5A3F'
    const gridColor = 'rgba(128,128,128,0.15)'

    // 1. Barras — crecimiento mensual
    if (barRef.current && data?.crecimiento?.length) {
      chartsRef.current.push(new Chart(barRef.current, {
        type: 'bar',
        data: {
          labels: data.crecimiento.map(r => r.mes.slice(5)),
          datasets: [{ label: 'Nuevos miembros', data: data.crecimiento.map(r => r.nuevos),
            backgroundColor: primaryColor, borderRadius: 4 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1, color: tickColor, font: { size: 11 } }, grid: { color: gridColor } },
            x: { ticks: { color: tickColor, font: { size: 11 } }, grid: { display: false } },
          } }
      }))
    }

    // 2. Donut — etapa espiritual
    if (donutEtapaRef.current && data?.porEtapa?.length) {
      chartsRef.current.push(new Chart(donutEtapaRef.current, {
        type: 'doughnut',
        data: {
          labels: data.porEtapa.map(r => (r.estadoEspiritual||'Sin etapa').replace(/_/g,' ')),
          datasets: [{ data: data.porEtapa.map(r => r.total),
            backgroundColor: data.porEtapa.map(r => ETAPA_COLOR[r.estadoEspiritual] || '#94A3B8'),
            borderWidth: 0 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: tickColor, font: { size: 12, weight: '600' }, boxWidth: 12, padding: 14 } } }, cutout: '65%' }
      }))
    }

    // 3. Donut — estado
    if (donutEstadoRef.current && data?.porEstado?.length) {
      chartsRef.current.push(new Chart(donutEstadoRef.current, {
        type: 'doughnut',
        data: {
          labels: data.porEstado.map(r => r.estado),
          datasets: [{ data: data.porEstado.map(r => r.total),
            backgroundColor: data.porEstado.map(r => ESTADO_COLOR[r.estado] || '#94A3B8'),
            borderWidth: 0 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: tickColor, font: { size: 12, weight: '600' }, boxWidth: 12, padding: 14 } } }, cutout: '65%' }
      }))
    }
  }

  if (loading) return <div style={{padding:30,textAlign:'center',color:'var(--text-2)',fontSize:14}}>Cargando estadísticas...</div>
  if (!data)   return <div style={{padding:30,textAlign:'center',color:'var(--text-2)',fontSize:14}}>Sin datos disponibles</div>

  const { resumen, ultimo } = data

  return (
    <div style={{display:'flex',flexDirection:'column',gap:16}}>
      {/* KPIs */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10}}>
        {[
          ['Total', resumen.total || 0],
          ['Bautizados', resumen.bautizados || 0],
          ['Discipulado completo', resumen.discipulados || 0],
        ].map(([l, v]) => (
          <div key={l} style={{background:'var(--bg)',border:'1px solid var(--border)',borderRadius:'var(--r-lg)',padding:'14px 10px',textAlign:'center'}}>
            <div style={{fontSize:28,fontWeight:800,color:'var(--text)'}}>{v}</div>
            <div style={{fontSize:11,fontWeight:600,color:'var(--text-2)',textTransform:'uppercase',letterSpacing:.4,marginTop:3}}>{l}</div>
          </div>
        ))}
      </div>

      {/* Último miembro */}
      {ultimo && (
        <div style={{fontSize:13,color:'var(--text-2)',padding:'10px 12px',background:'var(--bg)',border:'1px solid var(--border)',borderRadius:'var(--r)'}}>
          Último ingreso: <strong style={{color:'var(--text)'}}>{ultimo.nombre} {ultimo.apellido}</strong>
          {': '}{new Date(ultimo.createdAt).toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric'})}
        </div>
      )}

      {/* Barra crecimiento */}
      <div style={{minWidth:0}}>
        <div style={{fontSize:13,fontWeight:700,marginBottom:8,color:'var(--text-2)'}}>Nuevos miembros por mes (últimos 12)</div>
        <div style={{position:'relative',height:170,minWidth:0}}>
          <canvas ref={barRef} role="img" aria-label="Crecimiento mensual del grupo" />
        </div>
      </div>

      {/* Donuts — minWidth:0 evita que el canvas fuerce la columna fuera del modal */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
        <div style={{minWidth:0}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:6,color:'var(--text-2)'}}>Por etapa espiritual</div>
          <div style={{position:'relative',height:180,minWidth:0}}>
            <canvas ref={donutEtapaRef} role="img" aria-label="Distribución por etapa espiritual" />
          </div>
        </div>
        <div style={{minWidth:0}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:6,color:'var(--text-2)'}}>Por estado</div>
          <div style={{position:'relative',height:180,minWidth:0}}>
            <canvas ref={donutEstadoRef} role="img" aria-label="Distribución por estado" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Grupos({ initialTab }) {
  const t = makeI18n(GRUP_I18N)
  const user = getUser()
  const canDelete = user?.rol === 'PASTOR_GENERAL'
  const navigate = useNavigate()
  const { isPhone } = useOrientation()
  const [grupos, setGrupos]         = useState([])
  const [users, setUsers]           = useState([])
  const [modal, setModal]           = useState(null)
  const [detalle, setDetalle]       = useState(null)
  const [detalleTab, setDetalleTab] = useState('members')
  // Hub unificado: Grupos + Discipulado + Árbol + Liderazgo en una página.
  // Las rutas viejas (/discipulado, /mapa-grupos, /liderazgo) abren acá con initialTab.
  const [tabHub, setTabHub] = useState(() => {
    if (initialTab) return initialTab
    const p = new URLSearchParams(window.location.search).get('tab')
    return ['grupos', 'discipulado', 'arbol', 'liderazgo'].includes(p) ? p : 'grupos'
  })
  const [form, setForm]             = useState(EMPTY)
  const [msg, setMsg]               = useState(null)
  const [confirmDel, setConfirmDel] = useState(null)
  const [buscarMiembro, setBuscarMiembro] = useState('')
  const [candidatos, setCandidatos] = useState([])
  const [asignandoId, setAsignandoId] = useState(null)
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)

  async function load() {
    setLoading(true); setError(null)
    try { setGrupos(await apiFetch('/grupos')||[]) } catch(e) { setError(e.message) }
    setLoading(false)
  }
  useEffect(() => {
    load()
    apiFetch('/users').then(u=>setUsers(u||[])).catch(()=>{})
  }, [])

  function openModal(g=null) {
    setForm(g ? {...EMPTY,...g,liderId:g.liderId||''} : EMPTY)
    setModal(g ? 'edit' : 'new'); setMsg(null)
  }

  async function openDetalle(g) {
    setDetalleTab('members')
    setBuscarMiembro(''); setCandidatos([])
    try { setDetalle(await apiFetch(`/grupos/${g.id}`)) } catch {}
  }

  // Buscador de candidatos para agregar al grupo abierto (excluye a sus
  // miembros actuales; si la persona está en otro grupo, se mueve).
  useEffect(() => {
    if (!detalle || detalleTab !== 'members') { setCandidatos([]); return }
    const q = buscarMiembro.trim()
    if (q.length < 2) { setCandidatos([]); return }
    let activo = true
    const timer = setTimeout(async () => {
      try {
        const r = await apiFetch(`/personas?search=${encodeURIComponent(q)}&limit=30`)
        const lista = (r?.data || []).filter(p => Number(p.grupoId || 0) !== Number(detalle.id))
        if (activo) setCandidatos(lista)
      } catch { if (activo) setCandidatos([]) }
    }, 250)
    return () => { activo = false; clearTimeout(timer) }
  }, [buscarMiembro, detalleTab, detalle?.id])

  async function asignarMiembro(persona, grupoId) {
    setAsignandoId(persona.id)
    try {
      await apiFetch(`/personas/${persona.id}`, { method: 'PUT', body: JSON.stringify({ grupoId }) })
      setDetalle(await apiFetch(`/grupos/${detalle.id}`))
      setCandidatos(prev => prev.filter(x => x.id !== persona.id))
      load()
      toast.success(grupoId ? t('memberAdded') : t('memberRemoved'))
    } catch (e) { toast.error(e.message) }
    setAsignandoId(null)
  }

  async function handleSave(e) {
    e.preventDefault(); setMsg(null)
    if (!form.nombre?.trim()) { setMsg({type:'error',text:t('nameRequired')}); return }
    try {
      const body = {...form,cultoTurno:Number(form.cultoTurno)||0,liderId:form.liderId||null}
      if (modal==='edit') await apiFetch(`/grupos/${form.id}`,{method:'PUT',body:JSON.stringify(body)})
      else await apiFetch('/grupos',{method:'POST',body:JSON.stringify(body)})
      setModal(null); load()
    } catch (e) { setMsg({type:'error',text:e.message}) }
  }

  async function handleDelete() {
    if (!confirmDel) return
    try { await apiFetch(`/grupos/${confirmDel.id}`,{method:'DELETE'}); setConfirmDel(null); load(); toast.success(t('groupDeleted')) }
    catch (e) { toast.error(e.message) }
  }

  const f = (k,v) => setForm(prev=>({...prev,[k]:v}))
  const TAB = (active) => ({
    padding:'6px 16px', borderRadius:8, border:'none', cursor:'pointer', fontSize:12, fontWeight:600,
    background: active ? 'var(--primary-fill)' : 'transparent',
    color: active ? '#fff' : 'var(--text-muted)', transition:'all .15s'
  })

  return (
    <div className="layout">
      <Menu />
      <main className="main">
        {tabHub==='grupos' && (
          <div className="page-header">
            <h1 className="page-title"><Icons.Groups /> {t('title')} <span style={{fontSize:15,fontWeight:400,color:'var(--text-muted)'}}>({grupos.length})</span></h1>
            <button className="btn btn-primary" onClick={()=>openModal()}>{t('newGroup')}</button>
          </div>
        )}
        <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:20}}>
          {[['grupos',Icons.Groups,t('tabGrupos')],['discipulado',Icons.Heart,t('tabDiscipulado')],['arbol',Icons.Users,t('tabArbol')],['liderazgo',Icons.TrendingUp,t('tabLiderazgo')]].map(([id,Ic,lbl])=>(
            <button key={id} type="button" onClick={()=>{setTabHub(id); hapticTap()}}
              style={{display:'inline-flex',alignItems:'center',gap:7,padding:'8px 16px',borderRadius:20,fontSize:13,fontWeight:700,cursor:'pointer',minHeight:38,border:`1px solid ${tabHub===id?'var(--primary)':'var(--border)'}`,background:tabHub===id?'var(--primary-soft)':'transparent',color:tabHub===id?'var(--primary)':'var(--text-2)'}}>
              <Ic size={16} />{lbl}
            </button>
          ))}
        </div>
        {tabHub==='grupos' && (<>
        {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
        {loading
          ? <div className="empty"><p>Cargando...</p></div>
          : error
          ? <div className="alert alert-error" style={{margin:'0 0 16px'}}>{error}</div>
          : <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:16}}>
              {grupos.length===0 && <div className="card empty"><div className="empty-icon"><Icons.Groups /></div><p>{t('noGroups')}</p></div>}
              {grupos.map(g=>(
                <div key={g.id} className="card" style={{cursor:'pointer'}} onClick={()=>openDetalle(g)} role="button" tabIndex={0} onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDetalle(g) } }}>
                  {/* shortcut: tarjeta con botones internos (editar/eliminar); role=button + teclado, migrar a <button> si se quitan los botones internos */}
                  <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between'}}>
                    <div>
                      <h3 style={{fontSize:16,fontWeight:700,marginBottom:4}}>{g.nombre}</h3>
                      <p style={{fontSize:12,color:'var(--text-muted)'}}>{g.cultoDia||t('specialCulto')}{g.cultoDia?` · T${Number(g.cultoTurno||0)+1}`:''}</p>
                    </div>
                    <span style={{fontSize:28,fontWeight:700,color:'var(--primary)'}}>{g.totalPersonas||0}</span>
                  </div>
                  {g.liderNombre && <p style={{fontSize:12,marginTop:8,color:'var(--text-muted)'}}><Icons.Profile /> {g.liderNombre}</p>}
                  {g.descripcion && <p style={{fontSize:12,marginTop:6,color:'var(--text-muted)'}}>{g.descripcion}</p>}
                  <div style={{marginTop:14,display:'flex',gap:8}} onClick={e=>e.stopPropagation()}>
                    <button className="btn btn-ghost btn-sm" onClick={()=>openModal(g)}>{t('edit')}</button>
                    {canDelete && <button className="btn btn-danger btn-sm" onClick={()=>setConfirmDel({id:g.id,nombre:g.nombre})}>Eliminar</button>}
                  </div>
                </div>
              ))}
            </div>
        }
        </>)}

        {tabHub==='discipulado' && <DiscipuladoContenido />}
        {tabHub==='arbol' && (
          <MapaGruposContenido onAbrirGrupo={grupoId => {
            setTabHub('grupos')
            const g = grupos.find(x => Number(x.id) === Number(grupoId))
            if (g) openDetalle(g)
          }} />
        )}
        {tabHub==='liderazgo' && <LiderazgoContenido />}

        {/* ── Modal editar/crear ── */}
        {modal && (
          <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
            <div className="modal">
              <div className="modal-header">
                <h3 className="modal-title">{modal==='edit'?t('editModal'):t('newModal')}</h3>
                <button className="btn btn-ghost btn-sm" onClick={()=>setModal(null)}>×</button>
              </div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}
                  <div className="form-grid">
                    <div className="form-group full"><label>{t('nameLabel')}</label><input name="nombre" className="form-input" value={form.nombre} onChange={e=>f('nombre',e.target.value)} placeholder={t('namePlaceholder')} autoFocus /></div>
                    <div className="form-group"><label>Tipo</label>
                      <select name="tipo" className="form-input" value={form.tipo} onChange={e=>f('tipo',e.target.value)}>
                        <option value="REGULAR">Regular</option>
                        <option value="TEMPORAL">Temporal / Estacional</option>
                      </select>
                    </div>
                    {form.tipo==='TEMPORAL' && <>
                      <div className="form-group"><label>Fecha de fin</label><input type="date" name="fechaFin" className="form-input" value={form.fechaFin} onChange={e=>f('fechaFin',e.target.value)}/></div>
                      <div className="form-group"><label>Cupo máximo</label><input type="number" min="1" name="cupo" className="form-input" value={form.cupo} placeholder="Sin límite" onChange={e=>f('cupo',e.target.value)}/></div>
                    </>}
                    <div className="form-group"><label>{t('serviceLabel')}</label>
                      <select name="cultoDia" className="form-input" value={form.cultoDia} onChange={e=>f('cultoDia',e.target.value)}>
                        {CULTOS.map(c=><option key={c} value={c}>{c||t('notAssigned')}</option>)}</select></div>
                    <div className="form-group"><label>{t('shiftLabel')}</label>
                      <select name="cultoTurno" className="form-input" value={form.cultoTurno} onChange={e=>f('cultoTurno',e.target.value)}>
                        {[0,1,2,3].map(n=><option key={n} value={n}>{t('shiftLabel')} {n+1}</option>)}</select></div>
                    <div className="form-group full"><label>{t('leader')}</label>
                      <select name="liderId" className="form-input" value={form.liderId} onChange={e=>f('liderId',e.target.value)}>
                        <option value="">{t('noLeader')}</option>
                        {users.map(u=><option key={u.id} value={u.id}>{u.nombre||u.email}</option>)}</select></div>
                    <div className="form-group full"><label>{t('description')}</label><textarea name="descripcion" className="form-input" value={form.descripcion} onChange={e=>f('descripcion',e.target.value)} /></div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-ghost" onClick={()=>setModal(null)}>{t('cancel')}</button>
                  <button type="submit" className="btn btn-primary">{t('save')}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Modal detalle (Miembros + Estadísticas) ── */}
        {detalle && (
          <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setDetalle(null)}>
            <div className="modal" style={{maxWidth:640}}>
              <div className="modal-header" style={{flexDirection:'column',alignItems:'flex-start',gap:10}}>
                <div style={{display:'flex',justifyContent:'space-between',width:'100%',alignItems:'center'}}>
                  <h3 className="modal-title">{detalle.nombre}</h3>
                  <button className="btn btn-ghost btn-sm" onClick={()=>setDetalle(null)}>×</button>
                </div>
                <div style={{display:'flex',gap:4,background:'var(--bg-2)',borderRadius:8,padding:3}}>
                  <button style={TAB(detalleTab==='members')} onClick={()=>setDetalleTab('members')}>{t('memberList')} ({detalle.miembros?.length||0})</button>
                  {detalle.tipo==='TEMPORAL' && <button style={TAB(detalleTab==='inscripciones')} onClick={()=>setDetalleTab('inscripciones')}><span style={{display:'inline-flex',alignItems:'center',gap:6}}><Icons.Attendance size={14} />Inscripciones</span></button>}
                  <button style={TAB(detalleTab==='chat')} onClick={()=>setDetalleTab('chat')}><span style={{display:'inline-flex',alignItems:'center',gap:6}}><Icons.Messages size={14} />Chat</span></button>
                  <button style={TAB(detalleTab==='stats')} onClick={()=>setDetalleTab('stats')}><span style={{display:'inline-flex',alignItems:'center',gap:6}}><Icons.Reports size={14} />{t('stats')}</span></button>
                </div>
              </div>

              <div className="modal-body">
                {detalleTab === 'members' && (
                  <>
                    <div style={{marginBottom:16,padding:12,border:'1px solid var(--border)',borderRadius:'var(--r)',background:'var(--bg)'}}>
                      <label style={{display:'block',fontSize:12,fontWeight:700,color:'var(--text-2)',marginBottom:6}}>{t('addMember')}</label>
                      <input className="form-input" value={buscarMiembro} onChange={e=>setBuscarMiembro(e.target.value)} placeholder={t('searchMemberPh')} />
                      {buscarMiembro.trim().length < 2
                        ? <p style={{fontSize:12,color:'var(--text-muted)',margin:'8px 0 0'}}>{t('searchHint')}</p>
                        : (
                          <div style={{display:'flex',flexDirection:'column',gap:6,marginTop:10,maxHeight:220,overflowY:'auto'}}>
                            {candidatos.length===0
                              ? <p style={{fontSize:13,color:'var(--text-muted)',margin:0}}>Sin resultados para “{buscarMiembro.trim()}”</p>
                              : candidatos.map(p=>(
                                <div key={p.id} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 10px',borderRadius:10,border:'1px solid var(--border)',background:'var(--surface)'}}>
                                  <div style={{flex:1,minWidth:0}}>
                                    <div style={{fontSize:14,fontWeight:600}}>{p.nombre} {p.apellido}</div>
                                    <div style={{fontSize:12,color:'var(--text-muted)'}}>{p.grupoNombre ? `${t('currentlyIn')}: ${p.grupoNombre}` : (p.estado||'')}</div>
                                  </div>
                                  <button type="button" className="btn btn-primary btn-sm" disabled={asignandoId===p.id} onClick={()=>asignarMiembro(p,detalle.id)}>{asignandoId===p.id?'…':t('add')}</button>
                                </div>
                              ))}
                          </div>
                        )}
                    </div>
                    {detalle.miembros?.length > 0 ? (
                    isPhone ? (
                      /* ── PHONE: cards ── */
                      <div className="members-mobile-list">
                        {(detalle.miembros||[]).map(m=>(
                          <div key={m.id} className="member-card-mobile">
                            <div style={{flex:1}}>
                              <a href={`/personas/${m.id}`} className="member-name persona-link" onClick={e => { e.preventDefault(); navigate(`/personas/${m.id}`) }}>{m.nombre} {m.apellido}</a>
                              <div className="member-meta">{m.telefono||'Sin teléfono'}</div>
                            </div>
                            <span className={`badge badge-${m.estado?.toLowerCase()}`}>{m.estado}</span>
                            <button type="button" className="btn btn-ghost btn-sm" disabled={asignandoId===m.id} onClick={()=>asignarMiembro(m,null)}>{asignandoId===m.id?'…':t('removeMember')}</button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      /* ── TABLET / DESKTOP: tabla ── */
                      <div className="table-responsive">
                        <table style={{minWidth:400}}>
                          <thead><tr><th>{t('nameCol')}</th><th>{t('phoneCol')}</th><th>{t('statusCol')}</th><th></th></tr></thead>
                          <tbody>{(detalle.miembros||[]).map(m=>(
                            <tr key={m.id}>
                              <td><a href={`/personas/${m.id}`} className="persona-link" onClick={e => { e.preventDefault(); navigate(`/personas/${m.id}`) }}>{m.nombre} {m.apellido}</a></td>
                              <td>{m.telefono||'—'}</td>
                              <td><span className={`badge badge-${m.estado?.toLowerCase()}`}>{m.estado}</span></td>
                              <td><button type="button" className="btn btn-ghost btn-sm" disabled={asignandoId===m.id} onClick={()=>asignarMiembro(m,null)}>{asignandoId===m.id?'…':t('removeMember')}</button></td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                    )
                    ) : <div className="empty"><p>{t('noMembers')}</p></div>}
                  </>
                )}

                {detalleTab === 'inscripciones' && (
                  <TabInscripciones grupoId={detalle.id} cupo={detalle.cupo} />
                )}
                {detalleTab === 'chat' && (
                  <ChatGrupo grupoId={detalle.id} grupoNombre={detalle.nombre} />
                )}
                {detalleTab === 'stats' && (
                  <StatsPanel grupoId={detalle.id} />
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      <ConfirmModal
        open={!!confirmDel} onClose={()=>setConfirmDel(null)} onConfirm={handleDelete}
        title={t('delTitle')} danger
        message={confirmDel ? `"${confirmDel.nombre}" ${t('delSuffix')}` : ''}
        confirmLabel={t('delete')} cancelLabel={t('cancel')}
      />
    </div>
  )
}
