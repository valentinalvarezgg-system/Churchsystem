import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { getUser, apiFetch, getStoredContext, setStoredContext, clearAuthToken, getRefreshToken } from '../services/api.js'
import { syncNativeChrome, hapticTap } from '../lib/native.js'
import BusquedaGlobal from './BusquedaGlobal.jsx'
import BrandLogo from './BrandLogo.jsx'
import { useNotificaciones } from '../hooks/useNotificaciones.js'
import Icons from './Icons.jsx'
import { Check, Moon, Sun } from 'lucide-react'
import { resolveAccessTier } from '../lib/commercialPlans.js'
import { usePlan } from '../hooks/usePlan.js'
import { getEnfoque } from '../lib/enfoque.js'

const BOTTOM_LINKS_BY_ENFOQUE = {
  LIDER: [
    { to: '/', icon: 'Dashboard', key: 'home', exact: true },
    { to: '/asistencia', icon: 'Attendance', key: 'attendance', exact: false },
    { to: '/mensajes', icon: 'Messages', key: 'messages', exact: false },
    { to: '/menu', icon: 'Settings', key: 'menu', exact: false, isMenu: true },
  ],
  PASTOR: [
    { to: '/', icon: 'Dashboard', key: 'home', exact: true },
    { to: '/personas', icon: 'Users', key: 'people', exact: false },
    { to: '/alertas', icon: 'Comunicados', key: 'alerts', exact: false },
    { to: '/reportes', icon: 'Reports', key: 'reports', exact: false },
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

const RAIL_LINKS_BY_ENFOQUE = {
  LIDER: [
    { to: '/', icon: <Icons.Dashboard />, exact: true },
    { to: '/asistencia', icon: <Icons.Attendance />, exact: false },
    { to: '/mensajes', icon: <Icons.Messages />, exact: false },
  ],
  PASTOR: [
    { to: '/', icon: <Icons.Dashboard />, exact: true },
    { to: '/personas', icon: <Icons.Users />, exact: false },
    { to: '/alertas', icon: <Icons.Comunicados />, exact: false, badgeKey: 'alerts' },
    { to: '/reportes', icon: <Icons.Reports />, exact: false },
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

const AREAS_LINKS = [
  { to:'/ministerios', icon:'Building', labelKey:'ministries' },
  { to:'/inventario', icon:'Inventory', labelKey:'inventory' },
  { to:'/oracion', icon:'Prayer', labelKey:'oracion' },
]

const NAV_SECTIONS_BY_TIER = {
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

const I18N = {
  es: {
    smart:'Gestión Pastoral Inteligente', openMenu:'Abrir menú', search:'Buscar', notifications:'Notificaciones',
    activeNotifications:'Notificaciones activas', enableNotifications:'Activar notificaciones',
    lightMode:'Modo claro', darkMode:'Modo oscuro', palette:'Paleta de color', searchPlaceholder:'Buscar...', logout:'Cerrar sesión',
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
    lightMode:'Modo claro', darkMode:'Modo escuro', palette:'Paleta de cores', searchPlaceholder:'Buscar...', logout:'Sair',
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
    lightMode:'Light mode', darkMode:'Dark mode', palette:'Color palette', searchPlaceholder:'Search...', logout:'Sign out',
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

// 6 palettes (Modern Neutral Luxury default). Light/dark stays data-theme;
// palette is data-palette (theme.css remaps tokens) and persists in localStorage.
const PALETTES = [
  { id: 'modern-neutral', name: 'Modern Neutral Luxury', colors: ['#111827', '#374151', '#6B7280', '#D1D5DB', '#E5E7EB', '#F9FAFB'] },
  { id: 'glacier', name: 'Glacier Blue',  colors: ['#0A1F44', '#0D3E7C', '#1579E6', '#5BAFF9', '#B9DEFF', '#EAF6FF'] },
  { id: 'cherry',  name: 'Cherry Cola',   colors: ['#2B010B', '#540012', '#8F001A', '#D4193C', '#FF6B7A', '#FFE7EA'] },
  { id: 'aqua',    name: 'Tropical Aqua', colors: ['#004D4D', '#007E7A', '#00B3A6', '#34DCC7', '#A6F4EA', '#E8FFFB'] },
  { id: 'ruby',    name: 'Ruby Red',      colors: ['#5B0A14', '#8F0417', '#E11D3A', '#FF4757', '#FFA3AE', '#FFE8EB'] },
  { id: 'desert',  name: 'Desert Sand',   colors: ['#3E2A1F', '#6B4426', '#A0673A', '#D9A870', '#F4D9B6', '#FFF6E8'] },
  { id: 'peach',   name: 'Peach Sorbet',  colors: ['#7A2E1E', '#C24D33', '#FF7A59', '#FFA98A', '#FFD6C2', '#FFF4EF'] },
]
const DEFAULT_PALETTE = PALETTES[0].id // Modern Neutral Luxury
const storedPalette = () => {
  const stored = localStorage.getItem('palette')
  return PALETTES.some(p => p.id === stored) ? stored : DEFAULT_PALETTE
}
const paletteStrip = p => `linear-gradient(90deg, ${p.colors.map((c, i) =>
  `${c} ${(i * 100 / p.colors.length).toFixed(2)}% ${((i + 1) * 100 / p.colors.length).toFixed(2)}%`
).join(', ')})`

// Color-wheel trigger modeled on the reference icon: 12 hues in 3 rings,
// lighter toward the center. Decorative only (the button carries the label).
const WHEEL_HUES = [50, 32, 20, 8, 345, 325, 300, 275, 245, 215, 180, 140]
const WHEEL_RADII = [0, 3.8, 7.6, 11.4]
const WHEEL_LIGHT = [86, 72, 58]
function PaletteWheel({ size = 18 }) {
  const pt = (r, deg) => {
    const a = (deg - 90) * Math.PI / 180
    return `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`
  }
  const wedge = (r0, r1, a0, a1) => r0 === 0
    ? `M12 12L${pt(r1, a0)}A${r1} ${r1} 0 0 1 ${pt(r1, a1)}Z`
    : `M${pt(r0, a0)}L${pt(r1, a0)}A${r1} ${r1} 0 0 1 ${pt(r1, a1)}L${pt(r0, a1)}A${r0} ${r0} 0 0 0 ${pt(r0, a0)}Z`
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" style={{ display: 'block', flexShrink: 0 }}>
      {WHEEL_HUES.map((hue, i) => [0, 1, 2].map(ring => (
        <path key={`${ring}-${i}`} fill={`hsl(${hue} 78% ${WHEEL_LIGHT[ring]}%)`}
          d={wedge(WHEEL_RADII[ring], WHEEL_RADII[ring + 1], i * 30, (i + 1) * 30)} />
      )))}
    </svg>
  )
}

export default function Menu() {
  const navigate   = useNavigate()
  const location   = useLocation()
  const user       = getUser()
  const rol        = user?.rol
  const [open, setOpen]           = useState(false)  // sidebar abierta en mobile
  const [busqueda, setBusqueda]   = useState(false)
  const { suscrito, suscribir, permiso, soportado } = useNotificaciones()
  const [alertCount, setAlertCount] = useState(0)
  const [dark, setDark]           = useState(() => localStorage.getItem('theme') === 'dark')
  const [palette, setPalette]     = useState(storedPalette)
  const [palOpen, setPalOpen]     = useState(null) // { id: 'mobile' | 'sidebar', top, left } | null
  const [expandedSections, setExpandedSections] = useState({})
  const [ctx, setCtx] = useState(getStoredContext())
  const lang = (ctx.lang || localStorage.getItem('church_lang') || user?.idioma || 'es').slice(0, 2)
  const tt = key => I18N[lang]?.[key] || I18N.es[key] || key
  const COUNTRY_OPTIONS = [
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

  // Cerrar sidebar y panel de paleta al cambiar de ruta
  useEffect(() => { setOpen(false); setPalOpen(null) }, [location.pathname])

  // Tecla ⌘K
  useEffect(() => {
    const fn = e => { if ((e.metaKey||e.ctrlKey) && e.key==='k') { e.preventDefault(); setBusqueda(true) } }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])

  // Alertas
  useEffect(() => {
    if (!['PASTOR_GENERAL','CONSOLIDACION'].includes(rol)) return
    const load = () => apiFetch('/alertas').then(d => setAlertCount(d?.resumen?.total||0)).catch(()=>{})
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
    document.documentElement.setAttribute('data-palette', palette)
    localStorage.setItem('palette', palette)
  }, [palette])

  // Cerrar el selector de paleta con Escape, click fuera o resize; devolver foco al botón.
  useEffect(() => {
    if (!palOpen) return
    const picker = palOpen.id
    const close = () => setPalOpen(null)
    const onPointerDown = e => {
      if (!e.target.closest('[data-palette-picker], [data-palette-panel]')) close()
    }
    const onKeyDown = e => {
      if (e.key !== 'Escape') return
      close()
      document.querySelector(`[data-palette-trigger="${picker}"]`)?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', close)
    }
  }, [palOpen])

  // Bloquear scroll del body cuando sidebar está abierta
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  async function logout() {
    // Revoca la sesión en el servidor (cookie de refresh): sin esto el
    // boot-refresh resucitaría la sesión al recargar.
    try { await apiFetch('/auth/logout', { method: 'POST', skipAuthRedirect: true, body: JSON.stringify({ refreshToken: getRefreshToken() || undefined }) }) } catch {}
    clearAuthToken()
    localStorage.removeItem('user')
    syncNativeChrome(true) // login siempre oscuro
    navigate('/login')
  }

  function updateCountry(code) {
    const c = COUNTRY_OPTIONS.find(x => x.code === code) || COUNTRY_OPTIONS[0]
    const next = { ...ctx, country: c.code, currency: c.currency, lang: c.lang }
    setCtx(next)
    setStoredContext(next)
  }

  const lnk = (to, icon, label, end=false, badge=0) => (
    <NavLink key={to} to={to} end={end}
      className={({isActive}) => 'nav-item' + (isActive ? ' active' : '')}>
      <span style={{lineHeight:1,flexShrink:0,width:18,display:'flex',alignItems:'center',justifyContent:'center'}}>{icon}</span>
      <span style={{flex:1}}>{label}</span>
      {badge > 0 && <span className="nav-badge">{badge > 99 ? '99+' : badge}</span>}
    </NavLink>
  )

  // Navigation keeps using access tiers even if the commercial catalog grows.
  const planKey = resolveAccessTier(user?.plan || 'STARTER')
  const { modulosLegales } = usePlan()
  const linkHabilitado = (to) => modulosLegales !== false || (to !== '/finanzas' && to !== '/oracion')

  const isMax = planKey === 'MAX' || rol === 'PASTOR_GENERAL' || rol === 'GODMODE'
  const navTier = isMax ? 'MAX' : planKey === 'PRO' ? 'PRO' : 'STARTER'
  const initials = (user?.nombre || user?.email || '?').slice(0,1).toUpperCase()
  const enfoque = getEnfoque(user)
  const navKey = enfoque === 'LIDER' ? 'LIDER' : enfoque === 'PASTOR' ? 'PASTOR' : 'DEFAULT'
  const bottomLinks = BOTTOM_LINKS_BY_ENFOQUE[navKey] || BOTTOM_LINKS_BY_ENFOQUE.DEFAULT
  const railLinks = RAIL_LINKS_BY_ENFOQUE[navKey] || RAIL_LINKS_BY_ENFOQUE.DEFAULT
  const isSectionExpanded = section => expandedSections[section.titleKey]
    ?? section.links.some(link => location.pathname === link.to || location.pathname.startsWith(`${link.to}/`))

  function toggleSection(titleKey, currentlyExpanded) {
    setExpandedSections(current => ({ ...current, [titleKey]: !currentlyExpanded }))
  }

  // Abre el panel como popover fijo (portal a body): así no lo recorta el
  // overflow/blur de la sidebar ni del header mobile.
  function togglePalettePicker(id, btn) {
    if (palOpen?.id === id) { setPalOpen(null); return }
    const rect = btn.getBoundingClientRect()
    const width = 236
    let left = rect.right - width
    const sidebar = btn.closest('.sidebar')?.getBoundingClientRect()
    if (sidebar && sidebar.width >= width + 20) {
      left = Math.min(Math.max(left, sidebar.left + 10), sidebar.right - width - 10)
    }
    left = Math.min(Math.max(left, 8), Math.max(8, window.innerWidth - width - 8))
    setPalOpen({ id, top: rect.bottom + 8, left, maxHeight: window.innerHeight - rect.bottom - 16 })
    hapticTap()
  }

  // Botón de paleta (rueda de color) + panel con las 6 opciones nombradas.
  // Se usa junto al toggle claro/oscuro en header mobile y en la sidebar.
  const palettePicker = (btnClass, id) => (
    <>
      <div className="palette-picker" data-palette-picker>
        <button type="button" className={btnClass} data-palette-trigger={id}
          onClick={e => togglePalettePicker(id, e.currentTarget)}
          aria-label={tt('palette')} aria-expanded={palOpen?.id === id} aria-controls="palette-panel" title={tt('palette')}>
          <PaletteWheel size={20} />
        </button>
      </div>
      {palOpen?.id === id && createPortal(
        <div className="palette-panel" id="palette-panel" data-palette-panel role="group" aria-label={tt('palette')}
          style={{ top: palOpen.top, left: palOpen.left, maxHeight: palOpen.maxHeight }}>
          <span className="palette-panel-title">{tt('palette')}</span>
          {PALETTES.map(p => (
            <button key={p.id} type="button" className="palette-option" aria-pressed={palette === p.id}
              onClick={() => {
                setPalette(p.id)
                setPalOpen(null)
                hapticTap()
                document.querySelector(`[data-palette-trigger="${id}"]`)?.focus()
              }}>
              <span className="palette-strip" style={{ background: paletteStrip(p) }} aria-hidden="true" />
              <span className="palette-name">{p.name}</span>
              <Check size={15} aria-hidden="true" className="palette-check" />
            </button>
          ))}
        </div>,
        document.body
      )}
    </>
  )

  // Nombre de la página actual para el header mobile
  const PAGE_NAMES = {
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
        <button className="mobile-menu-btn" onClick={() => setOpen(true)} aria-label={tt('openMenu')}>
          <Icons.Menu />
        </button>
        <div className="mobile-header-title">
          {currentPage}
          <span>{tt('smart')}</span>
        </div>
        <button className="mobile-menu-btn" onClick={() => setBusqueda(true)} aria-label={tt('search')}>
          <Icons.Search />
        </button>
        {soportado && permiso !== 'denied' && (
          <button className="mobile-menu-btn" aria-label={tt('notifications')}
            onClick={async () => { if(!suscrito){ const ok = await suscribir(); if(ok){ /* ya suscrito, el botón se oculta */ } } }}
            style={{ position:'relative' }}
            title={suscrito ? tt('activeNotifications') : tt('enableNotifications')}>
            <Icons.Comunicados />
          </button>
        )}
        {palettePicker('mobile-menu-btn', 'mobile')}
        <button className="mobile-menu-btn" onClick={() => { setDark(d => !d); hapticTap() }} aria-label={dark ? tt('lightMode') : tt('darkMode')}>
          <span style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</span>
        </button>
      </header>

      <div className={`sidebar-overlay${open ? ' open' : ''}`} onClick={() => setOpen(false)} />

      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="sidebar-logo">
          <a href="/" onClick={e => { e.preventDefault(); navigate('/') }} style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, textDecoration: 'none', color: 'inherit' }} aria-label="Church System">
          <BrandLogo variant={dark ? 'dark' : 'light'} size={32} wordmark={false} />
          <div className="sidebar-logo-text">
            Church{' '}
            <span style={{ display: 'inline', fontFamily: 'var(--font)', fontWeight: 400, color: 'var(--text-2)' }}>System</span>
            <span>{tt('smart')}</span>
          </div>
          </a>
          {palettePicker('sidebar-theme-btn', 'sidebar')}
          <button className="sidebar-theme-btn" onClick={() => { setDark(d => !d); hapticTap() }}
            title={dark ? tt('lightMode') : tt('darkMode')}>
            <span style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</span>
          </button>
        </div>

        <button className="search-trigger" onClick={() => setBusqueda(true)}>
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
                  <button className="nav-section nav-section-toggle" onClick={() => toggleSection(section.titleKey, expanded)} aria-expanded={expanded}>
                    <span>{tt(section.titleKey)}</span>
                    <Icons.ChevronDown />
                  </button>
                  <div className={`nav-submenu${expanded ? ' open' : ''}`}>
                    <div className="nav-submenu-inner">
                      {section.links.filter(link => linkHabilitado(link.to)).map(link => {
                        const Icon = Icons[link.icon]
                        const badge = link.badgeKey === 'alerts' ? alertCount : 0
                        return lnk(link.to, <Icon />, link.label || tt(link.labelKey), false, badge)
                      })}
                    </div>
                  </div>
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
                  onChange={e => updateCountry(e.target.value)}
                  style={{ minHeight:24, padding:'2px 8px 2px 36px' }}>
                {COUNTRY_OPTIONS.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
                </select>
              </div>
              <select className="form-input" value={ctx.lang} onChange={e => { const next = { ...ctx, lang: e.target.value }; setCtx(next); setStoredContext(next) }} style={{ minHeight:24, padding:'2px 8px' }}>
                <option value="es">ES</option>
                <option value="pt">PT</option>
                <option value="en">EN</option>
              </select>
            </div>
          </div>
          <a href="/mi-perfil" onClick={e => { e.preventDefault(); navigate('/mi-perfil') }} className="sidebar-user" style={{ display: 'flex', textDecoration: 'none', color: 'inherit' }}>
            <div className="sidebar-user-avatar">{initials}</div>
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
                background: suscrito ? 'color-mix(in srgb, var(--pop) 16%, transparent)' : 'var(--bg)',
                color: suscrito ? 'var(--pop)' : 'var(--text-muted)',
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
          const IconComponent = Icons[link.icon]
          if (link.isMenu) {
            return (
              <button key="menu" className="bottom-nav-item" onClick={() => setOpen(true)}
                style={{background:'none',border:'none',cursor:'pointer',fontFamily:'inherit'}}>
                <span className="nav-icon"><IconComponent /></span>
                <span>{tt(link.key)}</span>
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
              <span>{tt(link.key)}</span>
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
              className={'landscape-rail-item' + (isActive ? ' active' : '')}>
              {link.icon}
              {badge > 0 && (
                <span className="landscape-rail-badge">{badge > 9 ? '9+' : badge}</span>
              )}
            </NavLink>
          )
        })}
        {/* Botón para abrir sidebar completo */}
        <button onClick={() => setOpen(true)}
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
