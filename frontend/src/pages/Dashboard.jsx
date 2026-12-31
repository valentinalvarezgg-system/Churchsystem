import { useEffect, useState } from 'react'
import Icons from '../components/Icons.jsx'
import { useNavigate } from 'react-router-dom'
import Menu from '../components/Menu.jsx'
import { apiFetch, getStoredContext, getUser } from '../services/api.js'
import { useDevice } from '../hooks/useDevice.js'
import { usePlan } from '../hooks/usePlan.js'
import { useRealtimeQuery } from '../hooks/useRealtimeQuery.js'
import { AnalyticsContenido } from './Analytics.jsx'
import { hapticTap } from '../lib/native.js'
import ProfileSummaryCard from '../components/ProfileSummaryCard.jsx'
import { toast } from '../components/Toast.jsx'
import { getEnfoque } from '../lib/enfoque.js'

const DASH_I18N = {
  es: {
    locale:'es-AR', morning:'Buenos días', afternoon:'Buenas tardes', night:'Buenas noches', pastor:'Pastor',
    newThisMonth:'este mes', newPeople:'nuevas personas',
    total:'Total', active:'Activos', visitors:'Visitantes', groups:'Grupos', services:'Cultos reg.', attendance:'Asistencia',
    overdueFollowUps:'seguimientos vencidos', unconsolidatedVisitors:'visitantes sin consolidar', viewAlerts:'Ver alertas →',
    recentServices:'Últimos cultos', seeAll:'Ver todos →', noServices:'Sin cultos aún.', createFirstService:'Creá el primero en Asistencia.',
    followUps:'Seguimientos', noFollowUps:'Sin seguimientos pendientes', overdue:'¡Vencido!', today:'Hoy',
    birthdays:'Cumpleaños', next30:'próximos 30 días', noBirthdays:'Sin cumpleaños próximos', inDays:'en {days}d', todayBang:'¡Hoy!',
    quick:'Acceso rápido', growth:'Crecimiento mensual', last12:'últimos 12 meses', noGrowth:'Sin datos de crecimiento aún',
    status:'Estado', consolidation:'Consolidación', activePrayer:'Oración activa', noTracking:'Sin seguimiento',
    recentActivity:'Actividad reciente', firstSteps:'Primeros pasos', trialDays:'{days} días de prueba restantes',
    tabResumen:'Resumen', tabAnalytics:'Analytics',
    collapse:'Colapsar', loadError:'No se pudo cargar el dashboard.', retry:'Reintentar',
    setupSteps:['Registrá tu primera persona','Creá un grupo o célula','Registrá un culto','Enviá un comunicado','Invitá a un líder o colaborador'],
    actions:[
      ['Nueva persona', 'Registrar miembro o visitante'],
      ['Registrar culto', 'Tomar asistencia del servicio'],
      ['Check-in QR', 'Generar código QR para entrada'],
    ],
  },
  pt: {
    locale:'pt-BR', morning:'Bom dia', afternoon:'Boa tarde', night:'Boa noite', pastor:'Pastor',
    newThisMonth:'este mês', newPeople:'novas pessoas',
    total:'Total', active:'Ativos', visitors:'Visitantes', groups:'Grupos', services:'Cultos reg.', attendance:'Presença',
    overdueFollowUps:'acompanhamentos vencidos', unconsolidatedVisitors:'visitantes sem consolidação', viewAlerts:'Ver alertas →',
    recentServices:'Últimos cultos', seeAll:'Ver todos →', noServices:'Sem cultos ainda.', createFirstService:'Crie o primeiro em Presença.',
    followUps:'Acompanhamentos', noFollowUps:'Sem acompanhamentos pendentes', overdue:'Vencido!', today:'Hoje',
    birthdays:'Aniversários', next30:'próximos 30 dias', noBirthdays:'Sem aniversários próximos', inDays:'em {days}d', todayBang:'Hoje!',
    quick:'Acesso rápido', growth:'Crescimento mensal', last12:'últimos 12 meses', noGrowth:'Sem dados de crescimento ainda',
    status:'Estado', consolidation:'Consolidação', activePrayer:'Oração ativa', noTracking:'Sem acompanhamento',
    recentActivity:'Atividade recente', firstSteps:'Primeiros passos', trialDays:'{days} dias de teste restantes',
    tabResumen:'Resumo', tabAnalytics:'Análises',
    collapse:'Recolher', loadError:'Não foi possível carregar o dashboard.', retry:'Tentar novamente',
    setupSteps:['Registre sua primeira pessoa','Crie um grupo ou célula','Registre um culto','Envie um comunicado','Convide um líder ou colaborador'],
    actions:[
      ['Nova pessoa', 'Registrar membro ou visitante'],
      ['Registrar culto', 'Registrar presença do culto'],
      ['Check-in QR', 'Gerar código QR para entrada'],
    ],
  },
  en: {
    locale:'en-US', morning:'Good morning', afternoon:'Good afternoon', night:'Good evening', pastor:'Pastor',
    newThisMonth:'this month', newPeople:'new people',
    total:'Total', active:'Active', visitors:'Visitors', groups:'Groups', services:'Services', attendance:'Attendance',
    overdueFollowUps:'overdue follow-ups', unconsolidatedVisitors:'visitors not consolidated', viewAlerts:'View alerts →',
    recentServices:'Recent services', seeAll:'See all →', noServices:'No services yet.', createFirstService:'Create the first one in Attendance.',
    followUps:'Follow-ups', noFollowUps:'No pending follow-ups', overdue:'Overdue!', today:'Today',
    birthdays:'Birthdays', next30:'next 30 days', noBirthdays:'No upcoming birthdays', inDays:'in {days}d', todayBang:'Today!',
    quick:'Quick access', growth:'Monthly growth', last12:'last 12 months', noGrowth:'No growth data yet',
    status:'Status', consolidation:'Consolidation', activePrayer:'Active prayer', noTracking:'No follow-up',
    recentActivity:'Recent activity', firstSteps:'First steps', trialDays:'{days} trial days left',
    tabResumen:'Summary', tabAnalytics:'Analytics',
    collapse:'Collapse', loadError:'Could not load the dashboard.', retry:'Retry',
    setupSteps:['Register your first person','Create a group or cell','Register a service','Send an announcement','Invite a leader or collaborator'],
    actions:[
      ['New person', 'Register member or visitor'],
      ['Register service', 'Take service attendance'],
      ['QR check-in', 'Generate entry QR code'],
    ],
  },
}

// Mini barra de progreso inline
function Bar({ pct, color = 'var(--primary)' }) {
  return (
    <div style={{ height: 7, background: 'var(--border)', borderRadius: 4, overflow: 'hidden', marginTop: 6 }}>
      <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: color, borderRadius: 4, transition: 'width .5s ease' }} />
    </div>
  )
}

// Avatar con iniciales
function Avatar({ nombre = '', apellido = '', size = 34 }) {
  const initials = `${nombre?.[0] || ''}${apellido?.[0] || ''}`.toUpperCase()
  return (
    <div style={{
      width: size, height: size, borderRadius: 'var(--r-sm)', flexShrink: 0,
      background: 'var(--primary-soft)', border: '1px solid var(--border-med)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.36, fontWeight: 800, color: 'var(--primary)', letterSpacing: '-0.5px',
    }}>{initials || '?'}</div>
  )
}

function startOfLocalDay(date = new Date()) {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

function daysUntilDate(value) {
  const raw = String(value || '').slice(0, 10)
  const [year, month, day] = raw.split('-').map(Number)
  if (!year || !month || !day) return 0
  const target = startOfLocalDay(new Date(year, month - 1, day))
  const today = startOfLocalDay()
  return Math.round((target - today) / 86400000)
}

function daysUntilBirthday(cumDia) {
  const [month, day] = String(cumDia || '').split('-').map(Number)
  if (!month || !day) return null
  const today = startOfLocalDay()
  const target = startOfLocalDay(new Date(today.getFullYear(), month - 1, day))
  if (target < today) target.setFullYear(target.getFullYear() + 1)
  return Math.round((target - today) / 86400000)
}

function formatBirthday(person, locale) {
  const source = person.fechaNacimiento
    ? `${String(person.fechaNacimiento).slice(0, 10)}T12:00:00`
    : `2000-${person.cumDia || '01-01'}T12:00:00`
  const date = new Date(source)
  if (Number.isNaN(date.getTime())) return person.cumDia || ''
  return date.toLocaleDateString(locale, { day:'numeric', month:'long' })
}

const ROLE_LABELS = {
  PASTOR_GENERAL: 'Pastor general', PASTOR_CULTO: 'Pastor de culto',
  CONSOLIDACION: 'Consolidación', STAFF: 'Staff', LIDER: 'Líder', GODMODE: 'GodMode',
}

function OnboardingChecklist({ navigate, prog, billingEstado, copy, txt }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('church_onboarding_seen') === '1')

  useEffect(() => { localStorage.setItem('church_onboarding_seen', '1') }, [])

  if (!billingEstado?.enTrial) return null
  if (!prog) return null

  const labels = copy.setupSteps || DASH_I18N.es.setupSteps
  const steps = [
    { key: 'personas',    label: labels[0], done: prog.personas > 0,    path: '/personas' },
    { key: 'grupos',      label: labels[1], done: prog.grupos > 0,      path: '/grupos' },
    { key: 'cultos',      label: labels[2], done: prog.cultos > 0,      path: '/asistencia' },
    { key: 'comunicados', label: labels[3], done: prog.comunicados > 0, path: '/comunicados' },
    { key: 'users',       label: labels[4], done: prog.users > 1,       path: '/users' },
  ]
  const done = steps.filter(s => s.done).length
  if (done === steps.length) return null

  return (
    <div className="card" style={{ marginBottom: 20, border: '1px solid var(--border-med)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: collapsed ? 0 : 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 'var(--r-sm)', background: 'var(--primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icons.CheckCircle size={16} color="var(--primary)" />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, fontFamily: 'var(--font-title)' }}>{txt('firstSteps')}: {done}/{steps.length}</div>
            <div style={{ fontSize: 12, color: 'var(--text-2)' }}>
              {txt('trialDays').replace('{days}', billingEstado.diasTrial ?? 0)}
            </div>
          </div>
        </div>
        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}
          onClick={() => setCollapsed(c => !c)} aria-label={txt('collapse')}>
          <Icons.ChevronDown size={16} style={{ transform: collapsed ? 'rotate(-90deg)' : 'none', transition: 'transform .2s' }} />
        </button>
      </div>
      {!collapsed && (
        <>
          <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, marginBottom: 14, overflow: 'hidden' }}>
            <div style={{ width: `${(done / steps.length) * 100}%`, height: '100%', background: 'var(--primary-fill)', borderRadius: 2, transition: 'width .4s ease' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {steps.map(s => (
              <div key={s.key} onClick={() => !s.done && navigate(s.path)} role={s.done ? undefined : 'button'} tabIndex={s.done ? undefined : 0} onKeyDown={e => { if (!s.done && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); navigate(s.path) } }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 10px', borderRadius: 8,
                  background: s.done ? 'var(--c-success-bg)' : 'var(--bg)',
                  border: `1px solid ${s.done ? 'var(--c-success-brd)' : 'var(--border)'}`,
                  cursor: s.done ? 'default' : 'pointer',
                  transition: 'background .15s',
                }}>
                {s.done
                  ? <Icons.CheckCircle size={16} color="var(--c-success)" />
                  : <div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid var(--border)', flexShrink: 0 }} />
                }
                <span style={{ fontSize: 14, color: s.done ? 'var(--c-success)' : 'var(--text)', textDecoration: s.done ? 'line-through' : 'none', flex: 1 }}>
                  {s.label}
                </span>
                {!s.done && <Icons.ChevronRight size={14} color="var(--text-muted)" />}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default function Dashboard({ initialTab }) {
  const navigate   = useNavigate()
  const user       = getUser()
  const enfoque    = getEnfoque(user)
  const { tiene: tieneModulo } = usePlan()
  const ori = useDevice()
  const { data: overview, loading, error } = useRealtimeQuery('stats-overview', () => apiFetch('/stats/overview'), [], { intervalMs: ori.isPhone ? 15000 : 10000 })
  // Hub: Resumen (dashboard clásico) + Analytics (fusionado con la ex
  // Vista Ejecutiva). /analytics, /premium y ?tab=premium abren Analytics.
  const [tabHub, setTabHub] = useState(() => {
    const p = initialTab || new URLSearchParams(window.location.search).get('tab')
    return p === 'analytics' || p === 'premium' ? 'analytics' : 'resumen'
  })
  const [cardSaved, setCardSaved] = useState(() => localStorage.getItem('church_dash_card_saved') === '1')
  useEffect(() => { if (tabHub === 'analytics' && !tieneModulo('analytics')) setTabHub('resumen') }, [tabHub, tieneModulo])
  const lang = (localStorage.getItem('church_lang') || user?.idioma || getStoredContext().lang || 'es').slice(0, 2)
  const copy = DASH_I18N[lang] || DASH_I18N.es
  const txt = key => copy[key] || DASH_I18N.es[key] || key

  const hora    = new Date().getHours()
  const saludo  = hora < 12 ? txt('morning') : hora < 19 ? txt('afternoon') : txt('night')
  const hoyStr  = new Date().toLocaleDateString(txt('locale'), { weekday:'long', day:'numeric', month:'long' })

  if (loading) return (
    <div className="layout"><Menu />
      <main className="main">
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))', gap:12, marginTop:32 }}>
          {Array(6).fill(0).map((_,i) => (
            <div key={i} style={{ height:88, borderRadius:'var(--r-lg)', background:'var(--bg-2)', animation:'pulse 1.5s ease-in-out infinite', animationDelay:`${i*0.1}s` }} />
          ))}
        </div>
      </main>
    </div>
  )

  if (error) return (
    <div className="layout"><Menu />
      <main className="main">
        <div className="empty">
          <div className="empty-icon"><Icons.Dashboard /></div>
          <p>{txt('loadError')}</p>
          <button className="btn btn-ghost btn-sm" onClick={() => window.location.reload()}>{txt('retry')}</button>
        </div>
      </main>
    </div>
  )

  const t   = overview?.totales ?? {}
  const cumpleanos = overview?.cumpleanos || []
  const proximosContactos = overview?.proximosContactos || []
  const pct = t.pctAsistencia || 0
  const pctColor = pct >= 70 ? 'var(--c-success)' : pct >= 45 ? 'var(--c-warning)' : 'var(--c-danger)'

  // ProfileSummaryCard (adapted Card9): real data only — onboarding completion
  // uses the same steps as OnboardingChecklist below.
  const ob = overview?.onboarding || null
  const completionPct = ob
    ? Math.round(([ob.personas > 0, ob.grupos > 0, ob.cultos > 0, ob.comunicados > 0, ob.users > 1].filter(Boolean).length / 5) * 100)
    : null
  const initials = (user?.nombre || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
  const roleLabel = ROLE_LABELS[user?.rol] || user?.rol || ''
  const planLabel = user?.plan ? `Plan ${String(user.plan).replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}` : ''
  async function shareDashboard() {
    const url = window.location.href
    try {
      if (navigator.share) { await navigator.share({ url }) }
      else { await navigator.clipboard.writeText(url); toast.success('Enlace copiado') }
    } catch { /* user cancelled the share sheet */ }
  }
  function toggleCardSaved() {
    setCardSaved(v => {
      const next = !v
      localStorage.setItem('church_dash_card_saved', next ? '1' : '0')
      return next
    })
    hapticTap()
  }

  return (
    <div className="layout"><Menu />
      <main className="main">

        <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:20}}>
          {[['resumen',Icons.Dashboard,txt('tabResumen')],['analytics',Icons.Reports,txt('tabAnalytics')]].filter(([id])=>id!=='analytics'||tieneModulo('analytics')).map(([id,Ic,lbl])=>(
            <button key={id} type="button" onClick={()=>{setTabHub(id); hapticTap()}}
              style={{display:'inline-flex',alignItems:'center',gap:7,padding:'8px 16px',borderRadius:20,fontSize:13,fontWeight:700,cursor:'pointer',minHeight:38,border:`1px solid ${tabHub===id?'var(--primary)':'var(--border)'}`,background:tabHub===id?'var(--primary-soft)':'transparent',color:tabHub===id?'var(--primary)':'var(--text-2)'}}>
              <Ic size={16} />{lbl}
            </button>
          ))}
        </div>

        {tabHub==='resumen' && enfoque === 'SECRETARIA' && (<>
        {/* HOME SECRETARÍA: qué hacer hoy */}
        <div className="card" style={{marginBottom:20}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:14}}>
            <div>
              <h2 style={{fontSize:18,fontWeight:800,margin:0,fontFamily:'var(--font-title)'}}>Hoy</h2>
              <p style={{fontSize:13,color:'var(--text-muted)',margin:'4px 0 0'}}>Lo que necesita atención ahora.</p>
            </div>
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              <button className="btn btn-primary btn-sm" onClick={()=>navigate('/personas')}>+ Persona</button>
              <button className="btn btn-ghost btn-sm" onClick={()=>navigate('/asistencia')}>Tomar asistencia</button>
            </div>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:10}}>
            {[
              { icon:<Icons.AlertTriangle size={18} color="var(--c-danger)"/>, label:'Seguimientos vencidos', val:t.seguimientosVencidos||0, action:'Ver alertas', to:'/alertas', urgent:(t.seguimientosVencidos||0)>0 },
              { icon:<Icons.Users size={18} color="var(--c-warning)"/>, label:'Visitantes sin consolidar', val:t.visitantesSinConsolidar||0, action:'Ver personas', to:'/personas?filtro=visitantes', urgent:(t.visitantesSinConsolidar||0)>0 },
              { icon:<Icons.UserPlus size={18} color="var(--primary)"/>, label:'Nuevas este mes', val:t.nuevosMes||0, action:'Ver personas', to:'/personas' },
              { icon:<Icons.Heart size={18} color="var(--c-purple)"/>, label:'Sin seguimiento', val:t.sinSeguimiento||0, action:'Ver alertas', to:'/alertas', urgent:(t.sinSeguimiento||0)>0 },
            ].map(item => (
              <button key={item.label} onClick={()=>navigate(item.to)} style={{textAlign:'left',padding:'14px 14px',borderRadius:'var(--r)',border:`1px solid ${item.urgent?'var(--c-danger-brd)':'var(--border)'}`,background:item.urgent?'var(--c-danger-bg)':'var(--bg)',cursor:'pointer'}}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>{item.icon}<span style={{fontSize:12,color:'var(--text-2)',fontWeight:600}}>{item.label}</span></div>
                <div style={{fontSize:26,fontWeight:800,color:item.urgent?'var(--c-danger)':'var(--text)',lineHeight:1}}>{item.val}</div>
                <div style={{fontSize:12,color:'var(--primary)',marginTop:8,fontWeight:600}}>{item.action} →</div>
              </button>
            ))}
          </div>
          {cumpleanos.length > 0 && (
            <div style={{marginTop:14,padding:'12px 14px',borderRadius:'var(--r)',background:'var(--bg)',border:'1px solid var(--border)'}}>
              <div style={{fontSize:12,fontWeight:700,color:'var(--text-2)',marginBottom:8,display:'flex',alignItems:'center',gap:6}}><Icons.Birthday size={14} color="var(--c-warning)"/>Cumpleaños próximos (30 días)</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
                {cumpleanos.slice(0,6).map(p=>(
                  <button key={p.id} onClick={()=>navigate(`/personas/${p.id}`)} style={{padding:'6px 10px',borderRadius:999,border:'1px solid var(--border)',background:'var(--surface)',cursor:'pointer',fontSize:12,color:'var(--text)'}}>
                    {p.nombre} {p.apellido} · {p.dias===0?'hoy':`en ${p.dias} d`}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        </>)}

        {tabHub==='resumen' && enfoque === 'PASTOR' && (<>
        <div className="card" style={{marginBottom:20}}>
          <div style={{marginBottom:14}}>
            <h2 style={{fontSize:18,fontWeight:800,margin:0,fontFamily:'var(--font-title)'}}>Resumen pastoral</h2>
            <p style={{fontSize:13,color:'var(--text-muted)',margin:'4px 0 0'}}>Panorama y personas que necesitan cuidado.</p>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:10,marginBottom:14}}>
            {[
              {label:'Nuevas este mes', val:t.nuevosMes||0, to:'/personas'},
              {label:'Asistencia promedio', val:`${t.pctAsistencia||0}%`, to:'/asistencia'},
              {label:'Para cuidar', val:(t.seguimientosVencidos||0)+(t.visitantesSinConsolidar||0), to:'/alertas', danger:((t.seguimientosVencidos||0)+(t.visitantesSinConsolidar||0))>0},
              {label:'Seguimientos pendientes', val:t.sinSeguimiento||0, to:'/alertas'},
            ].map(s=>(
              <button key={s.label} onClick={()=>navigate(s.to)} style={{textAlign:'left',padding:'14px',borderRadius:'var(--r)',border:'1px solid var(--border)',background:'var(--bg)',cursor:'pointer'}}>
                <div style={{fontSize:12,color:'var(--text-2)',fontWeight:600,marginBottom:6}}>{s.label}</div>
                <div style={{fontSize:28,fontWeight:800,color:s.danger?'var(--c-danger)':'var(--text)',lineHeight:1}}>{s.val}</div>
              </button>
            ))}
          </div>
          {(proximosContactos||[]).length>0 && (
            <div>
              <div style={{fontSize:12,fontWeight:700,color:'var(--text-2)',marginBottom:8}}>Personas para contactar</div>
              <div style={{display:'flex',flexDirection:'column',gap:6}}>
                {(proximosContactos||[]).slice(0,6).map((c,i)=>(
                  <button key={i} onClick={()=>navigate('/consolidacion')} style={{display:'flex',justifyContent:'space-between',gap:10,padding:'10px 12px',borderRadius:8,border:'1px solid var(--border)',background:'var(--surface)',cursor:'pointer',textAlign:'left'}}>
                    <span style={{fontSize:13,fontWeight:600,color:'var(--text)'}}>{c.nombre} {c.apellido}</span>
                    <span style={{fontSize:12,color:'var(--text-muted)'}}>{c.proximoContacto||''}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        </>)}

        {tabHub==='resumen' && enfoque === 'LIDER' && <MiAreaHome navigate={navigate} />}

        {tabHub==='resumen' && enfoque !== 'SECRETARIA' && enfoque !== 'PASTOR' && enfoque !== 'LIDER' && (<>
        <div className="dashboard-welcome" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24, flexWrap:'wrap', gap:12 }}>
          <div>
            <h1 style={{ fontSize:28, fontWeight:800, letterSpacing:'-0.6px', margin:'0 0 4px', fontFamily:'var(--font-title)' }}>
              {saludo}, {user?.nombre?.split(' ')[0] || txt('pastor')}
            </h1>
            <p style={{ fontSize:14, color:'var(--text-2)', margin:0 }}>{hoyStr.charAt(0).toUpperCase() + hoyStr.slice(1)}</p>
          </div>
          {t.nuevosMes > 0 && (
            <a href="/personas" onClick={e => { e.preventDefault(); navigate('/personas') }} style={{ textDecoration:'none', color:'inherit',
              padding:'10px 16px', borderRadius:'var(--r)', cursor:'pointer',
              background:'color-mix(in srgb, var(--pop) 16%, transparent)', border:'1px solid color-mix(in srgb, var(--pop) 45%, transparent)',
              display:'flex', alignItems:'center', gap:8,
            }}>
              <Icons.TrendingUp size={18} color='var(--pop)' />
              <div>
                <div style={{ fontSize:14, fontWeight:700, color:'var(--pop)' }}>+{t.nuevosMes} {txt('newThisMonth')}</div>
                <div style={{ fontSize:12, color:'var(--text-2)' }}>{txt('newPeople')}</div>
              </div>
            </a>
          )}
        </div>

        {completionPct !== null && (
          <div style={{ marginBottom: 20 }}>
            <ProfileSummaryCard
              initials={initials}
              name={user?.nombre || txt('pastor')}
              line2={planLabel}
              line3={roleLabel}
              subLabel={user?.email || hoyStr.charAt(0).toUpperCase() + hoyStr.slice(1)}
              newCount={`+${t.nuevosMes || 0}`}
              newLabel={txt('newThisMonth')}
              attendanceLabel={txt('attendance')}
              attendancePct={pct}
              completionPct={completionPct}
              completionLabel={txt('firstSteps')}
              saved={cardSaved}
              onShare={shareDashboard}
              onToggleSave={toggleCardSaved}
              shareLabel="Compartir"
              saveLabel="Guardar resumen"
            />
          </div>
        )}

        <OnboardingChecklist navigate={navigate} prog={overview?.onboarding || null} billingEstado={overview?.billing || null} copy={copy} txt={txt} />

        <div style={{ display:'grid', gridTemplateColumns:`repeat(${ori.colsStats},1fr)`, gap: ori.isPhone ? 8 : 12, marginBottom: 20 }}>
          {[
            { val: t.personas || 0,  lbl: txt('total'),      Ic: Icons.Users,       color:'var(--primary)', path:'/personas' },
            { val: t.visitantes||0,  lbl: txt('visitors'),   Ic: Icons.UserPlus,    color:'var(--primary)', path:'/personas' },
            { val: t.grupos   || 0,  lbl: txt('groups'),     Ic: Icons.Groups,      color:'var(--primary)', path:'/grupos' },
            { val: pct+'%',          lbl: txt('attendance'), Ic: Icons.Reports,     color: pctColor, path:'/asistencia' },
          ].map(s => (
            <a href={s.path} key={s.lbl} onClick={e => { e.preventDefault(); navigate(s.path) }}
              style={{
                background:'var(--surface)', border:'1px solid var(--border)', boxShadow:'var(--shadow-card)', textDecoration:'none', color:'inherit',
                borderRadius:'var(--r-lg)', padding: ori.isPhone ? '16px 10px' : '22px 16px',
                display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                gap:8, cursor:'pointer', transition:'box-shadow .15s, transform .15s, border-color .15s', textAlign:'center',
              }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow='var(--shadow-card-hover)'; e.currentTarget.style.borderColor='var(--primary)'; e.currentTarget.style.transform='translateY(-1px)' }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow='var(--shadow-card)'; e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.transform='' }}>
              <div style={{
                width:44, height:44, borderRadius:'var(--r)',
                background:'var(--primary-soft)',
                display:'flex', alignItems:'center', justifyContent:'center',
              }}>
                <s.Ic size={21} color="var(--primary)" />
              </div>
              <div style={{ fontSize: ori.isPhone ? 24 : 29, fontWeight:800, color:s.color, lineHeight:1, letterSpacing:'-1px' }}>{s.val}</div>
              <div style={{ fontSize:12, fontWeight:600, color:'var(--text-2)', lineHeight:1.2 }}>{s.lbl}</div>
            </a>
          ))}
        </div>

        {(t.seguimientosVencidos > 0 || t.visitantesSinConsolidar > 0) && (
          <a href="/alertas" onClick={e => { e.preventDefault(); navigate('/alertas') }} style={{ textDecoration:'none', color:'inherit',
            display:'flex', alignItems:'center', gap:12, padding:'11px 16px',
            borderRadius:'var(--r-lg)', marginBottom:20, cursor:'pointer',
            background:'var(--c-danger-bg)', border:'1px solid var(--c-danger-brd)',
            transition:'opacity .15s',
          }}>
            <Icons.AlertTriangle size={20} color='var(--c-danger)' />
            <div style={{ flex:1 }}>
              <span style={{ fontSize:14, fontWeight:700, color:'var(--c-danger)' }}>
                {[
                  t.seguimientosVencidos   > 0 && `${t.seguimientosVencidos} ${txt('overdueFollowUps')}`,
                  t.visitantesSinConsolidar> 0 && `${t.visitantesSinConsolidar} ${txt('unconsolidatedVisitors')}`,
                ].filter(Boolean).join(' · ')}
              </span>
            </div>
            <span style={{ fontSize:13, color:'var(--c-danger)', fontWeight:700 }}>{txt('viewAlerts')}</span>
          </a>
        )}

        <div className="dashboard-grid" style={{ display:'grid', gridTemplateColumns:`repeat(${ori.cols2},1fr)`, gap: ori.isPhone ? 10 : 16, marginBottom:16 }}>

          {/* Últimos cultos */}
          <div className="card">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <h3 style={{ fontSize:15, fontWeight:700, margin:0, fontFamily:'var(--font-title)' }}>{txt('recentServices')}</h3>
              <button className="btn btn-ghost btn-xs" onClick={() => navigate('/asistencia')}>{txt('seeAll')}</button>
            </div>
            {(overview?.asistenciaReciente || []).length === 0
              ? <div className="empty" style={{ padding:'20px 0' }}><p style={{fontSize:14, color:'var(--text-2)'}}>{txt('noServices')}<br/>{txt('createFirstService')}</p></div>
              : (overview?.asistenciaReciente || []).slice(0, 5).map((c, i) => {
                  const p = c.total > 0 ? Math.round(c.presentes / c.total * 100) : 0
                  const col = p >= 70 ? 'var(--c-success)' : p >= 45 ? 'var(--c-warning)' : 'var(--c-danger)'
                  return (
                    <div key={i} style={{ marginBottom:10 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:14, marginBottom:4 }}>
                        <span style={{ fontWeight:600, color:'var(--text)' }}>{c.nombre}</span>
                        <span style={{ color:col, fontWeight:700 }}>{c.presentes}/{c.total} · {p}%</span>
                      </div>
                      <Bar pct={p} color={col} />
                    </div>
                  )
                })
            }
          </div>

          {/* Próximos seguimientos */}
          <div className="card">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <h3 style={{ fontSize:15, fontWeight:700, margin:0, fontFamily:'var(--font-title)', display:'flex', alignItems:'center', gap:6 }}><Icons.History size={17} color="var(--primary)" />{txt('followUps')}</h3>
              <button className="btn btn-ghost btn-xs" onClick={() => navigate('/alertas')}>{txt('seeAll')}</button>
            </div>
            {(overview?.proximosContactos || []).length === 0
              ? <div className="empty" style={{ padding:'20px 0' }}>
                  <div className="empty-icon"><Icons.History size={28} color='var(--primary)' /></div>
                  <p style={{fontSize:14, color:'var(--text-2)'}}>{txt('noFollowUps')}</p>
                </div>
              : (overview?.proximosContactos || []).slice(0, 6).map((s, i) => {
                  const dias    = daysUntilDate(s.proximoContacto)
                  const urgente = dias < 0
                  const pronto  = dias > 0 && dias <= 3
                  const col     = urgente ? 'var(--c-danger)' : pronto ? 'var(--c-warning)' : 'var(--text-muted)'
                  const bg      = urgente ? 'var(--c-danger-bg)' : pronto ? 'var(--c-warning-bg)' : 'var(--bg)'
                  return (
                    <div key={i}
                      style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'7px 0', borderBottom:'1px solid var(--border)', cursor:'pointer' }}
                      onClick={() => navigate(`/personas/${s.personaId}`)}>
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        <Avatar nombre={s.nombre} apellido={s.apellido} size={34} />
                        <div>
                          <div style={{ fontSize:14, fontWeight:600 }}>{s.nombre} {s.apellido}</div>
                          <div style={{ fontSize:12, color:'var(--text-2)' }}>{s.tipo}</div>
                        </div>
                      </div>
                      <span style={{ fontSize:11, fontWeight:700, padding:'4px 10px', borderRadius:20, background:bg, color:col, whiteSpace:'nowrap' }}>
                        {urgente ? txt('overdue') : dias === 0 ? txt('today') : `${dias}d`}
                      </span>
                    </div>
                  )
                })
            }
          </div>

          {/* Cumpleaños */}
          <div className="card">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <h3 style={{ fontSize:15, fontWeight:700, margin:0, fontFamily:'var(--font-title)', display:'flex', alignItems:'center', gap:6 }}><Icons.Heart size={17} color="var(--primary)" />{txt('birthdays')}</h3>
              <span style={{ fontSize:12, color:'var(--text-2)' }}>{txt('next30')}</span>
            </div>
            {(overview?.cumpleanos || []).length === 0
              ? <div className="empty" style={{ padding:'20px 0' }}><p style={{fontSize:14, color:'var(--text-2)'}}>{txt('noBirthdays')}</p></div>
              : (overview?.cumpleanos || []).slice(0, 5).map((p, i) => {
                  const dias = Number.isFinite(Number(p.dias)) ? Number(p.dias) : daysUntilBirthday(p.cumDia)
                  return (
                    <div key={i}
                      style={{ display:'flex', alignItems:'center', gap:10, padding:'7px 0', borderBottom:'1px solid var(--border)', cursor:'pointer' }}
                      onClick={() => navigate(`/personas/${p.id}`)}>
                      <Avatar nombre={p.nombre} apellido={p.apellido} size={36} />
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:14, fontWeight:600 }}>{p.nombre} {p.apellido}</div>
                        <div style={{ fontSize:12, color:'var(--text-2)' }}>
                          {formatBirthday(p, txt('locale'))}
                        </div>
                      </div>
                      <span style={{
                        fontSize:11, fontWeight:700, padding:'4px 10px', borderRadius:20, whiteSpace:'nowrap',
                        background: dias === 0 ? 'var(--c-success-bg)' : 'var(--bg)',
                        color: dias === 0 ? 'var(--c-success)' : 'var(--text-muted)',
                      }}>
                        {dias === 0 ? txt('todayBang') : txt('inDays').replace('{days}', dias ?? 0)}
                      </span>
                    </div>
                  )
                })
            }
          </div>

          {/* Acceso rápido */}
          <div className="card">
            <h3 style={{ fontSize:15, fontWeight:700, marginBottom:14, fontFamily:'var(--font-title)' }}>{txt('quick')}</h3>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(100px,1fr))', gap:8 }}>
              {[
                { Ic: Icons.UserPlus,   label:copy.actions[0][0], desc:copy.actions[0][1], path:'/personas',     color:'var(--primary)' },
                { Ic: Icons.Attendance, label:copy.actions[1][0], desc:copy.actions[1][1], path:'/asistencia',   color:'var(--primary)' },
                { Ic: Icons.QrCode,     label:copy.actions[2][0], desc:copy.actions[2][1], path:'/checkin',      color:'var(--primary)' },
              ].map(a => (
                <button key={a.path} onClick={() => navigate(a.path)}
                  style={{
                    display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'flex-start',
                    gap:0, padding:'16px 10px 14px', borderRadius:'var(--r-lg)', cursor:'pointer',
                    background:'var(--bg)', border:'1px solid var(--border)',
                    transition:'all .15s', textAlign:'center', width:'100%',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.background = 'var(--primary-soft)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg)' }}>
                  <div style={{
                    width:44, height:44, borderRadius:'var(--r)', marginBottom:8,
                    background:'var(--primary-soft)',
                    display:'flex', alignItems:'center', justifyContent:'center',
                  }}>
                    <a.Ic size={21} color="var(--primary)" />
                  </div>
                  <div style={{ fontSize:13, fontWeight:700, color:'var(--text)', lineHeight:1.3, marginBottom:2 }}>{a.label}</div>
                  <div style={{ fontSize:12, fontWeight:400, color:'var(--text-2)', lineHeight:1.3 }}>{a.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="dashboard-grid" style={{ display:'grid', gridTemplateColumns:`repeat(${ori.cols2},1fr)`, gap: ori.isPhone ? 10 : 16, marginBottom:16 }}>

          {/* Crecimiento mensual (barras) */}
          <div className="card">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <h3 style={{ fontSize:15, fontWeight:700, margin:0, fontFamily:'var(--font-title)', display:'flex', alignItems:'center', gap:6 }}><Icons.Reports size={17} color="var(--primary)" />{txt('growth')}</h3>
              <span style={{ fontSize:12, color:'var(--text-2)' }}>{txt('last12')}</span>
            </div>
            {(overview?.crecimientoMensual || []).length === 0
              ? <div className="empty" style={{ padding:'16px 0' }}><p style={{fontSize:14, color:'var(--text-2)'}}>{txt('noGrowth')}</p></div>
              : (() => {
                  const data = (overview?.crecimientoMensual || []).slice(-12)
                  const max  = Math.max(...data.map(m => m.nuevos || 0), 1)
                  return (
                    <div style={{ display:'flex', alignItems:'flex-end', gap:5, height:96 }}>
                      {data.map((m, i) => {
                        const h  = Math.max(Math.round((m.nuevos || 0) / max * 100), 4)
                        const esUltimo = i === data.length - 1
                        return (
                          <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:3 }}>
                            {(m.nuevos || 0) > 0 && (
                              <span style={{ fontSize:12, color: esUltimo ? 'var(--primary)' : 'var(--text-2)', fontWeight:700 }}>
                                {m.nuevos}
                              </span>
                            )}
                            <div style={{
                              width:'100%', height:`${h}%`, minHeight:4,
                              background: esUltimo ? 'var(--gradient)' : 'var(--primary-fill)',
                              opacity: esUltimo ? 1 : 0.4,
                              borderRadius:'4px 4px 0 0',
                              transition:'height .4s ease',
                            }} />
                            <span style={{ fontSize:11, fontWeight:600, color:'var(--text-2)', writingMode:'initial' }}>
                              {(m.mes || '').slice(5)}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )
                })()
            }
          </div>

          {/* Panel de estado */}
          <div className="card">
            <h3 style={{ fontSize:13, fontWeight:700, marginBottom:14, display:'flex', alignItems:'center', gap:6 }}><Icons.Shield size={17} color="var(--primary)" />{txt('status')}</h3>
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {[
                { lbl:txt('consolidation'), val: t.consolidacionActiva || 0, icon:<Icons.Heart size={16} color="var(--c-danger)" />,          path:'/consolidacion', warn: t.consolidacionActiva > 0 },
                { lbl:txt('noTracking'), val: t.sinSeguimiento    || 0, icon:<Icons.AlertTriangle size={16} color="var(--c-warning)" />,   path:'/alertas',       danger: t.sinSeguimiento > 0 },
              ].map(s => (
                <a href={s.path} key={s.lbl} onClick={e => { e.preventDefault(); navigate(s.path) }}
                  style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'11px 12px', borderRadius:'var(--r)', cursor:'pointer', background:'var(--bg)', border:'1px solid var(--border)', transition:'background .15s', textDecoration:'none', color:'inherit' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-2)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'var(--bg)'}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    {s.icon}
                    <span style={{ fontSize:13, fontWeight:600, color:'var(--text)' }}>{s.lbl}</span>
                  </div>
                  <span style={{
                    fontSize:16, fontWeight:800,
                    color: s.danger && s.val > 0 ? 'var(--c-danger)' : s.ok && s.val > 0 ? 'var(--c-success)' : s.warn && s.val > 0 ? 'var(--c-warning)' : 'var(--text-muted)',
                  }}>{s.val}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
        </>)}

        {tabHub==='analytics' && tieneModulo('analytics') && <AnalyticsContenido />}
      </main>
    </div>
  )
}

function MiAreaHome({ navigate }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let alive = true
    apiFetch('/stats/mi-area').then(d => { if (alive) setData(d) }).catch(() => {}).finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])
  if (loading) return <div className="card"><p style={{color:'var(--text-muted)',margin:0}}>Cargando tu área…</p></div>
  const grupo = data?.grupo
  if (!grupo) return (
    <div className="card" style={{marginBottom:20}}>
      <h2 style={{fontSize:18,fontWeight:800,margin:'0 0 6px',fontFamily:'var(--font-title)'}}>Mi área</h2>
      <p style={{fontSize:13,color:'var(--text-muted)',margin:0}}>Todavía no tenés un grupo o ministerio asignado. Pedile a un administrador que te asigne como líder de un grupo.</p>
    </div>
  )
  const miembros = data?.miembros || []
  return (
    <div className="card" style={{marginBottom:20}}>
      <div style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap',marginBottom:14}}>
        <div>
          <div style={{fontSize:12,color:'var(--text-muted)',fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em'}}>Mi área</div>
          <h2 style={{fontSize:20,fontWeight:800,margin:'4px 0 0',fontFamily:'var(--font-title)'}}>{grupo.nombre}</h2>
          <p style={{fontSize:13,color:'var(--text-muted)',margin:'4px 0 0'}}>{miembros.length} personas{grupo.cultoDia ? ` · ${grupo.cultoDia}` : ''}</p>
        </div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button className="btn btn-primary btn-sm" onClick={()=>navigate('/asistencia')}>Tomar asistencia</button>
          <button className="btn btn-ghost btn-sm" onClick={()=>navigate('/mensajes')}>Mensaje</button>
        </div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:8}}>
        {miembros.slice(0,12).map(p => (
          <div key={p.id} style={{display:'flex',justifyContent:'space-between',gap:8,padding:'10px 12px',borderRadius:8,border:'1px solid var(--border)',background:'var(--bg)'}}>
            <span style={{fontSize:13,fontWeight:600,color:'var(--text)'}}>{p.nombre} {p.apellido}</span>
            <span style={{fontSize:11,color:'var(--text-muted)'}}>{p.estado||''}</span>
          </div>
        ))}
        {miembros.length===0 && <p style={{fontSize:13,color:'var(--text-muted)',margin:0}}>Este grupo todavía no tiene miembros cargados.</p>}
      </div>
    </div>
  )
}
