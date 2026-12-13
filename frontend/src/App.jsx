import React, { lazy, Suspense, useState, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import BannerNotificaciones from './components/BannerNotificaciones.jsx'
import BannerTrial from './components/BannerTrial.jsx'
import { apiFetch, getUser, syncContextFromUser } from './services/api.js'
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
const DashboardPremium = lazy(() => import('./pages/DashboardPremium.jsx'))
const Personas         = lazy(() => import('./pages/Personas.jsx'))
const Perfil           = lazy(() => import('./pages/Perfil.jsx'))
const Grupos           = lazy(() => import('./pages/Grupos.jsx'))
const Asistencia       = lazy(() => import('./pages/Asistencia.jsx'))
const Calendario       = lazy(() => import('./pages/Calendario.jsx'))
const Mensajes         = lazy(() => import('./pages/Mensajes.jsx'))
const Alertas          = lazy(() => import('./pages/Alertas.jsx'))
const Reportes         = lazy(() => import('./pages/Reportes.jsx'))
const Consolidacion    = lazy(() => import('./pages/Discipulado.jsx'))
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
const Analytics        = lazy(() => import('./pages/Analytics.jsx'))
const Documentos       = lazy(() => import('./pages/Documentos.jsx'))
const Liderazgo        = lazy(() => import('./pages/Liderazgo.jsx'))
const MapaGrupos       = lazy(() => import('./pages/MapaGrupos.jsx'))
const PortalMiembro    = lazy(() => import('./pages/PortalMiembro.jsx'))
const Billing           = lazy(() => import('./pages/Billing.jsx'))
const Checkout          = lazy(() => import('./pages/Checkout.jsx'))
const RecuperarPassword = lazy(() => import('./pages/RecuperarPassword.jsx'))
const Ministerios       = lazy(() => import('./pages/Ministerios.jsx'))
const MinisterioDetalle = lazy(() => import('./pages/MinisterioDetalle.jsx'))
const ConfiguracionOrganizacion = lazy(() => import('./pages/ConfiguracionOrganizacion.jsx'))
const Inventario       = lazy(() => import('./pages/Inventario.jsx'))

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
  render() {
    if (this.state.error) return (
      <div style={{ minHeight: '100vh', background: '#0A0F1E', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
        <div style={{ background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 8, padding: 32, maxWidth: 600, width: '100%' }}>
          <h2 style={{ color: '#FCA5A5', fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Advertencia Error en la aplicación</h2>
          <pre style={{ color: '#FCA5A5', fontSize: 12, background: 'rgba(0,0,0,0.3)', padding: 14, borderRadius: 4, overflow: 'auto', whiteSpace: 'pre-wrap' }}>{this.state.error?.message}{'\n\n'}{this.state.error?.stack?.split('\n').slice(0, 5).join('\n')}</pre>
          <button onClick={() => { this.setState({ error: null }); window.location.href = '/' }} style={{ marginTop: 16, padding: '10px 20px', background: '#2563EB', border: 'none', borderRadius: 4, color: 'white', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Recargar</button>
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
        const billingOk = isOne(cfg.onboarding_billing_confirmed)
        const onboardingPlan = normalizeCommercialPlan(cfg.onboarding_plan || user?.plan || 'FREE') || 'FREE'
        const requiresBillingConfirmation = onboardingPlan !== 'FREE'
        const tieneNombre = !!cfg.nombre_iglesia
        const hasOnboardingState = typeof cfg.onboarding_billing_confirmed !== 'undefined'
          || typeof cfg.onboarding_plan !== 'undefined'
        const showWizard = !completado || !tieneNombre || (hasOnboardingState && requiresBillingConfirmation && !billingOk)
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
          <Route path="/godmode/login" element={<GodModeLogin />} />
          <Route path="/app/godmode/login" element={<GodModeLogin />} />

          {/* App — rutas protegidas */}
          <Route path="/"              element={<ProtectedRoute roles={APP_ROLES}   element={<Dashboard />} />} />
          <Route path="/premium"       element={<ProtectedRoute roles={ADMIN_ROLES} element={<DashboardPremium />} />} />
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
          <Route path="/discipulado"   element={<ProtectedRoute roles={AUDIT_ROLES} element={<UpgradeGate modulo="consolidacion"><Consolidacion title="Discipulado" /></UpgradeGate>} />} />
          <Route path="/consolidacion" element={<ProtectedRoute roles={AUDIT_ROLES} element={<UpgradeGate modulo="consolidacion"><Consolidacion title="Consolidación" /></UpgradeGate>} />} />
          <Route path="/finanzas"      element={<Navigate to="/" replace />} />
          <Route path="/oracion"       element={<Navigate to="/" replace />} />
          <Route path="/comunicados"   element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<Comunicados />} />} />
          <Route path="/checkin"       element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<CheckInAdmin />} />} />
          <Route path="/excel-ia"      element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<ExcelIA />} />} />
          <Route path="/mi-perfil"     element={<ProtectedRoute roles={APP_ROLES}   element={<MiPerfil />} />} />
          <Route path="/asistente-ia"  element={<ProtectedRoute roles={AUDIT_ROLES} element={<AsistenteIA />} />} />
          <Route path="/configuracion" element={<ProtectedRoute roles={ADMIN_ROLES} element={<Configuracion />} />} />
          <Route path="/permisos"      element={<ProtectedRoute roles={ADMIN_ROLES} element={<GestionPermisos />} />} />
          <Route path="/organizacion"  element={<ProtectedRoute roles={['PASTOR_GENERAL','PASTOR_CULTO']} element={<ConfiguracionOrganizacion />} />} />
          <Route path="/users"         element={<ProtectedRoute roles={ADMIN_ROLES} element={<Users />} />} />
          <Route path="/promo-codes"   element={<ProtectedRoute roles={['GODMODE']} element={<PromoCodes />} />} />
          <Route path="/vault"         element={<ProtectedRoute roles={['GODMODE']} element={<GodMode />} />} />
          <Route path="/godmode"       element={<ProtectedRoute roles={['GODMODE']} element={<GodMode />} />} />
          <Route path="/historial"     element={<ProtectedRoute roles={AUDIT_ROLES} element={<UpgradeGate modulo="historial"><Historial /></UpgradeGate>} />} />
          <Route path="/documentos"    element={<ProtectedRoute roles={AUDIT_ROLES} element={<Documentos />} />} />
          <Route path="/inventario"    element={<ProtectedRoute roles={APP_ROLES} element={<Inventario />} />} />
          <Route path="/liderazgo"     element={<ProtectedRoute roles={AUDIT_ROLES} element={<Liderazgo />} />} />
          <Route path="/mapa-grupos"   element={<ProtectedRoute roles={MANAGEMENT_ROLES}   element={<MapaGrupos />} />} />
          {/* Portal del miembro — ruta pública con auth propia */}
          <Route path="/portal"        element={<PortalMiembro />} />
          <Route path="/portal/*"      element={<PortalMiembro />} />
          <Route path="/analytics"    element={<ProtectedRoute roles={APP_ROLES}   element={<Analytics />} />} />
          <Route path="/billing"      element={<ProtectedRoute roles={ADMIN_ROLES} element={<Billing />} />} />
          <Route path="/checkout"     element={<ProtectedRoute roles={ADMIN_ROLES} element={<Checkout />} />} />
          <Route path="/app/checkout" element={<Navigate to="/checkout" replace />} />
          <Route path="/app/billing"  element={<Navigate to="/billing" replace />} />
          <Route path="/planes"       element={<Navigate to="/billing" replace />} />
          <Route path="/app/planes"   element={<Navigate to="/billing" replace />} />
          <Route path="*"              element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <ToastContainer />
      <BugReporter />
      <OfflineBadge />
    </ErrorBoundary>
  )
}
