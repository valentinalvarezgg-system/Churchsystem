import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Icons from '../components/Icons.jsx'
import Menu from '../components/Menu.jsx'
import { apiFetch } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import { ConfirmModal } from '../components/Modal.jsx'
import { makeI18n } from '../lib/i18n.js'

const LID_I18N = {
  es: { title:'Pipeline de liderazgo', sub:'Desarrollo y rotación de futuros líderes', agregar:'+ Agregar al pipeline', crear:'Agregar al pipeline de liderazgo', crearModal:'Agregar al pipeline de liderazgo', persona:'Persona *', etapa:'Etapa inicial', grupo:'Grupo', mentor:'Mentor', notas:'Notas', seleccionar:'— Seleccionar —', sinGrupo:'Sin grupo', sinMentor:'Sin mentor', agregarBtn:'Agregar', cancelar:'Cancelar', eliminar:'¿Eliminar del pipeline?', eliminarMsg:'Esta persona será removida del pipeline de liderazgo.', elimBtn:'Eliminar', elimCancel:'Cancelar', ok:'Agregado al pipeline', req:'Seleccioná una persona' },
  pt: { title:'Pipeline de liderança', sub:'Desenvolvimento e rotação de futuros líderes', agregar:'+ Adicionar ao pipeline', criar:'Adicionar ao pipeline de liderança', criarModal:'Adicionar ao pipeline de liderança', persona:'Pessoa *', etapa:'Etapa inicial', grupo:'Grupo', mentor:'Mentor', notas:'Notas', selecionar:'— Selecionar —', sinGrupo:'Sem grupo', sinMentor:'Sem mentor', agregarBtn:'Adicionar', cancelar:'Cancelar', eliminar:'Excluir do pipeline?', eliminarMsg:'Esta pessoa será removida do pipeline de liderança.', elimBtn:'Excluir', elimCancel:'Cancelar', ok:'Adicionado ao pipeline', req:'Selecione uma pessoa' },
  en: { title:'Leadership pipeline', sub:'Development and rotation of future leaders', agregar:'+ Add to pipeline', criar:'Add to leadership pipeline', criarModal:'Add to leadership pipeline', persona:'Person *', etapa:'Initial stage', grupo:'Group', mentor:'Mentor', notas:'Notes', selecionar:'— Select —', sinGrupo:'No group', sinMentor:'No mentor', agregarBtn:'Add', cancelar:'Cancel', eliminar:'Delete from pipeline?', eliminarMsg:'This person will be removed from the leadership pipeline.', elimBtn:'Delete', elimCancel:'Cancel', ok:'Added to pipeline', req:'Select a person' },
}

const ETAPAS = ['IDENTIFICADO','EN_FORMACION','APRENDIZ','ASISTENTE','LIDER']
const ETAPA_COLOR = {
  IDENTIFICADO:'#3B82F6', EN_FORMACION:'#F59E0B', APRENDIZ:'#8B5CF6',
  ASISTENTE:'#EC4899', LIDER:'#22C55E'
}
const ETAPA_LABEL = {
  IDENTIFICADO:'Identificado', EN_FORMACION:'En formación',
  APRENDIZ:'Aprendiz', ASISTENTE:'Asistente', LIDER:'Líder'
}

function ProgressBar({ value, color }) {
  return (
    <div style={{ height:6, background:'var(--bg-2)', borderRadius:3, overflow:'hidden', marginTop:6 }}>
      <div style={{ width:`${value}%`, height:'100%', background:color, borderRadius:3, transition:'width .3s' }} />
    </div>
  )
}

function PipelineCard({ item, onUpdate, onDelete, personas, onVerArbol }) {
  const [expanded, setExpanded] = useState(false)
  const color = ETAPA_COLOR[item.etapa] || '#94A3B8'
  const etapaIdx = ETAPAS.indexOf(item.etapa)

  async function toggleCheck(check) {
    try {
      const r = await apiFetch(`/grupos/liderazgo/${item.id}/check/${check.id}`, { method:'PUT' })
      onUpdate()
    } catch(e) { toast.error(e.message) }
  }

  async function avanzarEtapa() {
    if (etapaIdx >= ETAPAS.length - 1) return
    try {
      await apiFetch(`/grupos/liderazgo/${item.id}`, { method:'PUT', body: JSON.stringify({ etapa: ETAPAS[etapaIdx + 1] }) })
      toast.success(`Avanzado a ${ETAPA_LABEL[ETAPAS[etapaIdx + 1]]}`)
      onUpdate()
    } catch(e) { toast.error(e.message) }
  }

  async function cambiarMentor(mentorId) {
    try {
      await apiFetch(`/grupos/liderazgo/${item.id}`, { method:'PUT', body: JSON.stringify({ mentorId: mentorId || null }) })
      onUpdate()
    } catch(e) { toast.error(e.message) }
  }

  return (
    <div style={{ background:'var(--surface)', border:`1px solid var(--border)`, borderTop:`3px solid ${color}`,
      borderRadius:10, padding:'14px', marginBottom:8 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:700, fontSize:14 }}>{item.nombre} {item.apellido}</div>
          <div style={{ display:'flex', gap:6, marginTop:4, flexWrap:'wrap', alignItems:'center' }}>
            <span style={{ fontSize:11, padding:'2px 8px', borderRadius:20, background:color+'22', color, fontWeight:700 }}>
              {ETAPA_LABEL[item.etapa]}
            </span>
            {item.grupoNombre && <span style={{ fontSize:11, color:'var(--text-2)', display:'inline-flex', alignItems:'center', gap:4 }}><Icons.MapPin size={12} />{item.grupoNombre}</span>}
            {item.mentorNombre && <span style={{ fontSize:11, color:'var(--text-2)', display:'inline-flex', alignItems:'center', gap:4 }}><Icons.Users size={12} />Mentor: {item.mentorNombre} {item.mentorApellido || ''}</span>}
          </div>
          <ProgressBar value={item.progreso} color={color} />
          <span style={{ fontSize:11, color:'var(--text-muted)', marginTop:3, display:'block' }}>{item.progreso}% completado</span>
        </div>
        <div style={{ display:'flex', gap:6, marginLeft:8 }}>
          <button onClick={() => setExpanded(v => !v)}
            style={{ fontSize:11, padding:'4px 10px', borderRadius:8, border:'1px solid var(--border)', background:'var(--bg-2)', cursor:'pointer', color:'var(--text)' }}>
            {expanded ? '▲ Cerrar' : '▼ Detalle'}
          </button>
          {etapaIdx < ETAPAS.length - 1 && (
            <button onClick={avanzarEtapa}
              style={{ fontSize:11, padding:'4px 10px', borderRadius:8, border:'none', background:color, color:'#fff', cursor:'pointer', fontWeight:600 }}>
              → {ETAPA_LABEL[ETAPAS[etapaIdx + 1]]}
            </button>
          )}
          {item.mentorId && onVerArbol && (
            <button onClick={() => onVerArbol(item)}
              style={{ fontSize:11, padding:'4px 10px', borderRadius:8, border:'1px solid var(--border)', background:'var(--primary-soft)', color:'var(--primary)', cursor:'pointer', fontWeight:600 }}>
              Ver en el árbol
            </button>
          )}
          <button onClick={() => onDelete(item.id)}
            style={{ fontSize:14, padding:'4px 8px', borderRadius:8, border:'1px solid var(--border)', background:'none', cursor:'pointer', color:'var(--c-danger)' }}>×</button>
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop:12, borderTop:'1px solid var(--border)', paddingTop:12 }}>
          {/* Checklist */}
          <div style={{ fontSize:12, fontWeight:700, color:'var(--text-muted)', marginBottom:8, textTransform:'uppercase', letterSpacing:.3 }}>Checklist de madurez</div>
          {(item.checklist || []).map(c => (
            <label key={c.id} style={{ display:'flex', gap:10, alignItems:'center', padding:'5px 0', cursor:'pointer', fontSize:13 }}>
              <input type="checkbox" checked={!!c.completado} onChange={() => toggleCheck(c)}
                style={{ width:16, height:16, accentColor:color, cursor:'pointer' }} />
              <span style={{ textDecoration: c.completado ? 'line-through' : 'none', color: c.completado ? 'var(--text-muted)' : 'var(--text)' }}>
                {c.item}
              </span>
            </label>
          ))}

          {/* Cambiar mentor */}
          <div style={{ marginTop:10 }}>
            <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>Cambiar mentor</div>
            <select style={{ fontSize:12, padding:'5px 8px', borderRadius:8, border:'1px solid var(--border)', background:'var(--bg)', color:'var(--text)', width:'100%' }}
              value={item.mentorId || ''} onChange={e => cambiarMentor(e.target.value)}>
              <option value="">Sin mentor</option>
              {personas.map(p => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}
            </select>
          </div>

          {item.notas && <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:8, fontStyle:'italic' }}>"{item.notas}"</p>}
        </div>
      )}
    </div>
  )
}

export function LiderazgoContenido() {
  const navigate = useNavigate()
  const [data, setData]         = useState({ rows:[], etapas:[] })
  const t = makeI18n(LID_I18N)
  const [personas, setPersonas] = useState([])
  const [grupos, setGrupos]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [filtroEtapa, setFiltroEtapa] = useState('')
  const [modal, setModal]       = useState(false)
  const [confirmDel, setConfirmDel] = useState(null)
  const [form, setForm]         = useState({ personaId:'', mentorId:'', grupoId:'', etapa:'IDENTIFICADO', notas:'' })

  const load = useCallback(async () => {
    setLoading(true)
    try { setData(await apiFetch('/grupos/liderazgo') || { rows:[], etapas:[] }) } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    apiFetch('/personas?limit=200').then(r => setPersonas(r?.data || [])).catch(() => {})
    apiFetch('/grupos').then(g => setGrupos(g||[])).catch(() => {})
  }, [])

  async function guardar() {
    if (!form.personaId) return toast.error(t('req'))
    try {
      await apiFetch('/grupos/liderazgo', { method:'POST', body: JSON.stringify(form) })
      toast.success(t('ok')); setModal(false)
      setForm({ personaId:'', mentorId:'', grupoId:'', etapa:'IDENTIFICADO', notas:'' })
      load()
    } catch(e) { toast.error(e.message) }
  }

  async function eliminar() {
    if (!confirmDel) return
    try { await apiFetch(`/grupos/liderazgo/${confirmDel}`, { method:'DELETE' }); setConfirmDel(null); load() }
    catch(e) { toast.error(e.message) }
  }

  const rows = filtroEtapa ? data.rows.filter(r => r.etapa === filtroEtapa) : data.rows

  // Stats por etapa
  const porEtapa = ETAPAS.reduce((acc, e) => ({ ...acc, [e]: data.rows.filter(r => r.etapa === e).length }), {})

  return (
    <>
        <div className="page-header">
          <div>
            <h1 className="page-title"><Icons.TrendingUp /> {t('title')}</h1>
            <p className="page-subtitle">{t('sub')}</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-primary" onClick={() => setModal(true)}>{t('agregar')}</button>
          </div>
        </div>

        {/* Kanban header */}
        <div style={{ display:'flex', gap:10, overflowX:'auto', marginBottom:20, paddingBottom:4 }}>
          {ETAPAS.map(e => (
            <button type="button" key={e} aria-pressed={filtroEtapa===e} onClick={() => setFiltroEtapa(filtroEtapa === e ? '' : e)}
              style={{ minWidth:120, padding:'12px 14px', borderRadius:10, cursor:'pointer', textAlign:'center',
                border: filtroEtapa===e ? `2px solid ${ETAPA_COLOR[e]}` : '1px solid var(--border)',
                background: filtroEtapa===e ? ETAPA_COLOR[e]+'15' : 'var(--surface)', transition:'all .2s', font:'inherit' }}>
              <div style={{ fontSize:26, fontWeight:800, color:ETAPA_COLOR[e] }}>{porEtapa[e]}</div>
              <div style={{ fontSize:11, fontWeight:700, color:ETAPA_COLOR[e], textTransform:'uppercase', letterSpacing:.3 }}>
                {ETAPA_LABEL[e]}
              </div>
            </button>
          ))}
        </div>

        {loading ? <div className="empty"><p>Cargando...</p></div>
        : rows.length === 0 ? (
          <div className="empty">
            <div className="empty-icon"><Icons.TrendingUp size={40} color="var(--primary)" /></div>
            <p>{filtroEtapa ? `Sin personas en etapa ${ETAPA_LABEL[filtroEtapa]}` : 'El pipeline está vacío. Agregá futuros líderes.'}</p>
          </div>
        ) : rows.map(item => (
          <PipelineCard key={item.id} item={item} personas={personas}
            onUpdate={load} onDelete={id => setConfirmDel(id)}
            onVerArbol={it => navigate(`/mapa-grupos?persona=${it.personaId}`)} />
        ))}

        {/* Modal */}
        {modal && (
          <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setModal(false)}>
            <div className="modal">
              <div className="modal-header">
                <h3 className="modal-title">{t('crearModal')}</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>×</button>
              </div>
              <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:12 }}>
                <div><label style={{ fontSize:12, color:'var(--text-muted)', display:'block', marginBottom:4 }}>{t('persona')}</label>
                  <select className="form-input" value={form.personaId} onChange={e => setForm(f=>({...f,personaId:e.target.value}))}>
                    <option value="">{t('seleccionar')}</option>
                    {personas.map(p => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}
                  </select>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                  <div><label style={{ fontSize:12, color:'var(--text-muted)', display:'block', marginBottom:4 }}>{t('etapa')}</label>
                    <select className="form-input" value={form.etapa} onChange={e => setForm(f=>({...f,etapa:e.target.value}))}>
                      {ETAPAS.map(e => <option key={e} value={e}>{ETAPA_LABEL[e]}</option>)}
                    </select>
                  </div>
                  <div><label style={{ fontSize:12, color:'var(--text-muted)', display:'block', marginBottom:4 }}>{t('grupo')}</label>
                    <select className="form-input" value={form.grupoId} onChange={e => setForm(f=>({...f,grupoId:e.target.value}))}>
                      <option value="">{t('sinGrupo')}</option>
                      {grupos.map(g => <option key={g.id} value={g.id}>{g.nombre}</option>)}
                    </select>
                  </div>
                </div>
                <div><label style={{ fontSize:12, color:'var(--text-muted)', display:'block', marginBottom:4 }}>{t('mentor')}</label>
                  <select className="form-input" value={form.mentorId} onChange={e => setForm(f=>({...f,mentorId:e.target.value}))}>
                    <option value="">Sin mentor</option>
                    {personas.map(p => <option key={p.id} value={p.id}>{p.nombre} {p.apellido}</option>)}
                  </select>
                </div>
                <div><label style={{ fontSize:12, color:'var(--text-muted)', display:'block', marginBottom:4 }}>{t('notas')}</label>
                  <textarea className="form-input" rows={2} value={form.notas} onChange={e => setForm(f=>({...f,notas:e.target.value}))} />
                </div>
              </div>
              <div className="modal-footer" style={{ display:'flex', justifyContent:'flex-end', gap:8, padding:'12px 20px' }}>
                <button className="btn btn-ghost" onClick={() => setModal(false)}>{t('cancelar')}</button>
                <button className="btn btn-primary" onClick={guardar}>{t('agregarBtn')}</button>
              </div>
            </div>
          </div>
        )}
      <ConfirmModal open={!!confirmDel} onClose={() => setConfirmDel(null)} onConfirm={eliminar}
        title={t('eliminar')} danger message={t('eliminarMsg')}
        confirmLabel={t('elimBtn')} cancelLabel={t('elimCancel')} />
    </>
  )
}

export default function Liderazgo() {
  return (
    <div className="layout"><Menu />
      <main className="main"><LiderazgoContenido /></main>
    </div>
  )
}
