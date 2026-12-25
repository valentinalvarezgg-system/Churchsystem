import { useState, useEffect, useRef } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { getUser, apiFetch, getStoredContext, setStoredContext, clearAuthToken, getRefreshToken } from '../services/api.ts'
import { syncNativeChrome, hapticTap } from '../lib/native.ts'
import BusquedaGlobal from './BusquedaGlobal.jsx'
import BrandLogo from './BrandLogo.jsx'
import { useNotificaciones } from '../hooks/useNotificaciones.js'
import Icons from './Icons.jsx'
import { Moon, Sun } from 'lucide-react'
import { resolveAccessTier } from '../lib/commercialPlans.ts'
import { usePlan } from '../hooks/usePlan.js'

type NavLinkItem = {
  to: string
  icon: string | React.ReactElement
  key?: string
  exact?: boolean
  label?: string
  labelKey?: string
  badgeKey?: string
  isMenu?: boolean
}

type NavSection = {
  titleKey: string
  links: NavLinkItem[]
}

type CountryOption = {
  code: string
  label: string
  currency: string
  lang: string
}

type Palette = {
  id: string
  name: string
  colors: string[]
}

type StoredContext = {
  lang: string
  country: string
  currency: string
  promo: string
}

type LangKey = 'es' | 'pt' | 'en'

type I18nDict = Record<string, string>

const I18N: Record<LangKey, I18nDict> = {
  es: {
    smart:'Gestión Pastoral Inteligente', openMenu:'Abrir menú', search:'Buscar', notifications:'Notificaciones',
    activeNotifications:'Notificaciones activas', enableNotifications:'Activar notificaciones',
    lightMode:'Modo claro', darkMode:'Modo oscuro', palette:'Color de la app', searchPlaceholder:'Buscar...', logout:'Cerrar sesión',
    principal:'Principal', congregation:'Personas y actividades', management:'Comunicación', tools:'Informes y herramientas', admin:'Administración',
    home:'Inicio', dashboard:'Dashboard', communications:'Comunicados', oracion:'Oración', finanzas:'Finanzas',
    people:'Personas', groups:'Grupos', attendance:'Asistencia', checkin:'Check-in QR', calendar:'Calendario',
    discipleship:'Discipulado', consolidation:'Consolidación', messages:'Mensajería', alerts:'Alertas', mapaGrupos:'Árbol genealógico',
    reports:'Reportes', finances:'Finanzas', excel:'Excel + IA', assistant:'Asistente IA', users:'Usuarios',
    promo:'Promo Codes', permissions:'Permisos', history:'Historial', settings:'Configuración',
    prayer:'Oración', events:'Eventos', profile:'Mi perfil', pageProfile:'Perfil', menu:'Menú',
    ministries:'Ministerios', areas:'Áreas', inventory:'Inventario',
  },
  pt: {
    smart:'Gestão Pastoral Inteligente', openMenu:'Abrir menu', search:'Buscar', notifications:'Notificações',
    activeNotifications:'Notificações ativas', enableNotifications:'Ativar notificações',
    lightMode:'Modo claro', darkMode:'Modo escuro', palette:'Cor do app', searchPlaceholder:'Buscar...', logout:'Sair',
    principal:'Principal', congregation:'Pessoas e atividades', management:'Comunicação', tools:'Relatórios e ferramentas', admin:'Administração',
    home:'Início', dashboard:'Dashboard', communications:'Comunicados', oracion:'Oração', finanzas:'Finanças',
    people:'Pessoas', groups:'Grupos', attendance:'Presença', checkin:'Check-in QR', calendar:'Calendário',
    discipleship:'Discipulado', consolidation:'Consolidação', messages:'Mensagens', alerts:'Alertas', mapaGrupos:'Árvore genealógica',
    reports:'Relatórios', finances:'Finanças', excel:'Excel + IA', assistant:'Assistente IA', users:'Usuários',
    promo:'Promo Codes', permissions:'Permissões', history:'Histórico', settings:'Configuração',
    prayer:'Oração', events:'Eventos', profile:'Meu perfil', pageProfile:'Perfil', menu:'Menu',
    ministries:'Ministérios', areas:'Áreas', inventory:'Inventário',
  },
  en: {
    smart:'Smart Pastoral Management', openMenu:'Open menu', search:'Search', notifications:'Notifications',
    activeNotifications:'Notifications active', enableNotifications:'Enable notifications',
    lightMode:'Light mode', darkMode:'Dark mode', palette:'App color', searchPlaceholder:'Search...', logout:'Sign out',
    principal:'Main', congregation:'People and activities', management:'Communication', tools:'Reports and tools', admin:'Administration',
    home:'Home', dashboard:'Dashboard', communications:'Announcements', oracion:'Prayer', finanzas:'Finances',
    people:'People', groups:'Groups', attendance:'Attendance', checkin:'QR Check-in', calendar:'Calendar',
    discipleship:'Discipleship', consolidation:'Follow-up', messages:'Messaging', alerts:'Alerts', mapaGrupos:'Family Tree',
    reports:'Reports', finances:'Finances', excel:'Excel + AI', assistant:'AI Assistant', users:'Users',
    promo:'Promo Codes', permissions:'Permissions', history:'History', settings:'Settings',
    prayer:'Prayer', events:'Events', profile:'My profile', pageProfile:'Profile', menu:'Menu',
    ministries:'Ministries', areas:'Areas', inventory:'Inventory',
  },
}

const BOTTOM_LINKS_BY_ROLE: Record<string, NavLinkItem[]> = {
  LIDER: [
    { to: '/', icon: 'Dashboard', key: 'home', exact: true },
    { to: '/personas', icon: 'Users', key: 'people', exact: false },
    { to: '/grupos', icon: 'Groups', key: 'groups', exact: false },
    { to: '/mensajes', icon: 'Messages', key: 'messages', exact: false },
    { to: '/menu', icon: 'Settings', key: 'menu', exact: false, isMenu: true },
  ],
  DEFAULT: [
    { to: '/', icon: 'Dashboard', key: 'home', exact: true },
    { to: '/personas', icon: 'Users', key: 'people', exact: false },
    { to: '/asistencia', icon: 'Attendance', key: 'attendance', exact: false },
    { to: '/alertas', icon: 'Comunicados', key: 'alerts', exact: false },
    { to: '/menu', icon: 'Settings', key: 'menu', exact: false, isMenu: true },
  ],
}

const RAIL_LINKS_BY_ROLE: Record<string, NavLinkItem[]> = {
  LIDER: [
    { to: '/', icon: <Icons.Dashboard />, exact: true },
    { to: '/personas', icon: <Icons.Users />, exact: false },
    { to: '/grupos', icon: <Icons.Groups />, exact: false },
    { to: '/mensajes', icon: <Icons.Messages />, exact: false },
  ],
  DEFAULT: [
    { to: '/', icon: <Icons.Dashboard />, exact: true },
    { to: '/personas', icon: <Icons.Users />, exact: false },
    { to: '/asistencia', icon: <Icons.Attendance />, exact: false },
    { to: '/alertas', icon: <Icons.Comunicados />, exact: false, badgeKey: 'alerts' },
    { to: '/mensajes', icon: <Icons.Messages />, exact: false },
    { to: '/checkin', icon: <Icons.CheckIn />, exact: false },
  ],
}

const AREAS_LINKS: NavLinkItem[] = [
  { to:'/ministerios', icon:'Building', labelKey:'ministries' },
  { to:'/inventario', icon:'Inventory', labelKey:'inventory' },
  { to:'/oracion', icon:'Prayer', labelKey:'oracion' },
]

const NAV_SECTIONS_BY_TIER: Record<string, NavSection[]> = {
  STARTER: [
    { titleKey:'congregation', links:[
      { to:'/personas', icon:'Users', labelKey:'people' },
      { to:'/grupos', icon:'Groups', labelKey:'groups' },
      { to:'/comunicados', icon:'Comunicados', labelKey:'communications' },
      { to:'/checkin', icon:'CheckIn', labelKey:'checkin' },
    ] },
    { titleKey:'areas', links:AREAS_LINKS },
  ],
  PRO: [
    { titleKey:'congregation', links:[
      { to:'/personas', icon:'Users', labelKey:'people' },
      { to:'/grupos', icon:'Groups', labelKey:'groups' },
      { to:'/asistencia', icon:'Attendance', labelKey:'attendance' },
      { to:'/checkin', icon:'CheckIn', labelKey:'checkin' },
      { to:'/calendario', icon:'Calendar', labelKey:'calendar' },
    ] },
    { titleKey:'areas', links:AREAS_LINKS },
    { titleKey:'management', links:[
      { to:'/mensajes', icon:'Messages', labelKey:'messages' },
      { to:'/alertas', icon:'Comunicados', labelKey:'alerts', badgeKey:'alerts' },
      { to:'/reportes', icon:'Reports', labelKey:'reports' },
      { to:'/finanzas', icon:'Reports', labelKey:'finanzas' },
      { to:'/comunicados', icon:'Comunicados', labelKey:'communications' },
    ] },
    { titleKey:'tools', links:[{ to:'/configuracion', icon:'Settings', labelKey:'settings' }] },
  ],
  MAX: [
    { titleKey:'congregation', links:[
      { to:'/personas', icon:'Users', labelKey:'people' },
      { to:'/grupos', icon:'Groups', labelKey:'groups' },
      { to:'/asistencia', icon:'Attendance', labelKey:'attendance' },
      { to:'/checkin', icon:'CheckIn', labelKey:'checkin' },
      { to:'/calendario', icon:'Calendar', labelKey:'calendar' },
    ] },
    { titleKey:'areas', links:AREAS_LINKS },
    { titleKey:'management', links:[
      { to:'/mensajes', icon:'Messages', labelKey:'messages' },
      { to:'/alertas', icon:'Comunicados', labelKey:'alerts', badgeKey:'alerts' },
      { to:'/reportes', icon:'Reports', labelKey:'reports' },
      { to:'/comunicados', icon:'Comunicados', labelKey:'communications' },
    ] },
    { titleKey:'tools', links:[
      { to:'/excel-ia', icon:'Excel', labelKey:'excel' },
      { to:'/asistente-ia', icon:'AI', labelKey:'assistant' },
    ] },
    { titleKey:'admin', links:[
      { to:'/organizacion', icon:'Shield', label:'Organización' },
      { to:'/users', icon:'Profile', labelKey:'users' },
      { to:'/permisos', icon:'Shield', labelKey:'permissions' },
      { to:'/historial', icon:'History', labelKey:'history' },
      { to:'/finanzas', icon:'Reports', labelKey:'finanzas' },
      { to:'/documentos', icon:'FileText', label:'Documentos' },
      { to:'/configuracion', icon:'Settings', labelKey:'settings' },
    ] },
  ],
}

const PALETTES: Palette[] = [
  { id: 'viola',    name: 'Violeta',              colors: ['#0B0D18', '#161A2E', '#4845D2', '#6B5CFF', '#8C72FF', '#F2F3FA'] },
  { id: 'neutral',  name: 'Modern Neutral Luxury', colors: ['#111827', '#374151', '#6B7280', '#D1D5DB', '#E5E7EB', '#F9FAFB'] },
  { id: 'bosco',    name: 'Palette Verde',         colors: ['#0F1F17', '#1E3A2E', '#3E5A3F', '#6B7F67', '#C7CBB8', '#3D4337'] },
  { id: 'champagne',name: 'Champagne Gold',        colors: ['#2E1A05', '#5C3311', '#A66B2E', '#D1A450', '#F2D7A4', '#FFF5E1'] },
  { id: 'cherry',   name: 'Cherry Cola',          colors: ['#2B010B', '#540012', '#8F001A', '#D4193C', '#FF6B7A', '#FFE7EA'] },
  { id: 'glacier',  name: 'Glacier Blue',         colors: ['#0A1F44', '#0D3E7C', '#1579E6', '#5BAFF9', '#B9DEFF', '#EAF6FF'] },
  { id: 'aqua',     name: 'Tropical Aqua',        colors: ['#004D4D', '#007E7A', '#00B3A6', '#34DCC7', '#A6F4EA', '#E8FFFB'] },
  { id: 'ruby',     name: 'Ruby Red',             colors: ['#5B0A14', '#8F0417', '#E11D3A', '#FF4757', '#FFA3AE', '#FFE8EB'] },
  { id: 'desert',   name: 'Desert Sand',          colors: ['#3E2A1F', '#6B4426', '#A0673A', '#D9A870', '#F4D9B6', '#FFF6E8'] },
  { id: 'peach',    name: 'Peach Sorbet',         colors: ['#7A2E1E', '#C24D33', '#FF7A59', '#FFA98A', '#FFD6C2', '#FFF4EF'] },
]
const paletteBg = (p: Palette) => `conic-gradient(${p.colors.map((c, i) => `${c} ${i * 100 / p.colors.length}% ${(i + 1) * 100 / p.colors.length}%`).join(', ')})`
const paletteBar = (p: Palette) => `linear-gradient(90deg, ${p.colors.join(', ')})`

export default function Menu() {
  const navigate   = useNavigate()
  const location   = useLocation()
  const user       = getUser()
  const rol        = user?.rol
  const [open, setOpen]           = useState(false)
  const prevFocusRef              = useRef<HTMLElement | null>(null)
  const [busqueda, setBusqueda]   = useState(false)
  const { suscrito, suscribir, permiso, soportado } = useNotificaciones()
  const [alertCount, setAlertCount] = useState(0)
  const [dark, setDark]           = useState(() => localStorage.getItem('theme') === 'dark')
  const [palette, setPalette]     = useState(() => localStorage.getItem('palette') || 'viola')
  const [palOpen, setPalOpen]     = useState(false)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({})
  const [ctx, setCtx] = useState<StoredContext>(getStoredContext())
  const lang = (ctx.lang || localStorage.getItem('church_lang') || user?.idioma || 'es').slice(0, 2) as LangKey
  const tt = (key: string) => I18N[lang]?.[key] || I18N.es[key] || key
  const COUNTRY_OPTIONS: CountryOption[] = [
    { code:'AR', label:'Argentina', currency:'ARS', lang:'es' },
    { code:'BR', label:'Brasil', currency:'BRL', lang:'pt' },
    { code:'CL', label:'Chile', currency:'CLP', lang:'es' },
    { code:'CO', label:'Colombia', currency:'COP', lang:'es' },
    { code:'MX', label:'Mexico', currency:'MXN', lang:'es' },
    { code:'PE', label:'Peru', currency:'PEN', lang:'es' },
    { code:'UY', label:'Uruguay', currency:'UYU', lang:'es' },
    { code:'US', label:'United States', currency:'USD', lang:'en' },
  ]
  const selectedCountry = COUNTRY_OPTIONS.find(c => c.code === String(ctx.country || 'AR').toUpperCase()) || COUNTRY_OPTIONS[0]

  // Cerrar sidebar al cambiar de ruta
  useEffect(() => { setOpen(false) }, [location.pathname])

  // Mantener el idioma/país sincronizado si otro componente (p. ej. el wizard) cambia el contexto.
  useEffect(() => {
    const sync = () => setCtx(getStoredContext())
    window.addEventListener('church:data-changed', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('church:data-changed', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  // Tecla ⌘K
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if ((e.metaKey||e.ctrlKey) && e.key==='k') { e.preventDefault(); setBusqueda(true) } }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])

  // Alertas
  useEffect(() => {
    if (!['PASTOR_GENERAL','CONSOLIDACION'].includes(rol || '')) return
    const load = () => apiFetch('/alertas').then(d => setAlertCount((d as any)?.resumen?.total || 0)).catch(()=>{})
    load()
    const t = setInterval(load, 60000)
    return () => clearInterval(t)
  }, [rol])

  // Tema
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    localStorage.setItem('theme', dark ? 'dark' : 'light')
    syncNativeChrome(dark)
  }, [dark])

  // Paleta de color (independiente de claro/oscuro)
  useEffect(() => {
    if (palette === 'bosco') document.documentElement.removeAttribute('data-palette')
    else document.documentElement.setAttribute('data-palette', palette)
    localStorage.setItem('palette', palette)
  }, [palette])

  // Bloquear scroll del body cuando sidebar está abierta
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  // Focus trap + Esc en el dialog de la sidebar
  useEffect(() => {
    if (!open) return
    prevFocusRef.current = document.activeElement as HTMLElement | null
    const sidebar = document.querySelector('.sidebar')
    const focusables = sidebar?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    focusables?.[0]?.focus()

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { setOpen(false); return }
      if (e.key === 'Tab') {
        e.preventDefault()
        const els = Array.from(focusables || [])
        const i = els.indexOf(document.activeElement as HTMLElement)
        if (i === -1) { els[0]?.focus(); return }
        const next = e.shiftKey ? els[i - 1] || els[els.length - 1] : els[i + 1] || els[0]
        next?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prevFocusRef.current?.focus()
    }
  }, [open])

  async function logout() {
    try { await apiFetch('/auth/logout', { method: 'POST', skipAuthRedirect: true, body: JSON.stringify({ refreshToken: getRefreshToken() || undefined }) }) } catch {}
    clearAuthToken()
    localStorage.removeItem('user')
    syncNativeChrome(true) // login siempre oscuro
    navigate('/login')
  }

  function updateCountry(code: string) {
    const c = COUNTRY_OPTIONS.find(x => x.code === code) || COUNTRY_OPTIONS[0]
    const next: StoredContext = { ...ctx, country: c.code, currency: c.currency, lang: c.lang }
    setCtx(next)
    setStoredContext(next)
  }

  const lnk = (to: string, icon: string | React.ReactElement, label: string, end = false, badge = 0) => (
    <NavLink key={to} to={to} end={end}
      className={({isActive}: {isActive: boolean}) => 'nav-item' + (isActive ? ' active' : '')}
      aria-current={end && location.pathname === to ? 'page' : undefined}>
      <span style={{lineHeight:1,flexShrink:0,width:18,display:'flex',alignItems:'center',justifyContent:'center'}}>{icon}</span>
      <span style={{flex:1}}>{label}</span>
      {badge > 0 && <span className="nav-badge">{badge > 99 ? '99+' : badge}</span>}
    </NavLink>
  )

  const planKey = resolveAccessTier(user?.plan || 'STARTER')
  const { modulosLegales } = usePlan()
  const linkHabilitado = (to: string) => modulosLegales !== false || (to !== '/finanzas' && to !== '/oracion')

  const isMax = planKey === 'MAX' || rol === 'PASTOR_GENERAL' || rol === 'GODMODE'
  const navTier = isMax ? 'MAX' : planKey === 'PRO' ? 'PRO' : 'STARTER'
  const initials = (user?.nombre || user?.email || '?').slice(0,1).toUpperCase()
  const isLider = navTier === 'STARTER'
  const bottomLinks = isLider ? BOTTOM_LINKS_BY_ROLE.LIDER : BOTTOM_LINKS_BY_ROLE.DEFAULT
  const railLinks = isLider ? RAIL_LINKS_BY_ROLE.LIDER : RAIL_LINKS_BY_ROLE.DEFAULT
  const isSectionExpanded = (section: NavSection) => expandedSections[section.titleKey]
    || section.links.some(link => location.pathname === link.to || location.pathname.startsWith(`${link.to}/`))

  function toggleSection(titleKey: string, currentlyExpanded: boolean) {
    setExpandedSections(current => ({ ...current, [titleKey]: !currentlyExpanded }))
  }

  const palettePicker = (btnClass: string) => (
    <span style={{ position: 'relative', display: 'flex', flexShrink: 0 }}>
      <button className={btnClass} onClick={() => { setPalOpen(o => !o); hapticTap() }}
        aria-label={tt('palette')} aria-expanded={palOpen} title={tt('palette')}>
        <span className="palette-circle" style={{ background: paletteBg(PALETTES.find(p => p.id === palette) || PALETTES[0]) }} />
      </button>
      {palOpen && (
        <span className="palette-panel" role="group" aria-label={tt('palette')} style={{ position: 'absolute' }}>
          {PALETTES.map(p => (
            <button key={p.id} className="palette-item" aria-pressed={palette === p.id}
              onClick={() => { setPalette(p.id); setPalOpen(false); hapticTap() }}>
              <span className="palette-bar" style={{ background: paletteBar(p) }} />
              <span className="palette-name">{p.name}</span>
            </button>
          ))}
        </span>
      )}
    </span>
  )

  const PAGE_NAMES: Record<string, string> = {
    '/': tt('dashboard'), '/personas': tt('people'), '/grupos': tt('groups'),
    '/asistencia': tt('attendance'), '/checkin': tt('checkin'),
    '/calendario': tt('calendar'), '/discipulado': tt('discipleship'), '/mapa-grupos': tt('mapaGrupos'),
    '/consolidacion': tt('consolidation'), '/mensajes': tt('messages'),
    '/alertas': tt('alerts'),
    '/reportes': tt('reports'), '/excel-ia': tt('excel'),
    '/asistente-ia': tt('assistant'), '/configuracion': tt('settings'),
    '/users': tt('users'), '/permisos': tt('permissions'),
    '/historial': tt('history'),
    '/comunicados': tt('communications'), '/mi-perfil': tt('profile'),
    '/eventos': tt('events'),
    '/inventario': tt('inventory'),
  }
  const currentPage = PAGE_NAMES[location.pathname] ||
    (location.pathname.startsWith('/personas/') ? tt('pageProfile') : 'Church System')

  return (
    <>
      <header className="mobile-header">
        <button className="mobile-menu-btn" onClick={() => setOpen(true)} aria-label={tt('openMenu')} style={{ minWidth: 44, minHeight: 44 }}>
          <Icons.Menu />
        </button>
        <div className="mobile-header-title">
          {currentPage}
          <span>{tt('smart')}</span>
        </div>
        <button className="mobile-menu-btn" onClick={() => setBusqueda(true)} aria-label={tt('search')} style={{ minWidth: 44, minHeight: 44 }}>
          <Icons.Search />
        </button>
        {soportado && permiso !== 'denied' && (
          <button className="mobile-menu-btn" aria-label={tt('notifications')}
            onClick={async () => { if(!suscrito){ const ok = await suscribir(); if(ok){ /* ya suscrito, el botón se oculta */ } } }}
            style={{ position:'relative', minWidth: 44, minHeight: 44 }}
            title={suscrito ? tt('activeNotifications') : tt('enableNotifications')}>
            <Icons.Comunicados />
          </button>
        )}
        {palettePicker('mobile-menu-btn')}
        <button className="mobile-menu-btn" onClick={() => { setDark(d => !d); hapticTap() }} aria-label={dark ? tt('lightMode') : tt('darkMode')} style={{ minWidth: 44, minHeight: 44 }}>
          <span style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</span>
        </button>
      </header>

      <div className={`sidebar-overlay${open ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label={tt('openMenu')} onClick={() => setOpen(false)} />

      <aside className={`sidebar${open ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label="Menú principal">
        <div className="sidebar-logo">
          <a href="/" onClick={e => { e.preventDefault(); navigate('/') }} style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, textDecoration: 'none', color: 'inherit' }} aria-label="Church System">
          <BrandLogo variant={dark ? 'dark' : 'light'} size={40} wordmark={false} textColor="inherit" subtitleColor="inherit" />
          <div className="sidebar-logo-text">
            Church{' '}
            <span style={{ display: 'inline', fontFamily: 'var(--font)', fontWeight: 400, color: 'var(--text-2)' }}>System</span>
            <span>{tt('smart')}</span>
          </div>
          </a>
          {palettePicker('sidebar-theme-btn')}
          <button className="sidebar-theme-btn" onClick={() => { setDark(d => !d); hapticTap() }}
            title={dark ? tt('lightMode') : tt('darkMode')}>
            <span style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</span>
          </button>
        </div>

        <button className="search-trigger" aria-label={tt('search')} onClick={() => setBusqueda(true)}>
          <span style={{display:'flex',alignItems:'center',justifyContent:'center'}}><Icons.Search /></span>
          <span style={{flex:1}}>{tt('searchPlaceholder')}</span>
          <span className="search-kbd">⌘K</span>
        </button>

        <nav className="sidebar-nav">
          <div className="nav-section">{tt('principal')}</div>
          {lnk('/', <Icons.Dashboard />, tt('dashboard'), true)}
          {NAV_SECTIONS_BY_TIER[navTier].map(section => (
            <div key={section.titleKey}>
              {(() => {
                const expanded = isSectionExpanded(section)
                return <>
                  <button className="nav-section nav-section-toggle" type="button" onClick={() => toggleSection(section.titleKey, expanded)} aria-expanded={expanded}>
                    <span>{tt(section.titleKey)}</span>
                    <Icons.ChevronDown style={{ transform: expanded ? 'none' : 'rotate(-90deg)' }} aria-hidden="true" />
                  </button>
                  {expanded && section.links.filter(link => linkHabilitado(link.to)).map(link => {
                    const Icon = Icons[link.icon as keyof typeof Icons]
                    const badge = link.badgeKey === 'alerts' ? alertCount : 0
                    return lnk(link.to, <Icon />, link.label || tt(link.labelKey || ''), false, badge)
                  })}
                </>
              })()}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display:'grid', gap:6, marginBottom:8 }}>
            <label style={{ fontSize:11, color:'var(--text-muted)' }}>Región</label>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 72px', gap:6, alignItems:'center' }}>
              <div style={{ position:'relative' }}>
                <div style={{
                  position:'absolute', left:8, top:'50%', transform:'translateY(-50%)',
                  width:22, height:16, overflow:'hidden', borderRadius:2,
                  border:'1px solid var(--border)', pointerEvents:'none', background:'var(--surface)',
                }}>
                  <img
                    src={`https://flagcdn.com/w80/${String(ctx.country || 'ar').toLowerCase()}.png`}
                    alt={ctx.country}
                    style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }}
                  />
                </div>
                <select
                  className="form-input"
                  title={selectedCountry.label}
                  value={ctx.country}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => updateCountry(e.target.value)}
                  style={{ minHeight:24, padding:'2px 8px 2px 36px' }}>
                {COUNTRY_OPTIONS.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
                </select>
              </div>
              <select className="form-input" value={ctx.lang} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { const next = { ...ctx, lang: e.target.value }; setCtx(next); setStoredContext(next) }} style={{ minHeight:24, padding:'2px 8px' }}>
                <option value="es">ES</option>
                <option value="pt">PT</option>
                <option value="en">EN</option>
              </select>
            </div>
          </div>
          <a href="/mi-perfil" onClick={e => { e.preventDefault(); navigate('/mi-perfil') }} className="sidebar-user" style={{ display: 'flex', textDecoration: 'none', color: 'inherit' }}>
            <div className="sidebar-user-avatar">
              {user?.fotoUrl
                ? <img src={user.fotoUrl} alt="" width={32} height={32} />
                : initials}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.nombre || user?.email}</div>
              <div className="sidebar-user-rol">{rol?.replace(/_/g,' ')}</div>
            </div>
          </a>
          {soportado && permiso !== 'denied' && (
            <button onClick={async () => { if(!suscrito){ const ok = await suscribir(); if(ok){ /* ya suscrito, el botón se oculta */ } } }}
              style={{
                display:'flex', alignItems:'center', gap:8, padding:'8px 10px',
                borderRadius:'var(--r)', border:'1px solid var(--border)',
                background: suscrito ? 'var(--c-success-bg)' : 'var(--bg)',
                color: suscrito ? 'var(--c-success)' : 'var(--text-muted)',
                fontSize:12, cursor:'pointer', width:'100%', marginBottom:6,
              }}>
              <Icons.Comunicados />
              <span>{suscrito ? tt('activeNotifications') : tt('enableNotifications')}</span>
            </button>
          )}
          <button className="btn-logout" onClick={logout}>{tt('logout')}</button>
        </div>
      </aside>

      <nav className="bottom-nav">
        {bottomLinks.map(link => {
          const IconComponent = Icons[link.icon as keyof typeof Icons]
          if (link.isMenu) {
            return (
              <button key="menu" className="bottom-nav-item" onClick={() => setOpen(true)}
                style={{background:'none',border:'none',cursor:'pointer',fontFamily:'inherit'}}>
                <span className="nav-icon"><IconComponent /></span>
                <span>{tt(link.key || '')}</span>
              </button>
            )
          }
          const isActive = link.exact
            ? location.pathname === link.to
            : location.pathname.startsWith(link.to)
          return (
            <NavLink key={link.to} to={link.to}
              className={`bottom-nav-item${isActive ? ' active' : ''}`}>
              <span className="nav-icon"><IconComponent /></span>
              {link.to === '/alertas' && alertCount > 0 && (
                <span className="bottom-nav-badge">{alertCount > 9 ? '9+' : alertCount}</span>
              )}
              <span>{tt(link.key || '')}</span>
            </NavLink>
          )
        })}
      </nav>


      <nav className="landscape-rail">
        {railLinks.map(link => {
          const isActive = link.exact
            ? location.pathname === link.to
            : location.pathname.startsWith(link.to)
          const badge = link.badgeKey === 'alerts' ? alertCount : 0
          return (
            <NavLink key={link.to} to={link.to}
              className={'landscape-rail-item' + (isActive ? ' active' : '')}
              aria-current={isActive ? 'page' : undefined}>
              {link.icon}
              {badge > 0 && (
                <span className="landscape-rail-badge">{badge > 9 ? '9+' : badge}</span>
              )}
            </NavLink>
          )
        })}
        {/* Botón para abrir sidebar completo */}
        <button onClick={() => setOpen(true)} aria-label="Apri menù"
          style={{
            display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
            width:44, height:40, borderRadius:8, marginTop:4,
            background:'var(--surface)',
            border:'1px solid var(--border)',
            color:'var(--text-muted)', fontSize:16, cursor:'pointer',
          }}>
          <Icons.Menu />
        </button>
      </nav>

      {busqueda && <BusquedaGlobal onClose={() => setBusqueda(false)} />}
    </>
  )
}
