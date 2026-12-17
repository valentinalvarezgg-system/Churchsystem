import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icons from '../components/Icons.jsx'
import Menu from '../components/Menu.jsx'
import { apiFetch, getUser } from '../services/api.js'
import { ConfirmModal } from '../components/Modal.jsx'
import { toast } from '../components/Toast.jsx'
import { makeI18n } from '../lib/i18n.js'

const CAL_I18N = {
  es: {
    title:'Calendario', eventsInList:'{n} eventos en la lista', eventsThisMonth:'{n} eventos este mes',
    monthBtn:'Mes', listBtn:'Lista', subscribe:'Suscribir', subscribeTip:'Suscribir en Apple, Google u Outlook',
    newEventBtn:'+ Evento', today:'Hoy', allDay:'Todo el día', moreEvents:'+{n} más',
    upcoming:'Próximos', pastEvents:'Pasados', noUpcomingEvents:'Sin eventos próximos', noEvents:'Sin eventos',
    createFirstHint:'Creá el primer evento y va a aparecer acá, en el calendario y en el feed de tu calendario personal.',
    emptyHint:'Cuando haya eventos, van a aparecer acá.', createFirstBtn:'Crear primer evento',
    confirmationsBtn:'✅ Confirmaciones', recDaily:'Diario', recWeekly:'Semanal', recMonthly:'Mensual', recYearly:'Anual',
    finished:'Finalizado', tomorrow:'Mañana', inDays:'En {d} días', upcomingEvents:'Próximos eventos',
    types:'Tipos', noDate:'Sin fecha', feedTitle:'Suscribir calendario', feedDesc:'Copiá esta URL y suscribila en tu calendario: los eventos de tu iglesia se actualizan solos.',
    feedGenerating:'Generando URL…', copied:'¡Copiado!', copyBtn:'Copiar', feedError:'No se pudo generar la URL. Cerrá y reintentá.',
    feedApple:'Calendario → Archivo → Nuevo calendario por suscripción → pegá la URL. En iPhone: Ajustes → Calendario → Cuentas → Agregar cuenta → Otros → Agregar calendario por suscripción.',
    feedGoogle:'calendar.google.com → Configuración → Agregar calendario → Desde URL → pegá la dirección.',
    feedOutlook:'Agregar calendario → Suscribirse desde la web → pegá la URL.',
    editEventTitle:'Editar evento', newEventTitle:'Nuevo evento', eventTitleLabel:'Título *', eventTitlePh:'Nombre del evento',
    typeLabel:'Tipo', dateRequired:'Fecha *', timeLabel:'Hora', placeLabel:'Lugar', placePh:'Salón principal, zoom...',
    recurrenceLabel:'Recurrencia', recNone:'No se repite', recEnd:'Fin de recurrencia (opcional)',
    saveChanges:'Guardar cambios', saveEvent:'Guardar evento', deleteEventQ:'¿Eliminar evento?',
    deleteEventMsg:'Este evento será eliminado permanentemente del calendario.',
    rsvpLoadError:'No se pudieron cargar las respuestas.', yes:'✅ Sí', no:'❌ No', maybe:'🤔 Tal vez',
    waInviteTitle:'Enviar invitación con confirmación por WhatsApp', shareLinkBtn:'💬 Compartir link de confirmación',
    linkHelp:'El link incluye botones Sí / No. Al hacer clic, la persona confirma automáticamente y aparece en esta lista.',
    responsesCount:'Respuestas ({n})', noResponses:'Todavía no hay confirmaciones. Compartí el link para empezar a recibir respuestas.',
    loadTimeout:'La carga tardó demasiado. Revisá tu conexión y reintentá.', loadListError:'No se pudo cargar la lista de eventos',
    waInvite:'¿Vas a asistir a *{title}* el {date}?\n\n✅ Sí: {baseUrl}/api/eventos/rsvp/confirmar?token={token}&r=SI&ig=0\n❌ No puedo: {baseUrl}/api/eventos/rsvp/confirmar?token={token}&r=NO&ig=0',
  },
  pt: {
    title:'Calendário', eventsInList:'{n} eventos na lista', eventsThisMonth:'{n} eventos este mês',
    monthBtn:'Mês', listBtn:'Lista', subscribe:'Assinar', subscribeTip:'Assinar no Apple, Google ou Outlook',
    newEventBtn:'+ Evento', today:'Hoje', allDay:'Dia inteiro', moreEvents:'+{n} mais',
    upcoming:'Próximos', pastEvents:'Passados', noUpcomingEvents:'Sem próximos eventos', noEvents:'Sem eventos',
    createFirstHint:'Crie o primeiro evento e ele vai aparecer aqui, no calendário e no feed do seu calendário pessoal.',
    emptyHint:'Quando houver eventos, eles vão aparecer aqui.', createFirstBtn:'Criar primeiro evento',
    confirmationsBtn:'✅ Confirmações', recDaily:'Diário', recWeekly:'Semanal', recMonthly:'Mensal', recYearly:'Anual',
    finished:'Finalizado', tomorrow:'Amanhã', inDays:'Em {d} dias', upcomingEvents:'Próximos eventos',
    types:'Tipos', noDate:'Sem data', feedTitle:'Assinar calendário', feedDesc:'Copie esta URL e assine-a no seu calendário: os eventos da sua igreja se atualizam sozinhos.',
    feedGenerating:'Gerando URL…', copied:'Copiado!', copyBtn:'Copiar', feedError:'Não foi possível gerar a URL. Feche e tente novamente.',
    feedApple:'Calendário → Arquivo → Novo calendário por assinatura → cole a URL. No iPhone: Ajustes → Calendário → Contas → Adicionar conta → Outros → Adicionar calendário por assinatura.',
    feedGoogle:'calendar.google.com → Configurações → Adicionar calendário → Por URL → cole o endereço.',
    feedOutlook:'Adicionar calendário → Assinar pela web → cole a URL.',
    editEventTitle:'Editar evento', newEventTitle:'Novo evento', eventTitleLabel:'Título *', eventTitlePh:'Nome do evento',
    typeLabel:'Tipo', dateRequired:'Data *', timeLabel:'Hora', placeLabel:'Local', placePh:'Salão principal, zoom...',
    recurrenceLabel:'Recorrência', recNone:'Não se repete', recEnd:'Fim da recorrência (opcional)',
    saveChanges:'Salvar alterações', saveEvent:'Salvar evento', deleteEventQ:'Excluir evento?',
    deleteEventMsg:'Este evento será excluído permanentemente do calendário.',
    rsvpLoadError:'Não foi possível carregar as respostas.', yes:'✅ Sim', no:'❌ Não', maybe:'🤔 Talvez',
    waInviteTitle:'Enviar convite com confirmação pelo WhatsApp', shareLinkBtn:'💬 Compartilhar link de confirmação',
    linkHelp:'O link inclui botões Sim / Não. Ao clicar, a pessoa confirma automaticamente e aparece nesta lista.',
    responsesCount:'Respostas ({n})', noResponses:'Ainda não há confirmações. Compartilhe o link para começar a receber respostas.',
    loadTimeout:'O carregamento demorou demais. Verifique sua conexão e tente novamente.', loadListError:'Não foi possível carregar a lista de eventos',
    waInvite:'Você vai participar de *{title}* no dia {date}?\n\n✅ Sim: {baseUrl}/api/eventos/rsvp/confirmar?token={token}&r=SI&ig=0\n❌ Não posso: {baseUrl}/api/eventos/rsvp/confirmar?token={token}&r=NO&ig=0',
  },
  en: {
    title:'Calendar', eventsInList:'{n} events in the list', eventsThisMonth:'{n} events this month',
    monthBtn:'Month', listBtn:'List', subscribe:'Subscribe', subscribeTip:'Subscribe in Apple, Google or Outlook',
    newEventBtn:'+ Event', today:'Today', allDay:'All day', moreEvents:'+{n} more',
    upcoming:'Upcoming', pastEvents:'Past', noUpcomingEvents:'No upcoming events', noEvents:'No events',
    createFirstHint:'Create the first event and it will appear here, in the calendar and in your personal calendar feed.',
    emptyHint:'When there are events, they will appear here.', createFirstBtn:'Create first event',
    confirmationsBtn:'✅ Confirmations', recDaily:'Daily', recWeekly:'Weekly', recMonthly:'Monthly', recYearly:'Yearly',
    finished:'Finished', tomorrow:'Tomorrow', inDays:'In {d} days', upcomingEvents:'Upcoming events',
    types:'Types', noDate:'No date', feedTitle:'Subscribe to calendar', feedDesc:'Copy this URL and subscribe it in your calendar: your church events update automatically.',
    feedGenerating:'Generating URL…', copied:'Copied!', copyBtn:'Copy', feedError:'Could not generate the URL. Close and try again.',
    feedApple:'Calendar → File → New Calendar Subscription → paste the URL. On iPhone: Settings → Calendar → Accounts → Add Account → Other → Add Subscribed Calendar.',
    feedGoogle:'calendar.google.com → Settings → Add calendar → From URL → paste the address.',
    feedOutlook:'Add calendar → Subscribe from web → paste the URL.',
    editEventTitle:'Edit event', newEventTitle:'New event', eventTitleLabel:'Title *', eventTitlePh:'Event name',
    typeLabel:'Type', dateRequired:'Date *', timeLabel:'Time', placeLabel:'Place', placePh:'Main hall, zoom...',
    recurrenceLabel:'Recurrence', recNone:'Does not repeat', recEnd:'Recurrence end (optional)',
    saveChanges:'Save changes', saveEvent:'Save event', deleteEventQ:'Delete event?',
    deleteEventMsg:'This event will be permanently deleted from the calendar.',
    rsvpLoadError:'Could not load the answers.', yes:'✅ Yes', no:'❌ No', maybe:'🤔 Maybe',
    waInviteTitle:'Send invitation with confirmation via WhatsApp', shareLinkBtn:'💬 Share confirmation link',
    linkHelp:'The link includes Yes / No buttons. When clicked, the person confirms automatically and appears in this list.',
    responsesCount:'Answers ({n})', noResponses:'No confirmations yet. Share the link to start receiving answers.',
    loadTimeout:'Loading took too long. Check your connection and try again.', loadListError:'Could not load the event list',
    waInvite:'Will you attend *{title}* on {date}?\n\n✅ Yes: {baseUrl}/api/eventos/rsvp/confirmar?token={token}&r=SI&ig=0\n❌ I can\'t: {baseUrl}/api/eventos/rsvp/confirmar?token={token}&r=NO&ig=0',
  },
}

const TIPOS  = ['CULTO','REUNION','EVENTO','CAPACITACION','RETIRO','OTRO']
const TCOLOR = { CULTO:'var(--c-info)', REUNION:'var(--c-purple)', EVENTO:'var(--c-success)', CAPACITACION:'var(--c-warning)', RETIRO:'var(--c-danger)', OTRO:'var(--text-muted)' }
const EMPTY  = { titulo:'', tipo:'CULTO', fecha: new Date().toISOString().slice(0,10), hora:'', lugar:'', descripcion:'', todoElDia:false, recurrencia:'NONE', recurrenciaFin:'' }

function diasRestantes(fecha, t) {
  const hoy0 = new Date(); hoy0.setHours(0,0,0,0)
  const ev = new Date(String(fecha).slice(0,10) + 'T00:00:00')
  const diff = Math.round((ev - hoy0) / 86400000)
  if (isNaN(diff)) return { label: '', color: 'var(--text-muted)' }
  if (diff < 0) return { label: t('finished'), color: 'var(--text-muted)' }
  if (diff === 0) return { label: t('today'), color: 'var(--c-danger)' }
  if (diff === 1) return { label: t('tomorrow'), color: 'var(--c-warning)' }
  return { label: t('inDays').replace('{d}', diff), color: 'var(--c-success)' }
}

// ── Modal RSVP (confirmaciones) — portado de la ex página Eventos ───
function RsvpModal({ evento, onClose }) {
  const t = makeI18n(CAL_I18N)
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    apiFetch(`/eventos/${evento.id}/rsvp`)
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [evento.id])

  const baseUrl = window.location.origin.replace('/app','')
  const waLink = () => {
    const token = btoa(`${evento.id}-${Date.now()}`).slice(0,16)
    return `https://wa.me/?text=${encodeURIComponent(t('waInvite').replace('{title}', evento.titulo).replace('{date}', String(evento.fecha).slice(0,10)).replace('{baseUrl}', baseUrl).replace('{token}', token))}`
  }

  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal" style={{maxWidth:480}}>
        <div className="modal-header">
          <h3 className="modal-title">{t('confirmationsBtn')}: {evento.titulo}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {loading ? <p style={{color:'var(--text-muted)'}}>{t('loading')}</p> : !data ? <p>{t('rsvpLoadError')}</p> : (
            <>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,marginBottom:16}}>
                {[[t('yes'),data.si,'var(--c-success)'],[t('no'),data.no,'var(--c-danger)'],[t('maybe'),data.talvez,'var(--c-warning)']].map(([l,v,c])=>(
                  <div key={l} style={{textAlign:'center',background:'var(--bg-2)',borderRadius:10,padding:'12px 8px'}}>
                    <div style={{fontSize:26,fontWeight:800,color:c}}>{v}</div>
                    <div style={{fontSize:11,color:'var(--text-muted)'}}>{l}</div>
                  </div>
                ))}
              </div>

              <div style={{background:'var(--bg-2)',borderRadius:10,padding:'12px',marginBottom:14}}>
                <div style={{fontSize:12,fontWeight:600,marginBottom:8}}>{t('waInviteTitle')}</div>
                <a href={waLink()} target="_blank" rel="noopener noreferrer"
                  style={{display:'inline-flex',alignItems:'center',gap:6,padding:'8px 14px',borderRadius:8,background:'#25D366',color:'#fff',fontSize:12,fontWeight:600,textDecoration:'none'}}>
                  {t('shareLinkBtn')}
                </a>
                <p style={{fontSize:11,color:'var(--text-muted)',marginTop:6}}>{t('linkHelp')}</p>
              </div>

              {data.detalle?.length > 0 && (
                <div>
                  <div style={{fontSize:12,fontWeight:600,marginBottom:8}}>{t('responsesCount').replace('{n}', data.total)}</div>
                  <div style={{maxHeight:200,overflowY:'auto',display:'flex',flexDirection:'column',gap:4}}>
                    {data.detalle.map(r => (
                      <div key={r.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 10px',background:'var(--bg-2)',borderRadius:6,fontSize:12}}>
                        <span>{r.nombre} {r.apellido || ''}</span>
                        <span style={{fontWeight:700,color: r.respuesta==='SI'?'var(--c-success)':r.respuesta==='NO'?'var(--c-danger)':'var(--c-warning)'}}>
                          {r.respuesta==='SI'?t('yes'):r.respuesta==='NO'?t('no'):t('maybe')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {data.total === 0 && <p style={{color:'var(--text-muted)',fontSize:13,textAlign:'center',padding:'12px 0'}}>{t('noResponses')}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Calendario() {
  const user    = getUser()
  const t = makeI18n(CAL_I18N)
  const lang = (localStorage.getItem('church_lang') || 'es').slice(0, 2)
  const locale = lang === 'pt' ? 'pt-BR' : lang === 'en' ? 'en-US' : 'es-AR'
  const MESES = Array.from({ length: 12 }, (_, i) => new Date(2024, i, 1).toLocaleDateString(locale, { month: 'long' }))
  const DIAS = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + i).toLocaleDateString(locale, { weekday: 'short' }))
  const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s
  const contarEventos = (key, n) => {
    const txt = t(key).replace('{n}', n)
    return n === 1 ? txt.replace(/\beventos\b/i, 'evento').replace(/\bevents\b/i, 'event') : txt
  }
  const canEdit = ['PASTOR_GENERAL','PASTOR_CULTO','CONSOLIDACION'].includes(user?.rol)
  const hoy     = new Date()
  const [searchParams] = useSearchParams()

  const [año, setAño]       = useState(hoy.getFullYear())
  const [mes, setMes]       = useState(hoy.getMonth())
  const [eventos, setEventos]   = useState([])
  const [proximos, setProximos] = useState([])
  const [modal, setModal]   = useState(false)
  const [form, setForm]     = useState(EMPTY)
  const [selEv, setSelEv]   = useState(null)
  const [view, setView]     = useState(() => searchParams.get('vista') === 'lista' ? 'lista' : 'mes') // mes | lista
  const [confirmDelEv, setConfirmDelEv] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [showFeed, setShowFeed] = useState(false)
  const [feedUrl, setFeedUrl]   = useState('')
  const [feedCopied, setFeedCopied] = useState(false)
  const [listaEventos, setListaEventos] = useState([])
  const [listaLoading, setListaLoading] = useState(false)
  const [filtro, setFiltro] = useState('proximos')
  const [editando, setEditando] = useState(null)
  const [rsvpEvento, setRsvpEvento] = useState(null)

  async function load() {
    setLoading(true); setError(null)
    const desde = new Date(año, mes, 1).toISOString().slice(0,10)
    const hasta = new Date(año, mes+1, 0).toISOString().slice(0,10)
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 12000)
    try {
      const [ev, prox] = await Promise.all([
        apiFetch(`/eventos?desde=${desde}&hasta=${hasta}`, { signal: ctrl.signal }),
        apiFetch('/eventos/proximos', { signal: ctrl.signal })
      ])
      setEventos(ev||[]); setProximos(prox||[])
    } catch(e) {
      setError(e.name === 'AbortError' ? t('loadTimeout') : e.message)
    } finally {
      clearTimeout(timer)
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [año, mes])

  const loadLista = useCallback(async () => {
    setListaLoading(true)
    const hoyS = new Date().toISOString().slice(0,10)
    const en90 = new Date(Date.now() + 90*86400000).toISOString().slice(0,10)
    let url = '/eventos'
    if (filtro === 'proximos') url += `?desde=${hoyS}&hasta=${en90}`
    else if (filtro === 'pasados') url += `?desde=2000-01-01&hasta=${hoyS}`
    else url += `?desde=2000-01-01&hasta=2099-12-31`
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 12000)
    try {
      setListaEventos(await apiFetch(url, { signal: ctrl.signal }) || [])
    } catch(e) {
      if (e.name !== 'AbortError') toast.error(e.message || t('loadListError'))
      setListaEventos([])
    } finally {
      clearTimeout(timer)
      setListaLoading(false)
    }
  }, [filtro])

  useEffect(() => { if (view === 'lista') loadLista() }, [view, loadLista])

  const primerDia = new Date(año, mes, 1).getDay()
  const diasMes   = new Date(año, mes+1, 0).getDate()
  const semanas   = Math.ceil((primerDia + diasMes) / 7)
  const celdas    = Array.from({ length: semanas*7 }, (_, i) => {
    const d = i - primerDia + 1
    return (d >= 1 && d <= diasMes) ? d : null
  })

  const evsDia = d => {
    if (!d) return []
    const fecha = `${año}-${String(mes+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
    return eventos.filter(e => String(e.fecha || '').slice(0,10) === fecha)
  }

  const esHoy = d => d && año===hoy.getFullYear() && mes===hoy.getMonth() && d===hoy.getDate()

  async function handleSave(e) {
    e.preventDefault()
    try {
      if (editando) {
        await apiFetch(`/eventos/${editando.id}`, { method:'PUT', body: JSON.stringify(form) })
      } else {
        await apiFetch('/eventos', { method:'POST', body: JSON.stringify(form) })
      }
      setModal(false); setEditando(null); setForm(EMPTY); load(); loadLista()
    } catch(e) { toast.error(e.message) }
  }

  async function eliminar() {
    if (!confirmDelEv) return
    try { await apiFetch(`/eventos/${confirmDelEv}`, { method:'DELETE' }); setConfirmDelEv(null); setSelEv(null); load(); loadLista() }
    catch(e) { toast.error(e.message) }
  }

  function openNew(fecha) {
    setEditando(null)
    setForm({ ...EMPTY, fecha: fecha || hoyStr })
    setModal(true)
  }

  function openEdit(ev) {
    setEditando(ev)
    setForm({
      titulo: ev.titulo || '', tipo: ev.tipo || 'EVENTO',
      fecha: String(ev.fecha || '').slice(0,10), hora: ev.hora || '',
      lugar: ev.lugar || '', descripcion: ev.descripcion || '',
      todoElDia: !!ev.todoElDia, recurrencia: ev.recurrencia || 'NONE',
      recurrenciaFin: ev.recurrenciaFin ? String(ev.recurrenciaFin).slice(0,10) : '',
    })
    setModal(true)
  }

  const f = (k, v) => setForm(p => ({...p, [k]:v}))

  function navMes(dir) {
    if (dir > 0) { if (mes===11) { setMes(0); setAño(a=>a+1) } else setMes(m=>m+1) }
    else         { if (mes===0)  { setMes(11); setAño(a=>a-1) } else setMes(m=>m-1) }
  }

  const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth()+1).padStart(2,'0')}-${String(hoy.getDate()).padStart(2,'0')}`

  function descargarIcs(ev) {
    const d = String(ev.fecha).slice(0,10).replace(/-/g,'')
    const h = (ev.hora || '10:00').replace(':','') + '00'
    const ics = [
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ChurchSystem//ES',
      'BEGIN:VEVENT',
      `DTSTART:${d}T${h}`,
      `SUMMARY:${ev.titulo}`,
      ev.lugar ? `LOCATION:${ev.lugar}` : '',
      ev.descripcion ? `DESCRIPTION:${ev.descripcion}` : '',
      'END:VEVENT','END:VCALENDAR'
    ].filter(Boolean).join('\r\n')
    const blob = new Blob([ics], {type:'text/calendar'})
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${ev.titulo}.ics`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function googleCalUrl(ev) {
    const fecha = String(ev.fecha).slice(0,10)
    const start = new Date(`${fecha}T${(ev.hora || '10:00').slice(0,5)}:00`)
    const end = new Date(start.getTime() + 60 * 60000)
    const fmt = (x) => {
      const p = (n) => String(n).padStart(2,'0')
      return `${x.getFullYear()}${p(x.getMonth()+1)}${p(x.getDate())}T${p(x.getHours())}${p(x.getMinutes())}00`
    }
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: ev.titulo || '',
      dates: `${fmt(start)}/${fmt(end)}`,
      details: ev.descripcion || '',
      location: ev.lugar || '',
    })
    return `https://calendar.google.com/calendar/render?${params.toString()}`
  }

  async function abrirFeed() {
    setShowFeed(true)
    setFeedCopied(false)
    try {
      const r = await apiFetch('/eventos/feed-url')
      setFeedUrl(r?.url || '')
    } catch {
      setFeedUrl('')
    }
  }

  return (
    <div className="layout"><Menu />
      <main className="main">

        {/* Header */}
        <div className="page-header">
          <div>
            <h1 className="page-title"><Icons.Calendar /> {t('title')}</h1>
            <p style={{ fontSize:13, color:'var(--text-muted)', marginTop:3 }}>
              {view === 'lista'
                ? contarEventos('eventsInList', listaEventos.length)
                : contarEventos('eventsThisMonth', eventos.length)}
            </p>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <div style={{ display:'flex', background:'var(--bg)', borderRadius:'var(--r)', border:'1px solid var(--border)', overflowX:'auto' }}>
              {[['mes',t('monthBtn')],['lista',t('listBtn')]].map(([k,ic]) => (
                <button key={k} onClick={() => setView(k)}
                  style={{
                    padding:'7px 14px', border:'none', cursor:'pointer', fontSize:13, fontWeight:600,
                    background: view===k ? 'var(--primary-fill)' : 'transparent',
                    color: view===k ? 'var(--surface-raised)' : 'var(--text-muted)',
                    transition:'all .15s',
                  }}>
                  {ic}
                </button>
              ))}
            </div>
            <button className="btn btn-ghost" data-tip={t('subscribeTip')}
              onClick={abrirFeed}>
              <Icons.Calendar size={15} /> {t('subscribe')}
            </button>
            {canEdit && (
              <button className="btn btn-primary" data-tip={t('newEventBtn')}
                onClick={() => openNew()}>
                {t('newEventBtn')}
              </button>
            )}
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns: view === 'lista' ? '1fr' : 'repeat(auto-fit,minmax(280px,1fr))', gap:16, alignItems:'start' }}>

          {/* Columna izquierda — calendario o lista */}
          <div>
            {view === 'mes' && (
              <>
            {/* Navegación de mes */}
            <div style={{
              display:'flex', alignItems:'center', justifyContent:'space-between',
              marginBottom:16, padding:'10px 0',
            }}>
              <button className="btn btn-ghost btn-sm" onClick={() => navMes(-1)}>{t('prev')}</button>
              <div style={{ textAlign:'center' }}>
                <h2 style={{ margin:0, fontSize:18, fontWeight:800, letterSpacing:'-0.5px' }}>
                  {cap(MESES[mes])} {año}
                </h2>
                <button style={{ fontSize:11, color:'var(--primary)', background:'none', border:'none', cursor:'pointer', padding:0, marginTop:2 }}
                  onClick={() => { setAño(hoy.getFullYear()); setMes(hoy.getMonth()) }}>
                  {t('today')}
                </button>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => navMes(1)}>{t('next')}</button>
            </div>

              </>
            )}
            {loading && <div className="empty"><p>{t('loading')}</p></div>}
            {!loading && error && (
              <div className="alert alert-error" style={{margin:'0 0 12px',alignItems:'center'}}>
                <span style={{flex:1}}>{error}</span>
                <button className="btn btn-ghost btn-sm" onClick={load}>{t('retry')}</button>
              </div>
            )}
            {/* Vista mes */}
            {!loading && !error && view === 'mes' && (
              <div className="card" style={{ padding:0, overflowX:'auto' }}>
                {/* Cabecera días */}
                <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:'1px solid var(--border)' }}>
                  {DIAS.map(d => (
                    <div key={d} style={{
                      padding:'8px 4px', textAlign:'center',
                      fontSize:11, fontWeight:700, color:'var(--text-muted)',
                      background:'var(--bg)',
                    }}>{d}</div>
                  ))}
                </div>
                {/* Celdas */}
                <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
                  {celdas.map((d, i) => {
                    const evs = evsDia(d)
                    const today = esHoy(d)
                    return (
                      <div key={i}
                        onClick={() => {
                          if (!d) return
                          if (canEdit && evs.length === 0) {
                            const fecha = `${año}-${String(mes+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
                            openNew(fecha)
                          } else if (evs.length > 0) {
                            setSelEv(evs[0])
                          }
                        }}
                        style={{
                          minHeight: 80, padding:'6px 4px',
                          borderRight:'1px solid var(--border)',
                          borderBottom:'1px solid var(--border)',
                          background: today ? 'var(--primary-soft)' : d ? 'var(--surface)' : 'var(--bg)',
                          cursor: d ? 'pointer' : 'default',
                          transition:'background .1s',
                          position:'relative',
                        }}
                        onMouseEnter={e2 => { if(d) e2.currentTarget.style.background = today ? 'var(--primary-soft)' : 'var(--bg)' }}
                        onMouseLeave={e2 => { if(d) e2.currentTarget.style.background = today ? 'var(--primary-soft)' : 'var(--surface)' }}>
                        {d && (
                          <>
                            <div style={{
                              width:24, height:24, borderRadius:'50%',
                              background: today ? 'var(--primary)' : 'transparent',
                              color: today ? 'var(--surface)' : 'var(--text)',
                              display:'flex', alignItems:'center', justifyContent:'center',
                              fontSize:12, fontWeight: today ? 800 : 500,
                              marginBottom:3,
                            }}>
                              {d}
                            </div>
                            {evs.slice(0,2).map((ev, j) => (
                              <div key={j}
                                onClick={e2 => { e2.stopPropagation(); setSelEv(ev) }}
                                style={{
                                  fontSize:11, fontWeight:600, padding:'2px 5px', borderRadius:3,
                                  marginBottom:2, whiteSpace:'nowrap', overflowX:'auto', textOverflow:'ellipsis',
                                  background: `color-mix(in srgb, ${TCOLOR[ev.tipo]||'var(--text-muted)'} 20%, transparent)`,
                                  color: TCOLOR[ev.tipo]||'var(--text-muted)',
                                  borderLeft:`2px solid ${TCOLOR[ev.tipo]||'var(--text-muted)'}`,
                                }}>
                                {ev.hora && <span style={{ marginRight:3 }}>{ev.hora.slice(0,5)}</span>}
                                {ev.titulo}
                              </div>
                            ))}
                            {evs.length > 2 && (
                              <div style={{ fontSize:11, color:'var(--text-muted)', paddingLeft:5 }}>{t('moreEvents').replace('{n}', evs.length - 2)}</div>
                            )}
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Vista lista (ex página Eventos) */}
            {view === 'lista' && (
              <div>
                <div style={{display:'flex',gap:8,marginBottom:16,flexWrap:'wrap'}}>
                  {[['proximos',t('upcoming')],['todos',t('all')],['pasados',t('pastEvents')]].map(([k,l])=>(
                    <button key={k} className={`btn btn-sm ${filtro===k?'btn-primary':'btn-ghost'}`} onClick={()=>setFiltro(k)}>{l}</button>
                  ))}
                </div>
                {listaLoading ? (
                  <div className="empty"><div className="spinner-sm" /></div>
                ) : listaEventos.length === 0 ? (
                  <div className="empty">
                    <div className="empty-icon"><Icons.Calendar size={40} /></div>
                    <h3>{filtro==='proximos' ? t('noUpcomingEvents') : t('noEvents')}</h3>
                    <p>{canEdit ? t('createFirstHint') : t('emptyHint')}</p>
                    {canEdit && <button className="btn btn-primary" onClick={() => openNew()}>{t('createFirstBtn')}</button>}
                  </div>
                ) : (
                  <div style={{display:'flex',flexDirection:'column',gap:24}}>
                    {Object.entries(listaEventos.reduce((acc, ev) => {
                      const mes = String(ev.fecha || '').slice(0,7) || '?'
                      ;(acc[mes] = acc[mes] || []).push(ev)
                      return acc
                    }, {})).sort().map(([mes, evs]) => {
                      const [y, m] = mes.split('-')
                      const nombreMes = mes === '?' ? t('noDate') : new Date(Number(y), Number(m)-1, 1).toLocaleDateString(locale, {month:'long', year:'numeric'})
                      return (
                        <div key={mes}>
                          <div style={{fontSize:11,fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:.5,marginBottom:10}}>
                            {nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)}
                          </div>
                          <div style={{display:'flex',flexDirection:'column',gap:8}}>
                            {evs.map(ev => {
                              const restantes = diasRestantes(ev.fecha, t)
                              return (
                                <div key={`${ev.id}-${ev.fecha}`} className="card"
                                  onClick={() => setSelEv(ev)}
                                  style={{padding:'14px 18px',borderLeft:`3px solid ${TCOLOR[ev.tipo]||'var(--c-info)'}`,display:'flex',gap:14,alignItems:'flex-start',cursor:'pointer'}}>
                                  <div style={{
                                    width:44, height:44, borderRadius:'var(--r)', flexShrink:0,
                                    background: `color-mix(in srgb, ${TCOLOR[ev.tipo]||'var(--text-muted)'} 15%, transparent)`,
                                    border:`1px solid color-mix(in srgb, ${TCOLOR[ev.tipo]||'var(--text-muted)'} 30%, transparent)`,
                                    display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                                    color: TCOLOR[ev.tipo]||'var(--text-muted)',
                                  }}>
                                    <div style={{fontSize:13,fontWeight:800}}>{String(ev.fecha).slice(8,10)}</div>
                                    <div style={{fontSize:11}}>{cap(MESES[Number(String(ev.fecha).slice(5,7))-1] || '').slice(0,3)}</div>
                                  </div>
                                  <div style={{flex:1,minWidth:0}}>
                                    <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginBottom:4}}>
                                      <span style={{padding:'2px 8px',borderRadius:3,fontSize:11,fontWeight:600,background:`color-mix(in srgb, ${TCOLOR[ev.tipo]||'var(--text-muted)'} 15%, transparent)`,color:TCOLOR[ev.tipo]||'var(--text-muted)'}}>{ev.tipo}</span>
                                      {ev.recurrencia && ev.recurrencia !== 'NONE' && (
                                        <span style={{padding:'2px 8px',borderRadius:3,fontSize:11,fontWeight:600,background:'var(--c-purple-bg)',color:'var(--c-purple)'}}>
                                          {ev.recurrencia === 'DAILY' ? t('recDaily') : ev.recurrencia === 'WEEKLY' ? t('recWeekly') : ev.recurrencia === 'MONTHLY' ? t('recMonthly') : t('recYearly')}
                                        </span>
                                      )}
                                      <span style={{fontSize:11,fontWeight:600,color:restantes.color}}>{restantes.label}</span>
                                    </div>
                                    <h3 style={{fontSize:15,fontWeight:700,margin:'0 0 4px',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{ev.titulo}</h3>
                                    <div style={{fontSize:12,color:'var(--text-muted)',display:'flex',gap:12,flexWrap:'wrap'}}>
                                      {ev.hora && <span>{ev.todoElDia ? t('allDay') : ev.hora}</span>}
                                      {ev.lugar && <span>{ev.lugar}</span>}
                                    </div>
                                    {ev.descripcion && <p style={{fontSize:12,color:'var(--text-muted)',margin:'6px 0 0',lineHeight:1.5}}>{ev.descripcion}</p>}
                                  </div>
                                  <div style={{display:'flex',gap:6,flexShrink:0,flexDirection:'column',alignItems:'flex-end'}}>
                                    <button className="btn btn-ghost btn-sm" style={{fontSize:11,whiteSpace:'nowrap'}}
                                      onClick={(e2) => { e2.stopPropagation(); setRsvpEvento(ev) }}>
                                      {t('confirmationsBtn')}
                                    </button>
                                    {canEdit && (
                                      <div style={{display:'flex',gap:6}}>
                                        <button className="btn btn-ghost btn-sm" onClick={(e2) => { e2.stopPropagation(); openEdit(ev) }}>{t('edit')}</button>
                                        <button className="btn btn-ghost btn-sm" style={{color:'var(--c-danger)'}} onClick={(e2) => { e2.stopPropagation(); setConfirmDelEv(ev.id) }}>{t('delete')}</button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Columna derecha — próximos eventos */}
          <div style={{ display: view === 'lista' ? 'none' : 'flex', flexDirection:'column', gap:12 }}>
            <div className="card">
              <h3 style={{ fontSize:13, fontWeight:700, marginBottom:14, textTransform:'uppercase', letterSpacing:.4, color:'var(--text-muted)' }}>
                {t('upcomingEvents')}
              </h3>
              {proximos.length === 0
                ? <p style={{ fontSize:13, color:'var(--text-muted)' }}>{t('noUpcomingEvents')}</p>
                : proximos.map(ev => {
                    const fecha = new Date(ev.fecha+'T12:00:00')
                    const dias  = Math.round((fecha - new Date()) / 86400000)
                    return (
                      <div key={ev.id}
                        onClick={() => setSelEv(ev)}
                        style={{
                          display:'flex', gap:10, alignItems:'center',
                          padding:'9px 0', borderBottom:'1px solid var(--border)', cursor:'pointer',
                        }}>
                        <div style={{
                          width:36, height:36, borderRadius:'var(--r)', flexShrink:0,
                          background: `color-mix(in srgb, ${TCOLOR[ev.tipo]||'var(--text-muted)'} 15%, transparent)`,
                          display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                        }}>
                          <div style={{ fontSize:11, fontWeight:800, color:TCOLOR[ev.tipo]||'var(--text-muted)', lineHeight:1 }}>
                            {String(ev.fecha.slice(8)).padStart(2,'0')}
                          </div>
                          <div style={{ fontSize:11, color:'var(--text-muted)', lineHeight:1 }}>
                            {cap(MESES[Number(ev.fecha.slice(5,7))-1] || '').slice(0,3)}
                          </div>
                        </div>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontSize:12, fontWeight:600, whiteSpace:'nowrap', overflowX:'auto', textOverflow:'ellipsis' }}>
                            {ev.titulo}
                          </div>
                          <div style={{ fontSize:11, color:'var(--text-muted)' }}>{ev.hora||''}</div>
                        </div>
                        <span style={{
                          fontSize:11, fontWeight:700, padding:'2px 7px', borderRadius:20, flexShrink:0,
                          background: dias === 0 ? 'var(--c-success-bg)' : dias <= 3 ? 'var(--c-warning-bg)' : 'var(--bg)',
                          color: dias === 0 ? 'var(--c-success)' : dias <= 3 ? 'var(--c-warning)' : 'var(--text-muted)',
                        }}>
                          {dias === 0 ? t('today') : dias === 1 ? t('tomorrow') : `${dias}d`}
                        </span>
                      </div>
                    )
                  })
              }
            </div>

            {/* Leyenda de tipos */}
            <div className="card">
              <h3 style={{ fontSize:11, fontWeight:700, marginBottom:10, textTransform:'uppercase', letterSpacing:.4, color:'var(--text-muted)' }}>
                {t('types')}
              </h3>
              {TIPOS.map(t => (
                <div key={t} style={{ display:'flex', alignItems:'center', gap:8, padding:'4px 0', fontSize:12 }}>
                  <div style={{ width:10, height:10, borderRadius:2, background:TCOLOR[t], flexShrink:0 }}/>
                  {t}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal detalle evento */}
        {selEv && (
          <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setSelEv(null)}>
            <div className="modal" style={{ maxWidth:440 }}>
              <div className="modal-header" style={{ borderLeft:`4px solid ${TCOLOR[selEv.tipo]||'var(--text-muted)'}` }}>
                <div>
                  <span style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:.5, color:TCOLOR[selEv.tipo]||'var(--text-muted)' }}>
                    {selEv.tipo}
                  </span>
                  <h3 className="modal-title" style={{ marginTop:2 }}>{selEv.titulo}</h3>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setSelEv(null)}>×</button>
              </div>
              <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:10 }}>
                <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:13 }}>
                    <Icons.Calendar size={15} color="var(--text-muted)" />
                    <span style={{ fontWeight:600 }}>{String(selEv.fecha).slice(0,10)}</span>
                  </div>
                  {selEv.hora && (
                    <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:13 }}>
                      <Icons.Clock size={15} color="var(--text-muted)" />
                      <span>{selEv.hora}</span>
                    </div>
                  )}
                  {selEv.lugar && (
                    <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:13 }}>
                      <Icons.MapPin size={15} color="var(--text-muted)" />
                      <span>{selEv.lugar}</span>
                    </div>
                  )}
                </div>
                {selEv.descripcion && (
                  <p style={{ fontSize:13, color:'var(--text-2)', lineHeight:1.6, margin:0 }}>
                    {selEv.descripcion}
                  </p>
                )}
              </div>
              <div className="modal-footer" style={{display:'flex',gap:8,justifyContent:'space-between',flexWrap:'wrap'}}>
                {canEdit ? (
                  <button className="btn btn-danger btn-sm" onClick={() => setConfirmDelEv(selEv.id)}>
                    Eliminar
                  </button>
                ) : <span />}
                <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                  <button className="btn btn-ghost btn-sm" onClick={() => { const ev = selEv; setSelEv(null); setRsvpEvento(ev) }}>
                    {t('confirmationsBtn')}
                  </button>
                  <a className="btn btn-ghost btn-sm" href={googleCalUrl(selEv)} target="_blank" rel="noreferrer">
                    <Icons.Calendar size={14} /> Google
                  </a>
                  <button className="btn btn-ghost btn-sm" onClick={() => descargarIcs(selEv)}>
                    <Icons.Download size={14} /> Apple (.ics)
                  </button>
                  <button className="btn btn-ghost" onClick={() => setSelEv(null)}>{t('close')}</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal suscripción a calendarios externos (Apple/Google/Outlook) */}
        {showFeed && (
          <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowFeed(false)}>
            <div className="modal" style={{ maxWidth:520 }}>
              <div className="modal-header">
                <h3 className="modal-title"><Icons.Calendar /> {t('feedTitle')}</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowFeed(false)}>×</button>
              </div>
              <div className="modal-body" style={{display:'flex',flexDirection:'column',gap:14}}>
                <p style={{fontSize:13,color:'var(--text-2)',lineHeight:1.6,margin:0}}>
                  {t('feedDesc')}
                </p>
                <div style={{display:'flex',gap:8}}>
                  <input
                    readOnly
                    value={feedUrl}
                    placeholder={t('feedGenerating')}
                    onFocus={e => e.currentTarget.select()}
                    style={{flex:1,minWidth:0,padding:'10px 12px',borderRadius:10,border:'1px solid var(--border)',background:'var(--bg-2)',color:'var(--text)',fontSize:12,fontFamily:'var(--font)'}}
                  />
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={!feedUrl}
                    onClick={async () => {
                      try { await navigator.clipboard.writeText(feedUrl); setFeedCopied(true) } catch { setFeedCopied(false) }
                    }}
                  >
                    {feedCopied ? t('copied') : t('copyBtn')}
                  </button>
                </div>
                {!feedUrl && (
                  <p style={{fontSize:12,color:'var(--c-warning)',margin:0}}>{t('feedError')}</p>
                )}
                <div style={{fontSize:13,color:'var(--text-2)',lineHeight:1.7}}>
                  <div><strong style={{color:'var(--text)'}}>Apple (Mac/iPhone):</strong> {t('feedApple')}</div>
                  <div><strong style={{color:'var(--text)'}}>Google:</strong> {t('feedGoogle')}</div>
                  <div><strong style={{color:'var(--text)'}}>Outlook:</strong> {t('feedOutlook')}</div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-ghost" onClick={() => setShowFeed(false)}>{t('close')}</button>
              </div>
            </div>
          </div>
        )}

        {/* Modal nuevo evento */}
        {modal && (
          <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setModal(false)}>
            <div className="modal">
              <div className="modal-header">
                <h3 className="modal-title"><Icons.Calendar /> {editando ? t('editEventTitle') : t('newEventTitle')}</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>×</button>
              </div>
              <form onSubmit={handleSave}>
                <div className="modal-body">
                  <div className="form-grid">
                    <div className="form-group full">
                      <label>{t('eventTitleLabel')}</label>
                      <input name="titulo" className="form-input" required
                        value={form.titulo} onChange={e => f('titulo', e.target.value)}
                        placeholder={t('eventTitlePh')}/>
                    </div>
                    <div className="form-group">
                      <label>{t('typeLabel')}</label>
                      <select name="tipo" className="form-input" value={form.tipo} onChange={e => f('tipo', e.target.value)}>
                        {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>{t('dateRequired')}</label>
                      <input name="fecha" className="form-input" type="date" required
                        value={form.fecha} onChange={e => f('fecha', e.target.value)}/>
                    </div>
                    <div className="form-group">
                      <label>{t('timeLabel')}</label>
                      <input name="hora" className="form-input" type="time" disabled={form.todoElDia}
                        value={form.hora} onChange={e => f('hora', e.target.value)}/>
                    </div>
                    <div className="form-group">
                      <label>{t('placeLabel')}</label>
                      <input name="lugar" className="form-input"
                        value={form.lugar} onChange={e => f('lugar', e.target.value)}
                        placeholder={t('placePh')}/>
                    </div>
                    <div className="form-group full">
                      <label>{t('description')}</label>
                      <textarea name="descripcion" className="form-input" rows={3}
                        value={form.descripcion} onChange={e => f('descripcion', e.target.value)}/>
                    </div>
                    <div className="form-group full">
                      <label style={{display:'flex',gap:10,alignItems:'center',cursor:'pointer',fontWeight:400}}>
                        <input type="checkbox" checked={!!form.todoElDia} onChange={e => f('todoElDia', e.target.checked)} style={{width:16,height:16,accentColor:'var(--primary)'}} />
                        {t('allDay')}
                      </label>
                    </div>
                    <div className="form-group">
                      <label>{t('recurrenceLabel')}</label>
                      <select className="form-input" value={form.recurrencia} onChange={e => f('recurrencia', e.target.value)}>
                        <option value="NONE">{t('recNone')}</option>
                        <option value="DAILY">{t('recDaily')}</option>
                        <option value="WEEKLY">{t('recWeekly')}</option>
                        <option value="MONTHLY">{t('recMonthly')}</option>
                        <option value="YEARLY">{t('recYearly')}</option>
                      </select>
                    </div>
                    {form.recurrencia !== 'NONE' && (
                      <div className="form-group">
                        <label>{t('recEnd')}</label>
                        <input className="form-input" type="date" value={form.recurrenciaFin || ''} onChange={e => f('recurrenciaFin', e.target.value)} min={form.fecha} />
                      </div>
                    )}
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>{t('cancel')}</button>
                  <button type="submit" className="btn btn-primary">{editando ? t('saveChanges') : t('saveEvent')}</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
      {rsvpEvento && (
        <RsvpModal
          evento={rsvpEvento}
          onClose={() => setRsvpEvento(null)}
        />
      )}

      <ConfirmModal
        open={!!confirmDelEv} onClose={()=>setConfirmDelEv(null)} onConfirm={eliminar}
        title={t('deleteEventQ')} danger
        message={t('deleteEventMsg')}
        confirmLabel={t('delete')} cancelLabel={t('cancel')}
      />
    </div>
  )
}
