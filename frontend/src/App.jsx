import React, { lazy, Suspense, useState, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import BrandLogo from './components/BrandLogo.jsx'
import BannerNotificaciones from './components/BannerNotificaciones.jsx'
import BannerTrial from './components/BannerTrial.jsx'
import { apiFetch, getUser, syncContextFromUser, bootSession } from './services/api.js'
import { hideNativeSplash } from './lib/native.js'
import SetupWizard from './pages/SetupWizard.jsx'
import CheckInAdmin, { CheckInPublico } from './pages/CheckIn.jsx'
import { ToastContainer } from './components/Toast.jsx'
import UpgradeGate from './components/UpgradeGate.jsx'
import BugReporter from './components/BugReporter.jsx'
import { OfflineBadge } from './components/OfflineBadge.jsx'
import { useDevice } from './hooks/useDevice.js'
import { normalizeCommercialPlan } from './lib/commercialPlans.js'
import { ADMIN_ROLES, APP_ROLES, AUDIT_ROLES, MANAGEMENT_ROLES } from './lib/access.js'

// Lazy-loaded pages — cada página se descarga solo cuando el usuario navega a ella
const Login            = lazy(() => import('./pages/Login.jsx'))
const Registro         = lazy(() => import('./pages/Registro.jsx'))
const Terminos         = lazy(() => import('./pages/Terminos.jsx'))
const Privacidad       = lazy(() => import('./pages/Privacidad.jsx'))
const FAQ              = lazy(() => import('./pages/FAQ.jsx'))
const Dashboard        = lazy(() => import('./pages/Dashboard.jsx'))
const Personas         = lazy(() => import('./pages/Personas.jsx'))
const Perfil           = lazy(() => import('./pages/Perfil.jsx'))
const Grupos           = lazy(() => import('./pages/Grupos.jsx'))
const Asistencia       = lazy(() => import('./pages/Asistencia.jsx'))
const Calendario       = lazy(() => import('./pages/Calendario.jsx'))
const Mensajes         = lazy(() => import('./pages/Mensajes.jsx'))
const Alertas          = lazy(() => import('./pages/Alertas.jsx'))
const Reportes         = lazy(() => import('./pages/Reportes.jsx'))
const Comunicados      = lazy(() => import('./pages/Comunicados.jsx'))
const ExcelIA          = lazy(() => import('./pages/ExcelIA.jsx'))
const MiPerfil         = lazy(() => import('./pages/MiPerfil.jsx'))
const AsistenteIA      = lazy(() => import('./pages/AsistenteIA.jsx'))
const Configuracion    = lazy(() => import('./pages/Configuracion.jsx'))
const GestionPermisos  = lazy(() => import('./pages/GestionPermisos.jsx'))
const Users            = lazy(() => import('./pages/Users.jsx'))
const Historial        = lazy(() => import('./pages/Historial.jsx'))
const PromoCodes       = lazy(() => import('./pages/PromoCodes.jsx'))
const GodMode          = lazy(() => import('./pages/GodMode.jsx'))
const GodModeLogin     = lazy(() => import('./pages/GodModeLogin.jsx'))
const Documentos       = lazy(() => import('./pages/Documentos.jsx'))
const PortalMiembro    = lazy(() => import('./pages/PortalMiembro.jsx'))
const Billing           = lazy(() => import('./pages/Billing.jsx'))
const Comprobante       = lazy(() => import('./pages/Comprobante.jsx'))
const Checkout          = lazy(() => import('./pages/Checkout.jsx'))
const RecuperarPassword = lazy(() => import('./pages/RecuperarPassword.jsx'))
const Ministerios       = lazy(() => import('./pages/Ministerios.jsx'))
const MinisterioDetalle = lazy(() => import('./pages/MinisterioDetalle.jsx'))
const ConfiguracionOrganizacion = lazy(() => import('./pages/ConfiguracionOrganizacion.jsx'))
const Inventario       = lazy(() => import('./pages/Inventario.jsx'))
const Finanzas         = lazy(() => import('./pages/Finanzas.jsx'))
const Oracion          = lazy(() => import('./pages/Oracion.jsx'))
const NotFound         = lazy(() => import('./pages/NotFound.jsx'))

function PageSpinner() {
  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center',
      justifyContent:'center', background:'var(--bg)' }}>
      <div className="spinner-sm" />
    </div>
  )
}

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error(error) }
  render() {
    if (this.state.error) return (
      <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, position: 'relative', overflow: 'hidden' }}>
        <div aria-hidden="true" style={{ position: 'absolute', width: 560, height: 560, borderRadius: '50%', filter: 'blur(120px)', opacity: 0.12, background: '#6B5CFF', top: -200, right: -100, pointerEvents: 'none' }} />
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, padding: '48px 36px', maxWidth: 480, width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}><BrandLogo size={56} /></div>

        {/* Theme selector */}
        <div style={{ position: 'fixed', right: 24, top: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette1-light'} title="Verde chiaro">V1</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette1-dark'} title="Verde scuro">V2</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette2-light'} title="Viola chiaro">V3</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette2-dark'} title="Viola scuro">V4</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette3-light'} title="Bosco chiaro">V5</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette3-dark'} title="Bosco scuro">V6</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette4-light'} title="Tramonto chiaro">V7</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette4-dark'} title="Tramonto scuro">V8</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette5-light'} title="Oceano chiaro">V9</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette5-dark'} title="Oceano scuro">V10</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette6-light'} title="Ametista chiaro">V11</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette6-dark'} title="Ametista scuro">V12</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette7-light'} title="Emerald chiaro">V13</button>
          <button class="theme-btn" onClick={() => document.documentElement.dataset.theme = 'palette7-dark'} title="Emerald scuro">V14</button>
        </div>
          <div style={{ fontFamily: 'var(--font-title)', fontSize: 88, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, background: 'linear-gradient(135deg,#8C72FF,#4C66FF)', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: 14 }}>500</div>
          <h2 style={{ fontFamily: 'var(--font-title)', fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 10px' }}>Algo salió mal</h2>
          <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--text-2)', margin: '0 0 28px' }}>Tuvimos un problema inesperado. Si el problema sigue, contactá al administrador de tu iglesia.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => window.location.reload()} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '12px 22px', borderRadius: 12, fontSize: 15, fontWeight: 700, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#6B5CFF,#4845D2)', color: '#fff' }}>Reintentar</button>
            <a href="/app/" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '12px 22px', borderRadius: 12, fontSize: 15, fontWeight: 700, textDecoration: 'none', background: 'rgba(255,255,255,0.06)', color: 'var(--text)', border: '1px solid var(--border)' }}>Ir al inicio</a>
          </div>
        </div>
      </div>
    )
    return this.props.children
  }
}

function useSetupCheck() {
  const [mostrarWizard, setMostrarWizard] = useState(false)
  const [checkeado, setCheckeado]         = useState(false)
  const user = getUser()

  useEffect(() => {
    if (!user || user.rol !== 'PASTOR_GENERAL') { setCheckeado(true); return }
    // Sin atajo por localStorage: el flag church_force_setup puede quedar
    // pegado en '1' (ej. navegar por URL con el wizard abierto) y entonces
    // el wizard reaparecía en cada recarga completa aunque el setup ya
    // estuviera completado en el servidor. La verdad es /config.
    apiFetch('/config')
      .then(cfg => {
        // readTenantConfig hace JSON.parse de los valores: '1' vuelve como número 1.
        const isOne = v => v === '1' || v === true || v === 1
        const completado  = isOne(cfg.setup_completado)
        const tieneNombre = !!cfg.nombre_iglesia
        // Saltar el wizard también lo completa (setup_completado=1): la
        // facturación se revisa después desde Configuración, no se reabre
        // el wizard por billing sin confirmar (eso creaba un loop).
        const showWizard = !completado || !tieneNombre
        setMostrarWizard(showWizard)
        if (!showWizard) localStorage.removeItem('church_force_setup')
        setCheckeado(true)
      })
      .catch(() => setCheckeado(true))
  }, [])

  return { mostrarWizard, setMostrarWizard, checkeado }
}

export default function App() {
  // Mantiene data-device / data-orient en <html> actualizados al rotar o cambiar tamaño.
  // La inicialización sincrónica ya ocurrió al importar el módulo.
  useDevice()

  const { mostrarWizard, setMostrarWizard, checkeado } = useSetupCheck()
  const user = getUser()
  const isLoggedIn = !!user
  const location = useLocation()
  // El wizard no tapa /billing: desde ahí se confirma la facturación que el wizard pide.
  const wizardVisible = mostrarWizard && !location.pathname.includes('/billing')

  useEffect(() => {
    if (user) syncContextFromUser(user)
  }, [user?.id])

  // Arranque de sesión (token en memoria): renovar desde la cookie de
  // refresh antes de renderizar rutas protegidas.
  const [bootReady, setBootReady] = useState(false)
  useEffect(() => { bootSession().finally(() => { setBootReady(true); hideNativeSplash() }) }, [])
  if (!bootReady) return <PageSpinner />

  return (
    <ErrorBoundary>
      {checkeado && wizardVisible && (
        <SetupWizard onCompleto={() => { localStorage.removeItem('church_force_setup'); setMostrarWizard(false) }} />
      )}

      {isLoggedIn && !wizardVisible && (
        <div style={{ marginLeft: 'var(--sidebar-w)', maxWidth: 'calc(100vw - var(--sidebar-w))' }}>
          <BannerNotificaciones />
          <BannerTrial />
        </div>
      )}

      <Suspense fallback={<PageSpinner />}>
        <Routes>
          {/* Rutas públicas */}
          <Route path="/checkin/:cultoId/:token" element={<CheckInPublico />} />
          <Route path="/login"      element={<Login />} />
          <Route path="/app/login"  element={<Login />} />
          <Route path="/registro"   element={<Registro />} />
          <Route path="/recuperar"  element={<RecuperarPassword />} />
          <Route path="/app/registro" element={<Registro />} />
          <Route path="/app/recuperar" element={<RecuperarPassword />} />
          <Route path="/terminos"   element={<Terminos />} />
          <Route path="/app/terminos" element={<Terminos />} />
          <Route path="/privacidad" element={<Privacidad />} />
          <Route path="/app/privacidad" element={<Privacidad />} />
          <Route path="/faq"        element={<FAQ />} />
          <Route path="/app/faq"    element={<FAQ />} />
          <Route path="/vault-login" element={<GodModeLogin />} />

          {/* App — rutas protegidas */}
          <Route path="/"              element={<ProtectedRoute roles={APP_ROLES}   element={<Dashboard />} />} />
          <Route path="/dashboard"   element={<ProtectedRoute roles={APP_ROLES}   element={<Dashboard />} />} />
          <Route path="/premium"       element={<Navigate to="/analytics" replace />} />
          <Route path="/personas"      element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<Personas />} />} />
          <Route path="/personas/:id"  element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<Perfil />} />} />
          <Route path="/grupos"            element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<Grupos />} />} />
          <Route path="/ministerios"       element={<ProtectedRoute roles={APP_ROLES}   element={<Ministerios />} />} />
          <Route path="/ministerios/:id"   element={<ProtectedRoute roles={APP_ROLES}   element={<MinisterioDetalle />} />} />

          <Route path="/asistencia"    element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<UpgradeGate modulo="asistencia"><Asistencia /></UpgradeGate>} />} />
          <Route path="/calendario"    element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<UpgradeGate modulo="calendario"><Calendario /></UpgradeGate>} />} />
          <Route path="/eventos"       element={<Navigate to="/calendario?vista=lista" replace />} />
          <Route path="/app/eventos"   element={<Navigate to="/calendario?vista=lista" replace />} />
          <Route path="/mensajes"      element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<UpgradeGate modulo="mensajes"><Mensajes /></UpgradeGate>} />} />
          <Route path="/alertas"       element={<ProtectedRoute roles={AUDIT_ROLES} element={<UpgradeGate modulo="alertas"><Alertas /></UpgradeGate>} />} />
          <Route path="/reportes"      element={<ProtectedRoute roles={AUDIT_ROLES} element={<UpgradeGate modulo="reportes"><Reportes /></UpgradeGate>} />} />
          <Route path="/discipulado"   element={<ProtectedRoute roles={AUDIT_ROLES} element={<UpgradeGate modulo="consolidacion"><Grupos initialTab="discipulado" /></UpgradeGate>} />} />
          <Route path="/consolidacion" element={<ProtectedRoute roles={AUDIT_ROLES} element={<UpgradeGate modulo="consolidacion"><Grupos initialTab="discipulado" /></UpgradeGate>} />} />
          <Route path="/finanzas"      element={<ProtectedRoute roles={AUDIT_ROLES} element={<Finanzas />} />} />
          <Route path="/oracion"       element={<ProtectedRoute roles={APP_ROLES} element={<Oracion />} />} />
          <Route path="/comunicados"   element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<Comunicados />} />} />
          <Route path="/checkin"       element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<CheckInAdmin />} />} />
          <Route path="/excel-ia"      element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<ExcelIA />} />} />
          <Route path="/mi-perfil"     element={<ProtectedRoute roles={APP_ROLES}   element={<MiPerfil />} />} />
          <Route path="/asistente-ia"  element={<ProtectedRoute roles={AUDIT_ROLES} element={<AsistenteIA />} />} />
          <Route path="/configuracion" element={<ProtectedRoute roles={ADMIN_ROLES} element={<Configuracion />} />} />
          <Route path="/permisos"      element={<ProtectedRoute roles={ADMIN_ROLES} element={<UpgradeGate modulo="permisos"><GestionPermisos /></UpgradeGate>} />} />
          <Route path="/organizacion"  element={<ProtectedRoute roles={['PASTOR_GENERAL','PASTOR_CULTO']} element={<ConfiguracionOrganizacion />} />} />
          <Route path="/users"         element={<ProtectedRoute roles={ADMIN_ROLES} element={<UpgradeGate modulo="users"><Users /></UpgradeGate>} />} />
          <Route path="/promo-codes"   element={<ProtectedRoute roles={['GODMODE']} element={<PromoCodes />} />} />
          <Route path="/vault"         element={<ProtectedRoute roles={['GODMODE']} element={<GodMode />} />} />
          <Route path="/godmode"       element={<ProtectedRoute roles={['GODMODE']} element={<GodMode />} />} />
          <Route path="/historial"     element={<ProtectedRoute roles={AUDIT_ROLES} element={<UpgradeGate modulo="historial"><Historial /></UpgradeGate>} />} />
          <Route path="/documentos"    element={<ProtectedRoute roles={AUDIT_ROLES} element={<Documentos />} />} />
          <Route path="/inventario"    element={<ProtectedRoute roles={APP_ROLES} element={<Inventario />} />} />
          <Route path="/liderazgo"     element={<ProtectedRoute roles={AUDIT_ROLES} element={<Grupos initialTab="liderazgo" />} />} />
          <Route path="/mapa-grupos"   element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<Grupos initialTab="arbol" />} />} />
          {/* Portal del miembro — ruta pública con auth propia */}
          <Route path="/portal"        element={<PortalMiembro />} />
          <Route path="/portal/*"      element={<PortalMiembro />} />
          <Route path="/analytics"    element={<ProtectedRoute roles={APP_ROLES}   element={<Dashboard initialTab="analytics" />} />} />
          <Route path="/billing"      element={<ProtectedRoute roles={ADMIN_ROLES} element={<Billing />} />} />
          <Route path="/comprobante" element={<ProtectedRoute roles={ADMIN_ROLES} element={<Comprobante />} />} />
          <Route path="/checkout"     element={<ProtectedRoute roles={ADMIN_ROLES} element={<Checkout />} />} />
          <Route path="/app/checkout" element={<Navigate to="/checkout" replace />} />
          <Route path="/app/billing"  element={<Navigate to="/billing" replace />} />
          <Route path="/planes"       element={<Navigate to="/billing" replace />} />
          <Route path="/app/planes"   element={<Navigate to="/billing" replace />} />
          <Route path="*"              element={<NotFound />} />
        </Routes>
      </Suspense>

      <ToastContainer />
      <BugReporter />
      <OfflineBadge />
    </ErrorBoundary>
  )
}
