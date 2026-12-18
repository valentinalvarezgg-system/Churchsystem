import { useState, useEffect } from 'react'
import Icons from '../components/Icons.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { useNavigate } from 'react-router-dom'
import { apiFetch, getUser } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import { EMAILS } from '../utils/legal.js'
import { COMMERCIAL_PLAN_ORDER, getCommercialPlanUi, normalizeCommercialPlan } from '../lib/commercialPlans.js'
import { EditorMateriales, MATERIALES_DEFAULT, materialesDesdeConfig } from './Discipulado.jsx'
import { ENFOQUES, ENFOQUE_LABELS, getEnfoque, setEnfoque } from '../lib/enfoque.js'

const PASOS = [
  { id: 'iglesia',      icon: '1', titulo: 'Tu iglesia',          sub: 'Nombre, dirección y pastor' },
  { id: 'enfoque',      icon: '2', titulo: 'Tu rol',              sub: 'Para mostrarte lo que más usás' },
  { id: 'facturacion',  icon: '3', titulo: 'Facturación',         sub: 'Plan, trial y próximo paso comercial' },
  { id: 'apariencia',   icon: '4', titulo: 'Apariencia',          sub: 'Color y logo (opcional)' },
  { id: 'integraciones',icon: '5', titulo: 'Integraciones',       sub: 'WhatsApp y email' },
  { id: 'discipulado',  icon: '6', titulo: 'Requisitos de discipulado', sub: 'Materiales del camino de formación' },
  { id: 'listo',        icon: '7', titulo: 'Todo listo',          sub: 'Empezá a usar Church System' },
]

const COLORES = [
  { val:'#2563EB', label:'Azul' },
  { val:'#7C3AED', label:'Violeta' },
  { val:'#059669', label:'Verde' },
  { val:'#DC2626', label:'Rojo' },
  { val:'#D97706', label:'Ámbar' },
  { val:'#0891B2', label:'Celeste' },
  { val:'#DB2777', label:'Rosa' },
  { val:'#374151', label:'Gris' },
]

export default function SetupWizard({ onCompleto }) {
  const navigate  = useNavigate()
  const user      = getUser()
  const [paso, setPaso]     = useState(0)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [materiales, setMateriales] = useState(MATERIALES_DEFAULT)
  const [billing, setBilling] = useState(null)
  const [plans, setPlans] = useState([])
  const [enfoque, setEnfoqueState] = useState(() => getEnfoque(user))
  const [config, setConfig] = useState({
    nombre_iglesia:  '',
    pastor_nombre:   user?.nombre || '',
    direccion:       '',
    telefono_iglesia:'',
    email_iglesia:   '',
    sitio_web:       '',
    color_primario:  getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#3E5A3F',
    logo_url:        '',
    onboarding_plan: user?.plan || 'FREE',
    onboarding_billing_confirmed: '0',
  })

  // Aplicar color en tiempo real (y restaurarlo al salir: si no, el azul
  // del wizard se filtra al resto de la app vía la propiedad inline)
  useEffect(() => {
    document.documentElement.style.setProperty('--primary', config.color_primario)
    return () => document.documentElement.style.removeProperty('--primary')
  }, [config.color_primario])

  useEffect(() => {
    let alive = true
    async function cargarSetup() {
      setLoading(true)
      try {
        const [cfg, billingData, planList] = await Promise.all([
          apiFetch('/config'),
          apiFetch('/subscriptions/billing-estado'),
          apiFetch(`/plan/lista?country=${user?.pais || 'AR'}&lang=${user?.idioma || 'es'}`, { skipAuthRedirect: true }),
        ])
        if (!alive) return
        setBilling(billingData)
        setPlans(Array.isArray(planList) ? planList : [])
        setConfig(prev => ({
          ...prev,
          ...Object.fromEntries(
            Object.entries(cfg || {}).filter(([, value]) => value !== null && value !== undefined && value !== '')
          ),
          onboarding_plan: cfg?.onboarding_plan || prev.onboarding_plan,
          onboarding_billing_confirmed: cfg?.onboarding_billing_confirmed || prev.onboarding_billing_confirmed,
        }))
        const matsCfg = materialesDesdeConfig(cfg?.materiales_discipulado)
        if (matsCfg) setMateriales(matsCfg)
      } catch (err) {
        if (alive) toast.error(err.message || 'No se pudo cargar la configuración inicial.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    cargarSetup()
    return () => { alive = false }
  }, [])

  const f = (k, v) => setConfig(p => ({ ...p, [k]: v }))
  const selectedOnboardingPlan = normalizeCommercialPlan(config.onboarding_plan || user?.plan || 'FREE') || 'FREE'
  const requiresBillingConfirmation = selectedOnboardingPlan !== 'FREE'
  const shouldRouteToBilling = selectedOnboardingPlan !== 'FREE' && !billing?.suscActiva
  const onboardingPlans = COMMERCIAL_PLAN_ORDER
    .map(key => {
      const plan = plans.find(item => String(item.id || '').toUpperCase() === key)
      if (!plan) return null
      const ui = getCommercialPlanUi(key, user?.idioma || 'es')
      return {
        ...plan,
        label: plan.label || ui.name,
        description: plan.description || ui.description,
        badge: ui.badge || '',
        group: ui.group,
      }
    })
    .filter(Boolean)

  function validarPasoActual() {
    if (paso === 0 && !String(config.nombre_iglesia || '').trim()) {
      toast.error('Completá el nombre de la iglesia para continuar.')
      return false
    }
    if (paso === 1 && requiresBillingConfirmation && String(config.onboarding_billing_confirmed || '0') !== '1') {
      toast.error('Confirmá el plan y el próximo paso de facturación para continuar.')
      return false
    }
    if (paso === 4 && !materiales.some(m => m.label.trim())) {
      toast.error('Dejá al menos un requisito de discipulado con nombre.')
      return false
    }
    return true
  }

  async function guardarPaso() {
    if (!validarPasoActual()) return false
    setSaving(true)
    try {
      await apiFetch('/config', { method: 'PUT', body: JSON.stringify({
        ...config,
        materiales_discipulado: JSON.stringify(materiales.filter(m => m.label.trim()).map(m => ({ id: m.id, label: m.label.trim() }))),
      }) })
      return true
    } catch (err) {
      toast.error(err.message || 'No se pudo guardar este paso. Probá nuevamente.')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function siguiente() {
    const ok = await guardarPaso()
    if (ok && paso < PASOS.length - 1) setPaso(p => p + 1)
  }

  // Saltar también completa: persiste setup_completado para que el wizard
  // no reaparezca al navegar (el gate de App.jsx manda sobre este flag).
  async function persistirCompletado() {
    try {
      await apiFetch('/config', {
        method: 'PUT',
        body: JSON.stringify({ ...config, enfoque_app: enfoque, setup_completado: '1', materiales_discipulado: JSON.stringify(materiales.filter(m => m.label.trim()).map(m => ({ id: m.id, label: m.label.trim() }))) }),
      })
    } catch { /* al saltar no bloqueamos la salida */ }
  }

  async function saltar() {
    await persistirCompletado()
    setPaso(p => p + 1)
  }

  async function completar() {
    if (!validarPasoActual()) return
    setSaving(true)
    try {
      await apiFetch('/config', {
        method: 'PUT',
        body: JSON.stringify({ ...config, enfoque_app: enfoque, setup_completado: '1', materiales_discipulado: JSON.stringify(materiales.filter(m => m.label.trim()).map(m => ({ id: m.id, label: m.label.trim() }))) })
      })
      setEnfoque(enfoque)
      toast.success('Configuración inicial guardada.')
      onCompleto?.()
      navigate(shouldRouteToBilling ? '/billing?onboarding=1' : '/')
    } catch (err) {
      toast.error(err.message || 'No se pudo completar la configuración inicial.')
    } finally {
      setSaving(false)
    }
  }

  const pasoActual = PASOS[paso]

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9000,
      background: 'linear-gradient(135deg, #0C1A13 0%, #122B1C 50%, #0C1A13 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, fontFamily: '-apple-system, sans-serif',
    }}>
      <div style={{ width: '100%', maxWidth: 560 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ display:'flex', justifyContent:'center', marginBottom: 10 }}>
            <BrandLogo variant="dark" size={64} wordmark={false} />
          </div>
          <h1 style={{ color: 'white', fontSize: 22, fontWeight: 800, margin: 0, letterSpacing: '-0.5px' }}>Church System</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, margin: '4px 0 0' }}>
            Configuración inicial
          </p>
        </div>

        {/* Barra de progreso */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 28 }}>
          {PASOS.map((p, i) => (
            <div key={i} style={{ flex: 1 }}>
              <div style={{
                height: 3, borderRadius: 2,
                background: i <= paso
                  ? config.color_primario
                  : 'rgba(255,255,255,0.1)',
                transition: 'background 0.3s',
              }} />
              <div style={{
                fontSize: 11, marginTop: 5, textAlign: 'center',
                color: i === paso ? 'white' : 'rgba(255,255,255,0.3)',
                fontWeight: i === paso ? 700 : 400,
                transition: 'all 0.3s',
              }}>
                {p.icon}
              </div>
            </div>
          ))}
        </div>

        {/* Card del paso */}
        <div style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 20, overflow: 'hidden',
          backdropFilter: 'blur(20px)',
        }}>
          {/* Header del paso */}
          <div style={{
            padding: '20px 28px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
          }}>
            <h2 style={{ color: 'white', fontSize: 18, fontWeight: 800, margin: '0 0 3px' }}>
              {pasoActual.icon} {pasoActual.titulo}
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, margin: 0 }}>
              {pasoActual.sub}
            </p>
          </div>

          {/* Contenido del paso */}
          <div style={{ padding: '24px 28px' }}>
            {loading && (
              <div style={{
                padding: '14px 16px',
                borderRadius: 12,
                marginBottom: 18,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: 'rgba(255,255,255,0.65)',
                fontSize: 13,
              }}>
                Cargando configuración actual...
              </div>
            )}

            {/* ── PASO 1: Iglesia ─────────────────────────────── */}
            {paso === 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field label="Nombre de la iglesia *" required>
                  <input name="nombre_iglesia" style={inputStyle} autoFocus
                    placeholder="Ej: Iglesia Evangelica Vida Nueva"
                    value={config.nombre_iglesia}
                    onChange={e => f('nombre_iglesia', e.target.value)} />
                </Field>
                <Field label="Nombre del pastor">
                  <input name="pastor_nombre" style={inputStyle}
                    placeholder="Ej: Pastor Juan González"
                    value={config.pastor_nombre}
                    onChange={e => f('pastor_nombre', e.target.value)} />
                </Field>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}>
                  <Field label="Teléfono">
                    <input name="telefono_iglesia" style={inputStyle} type="tel"
                      placeholder="11 1234-5678"
                      value={config.telefono_iglesia}
                      onChange={e => f('telefono_iglesia', e.target.value)} />
                  </Field>
                  <Field label="Email de la iglesia">
                    <input name="email_iglesia" style={inputStyle} type="email"
                      placeholder="contacto@iglesia.com"
                      value={config.email_iglesia}
                      onChange={e => f('email_iglesia', e.target.value)} />
                  </Field>
                </div>
                <Field label="Dirección">
                  <input name="direccion" style={inputStyle}
                    placeholder="Calle y número, ciudad"
                    value={config.direccion}
                    onChange={e => f('direccion', e.target.value)} />
                </Field>
              </div>
            )}

            {/* ── PASO 2: Tu rol ──────────────────────────────── */}
            {paso === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                  Elegí tu rol para mostrarte primero lo que más usás. Podés cambiarlo después en Configuración.
                </p>
                {[
                  { id: 'SECRETARIA', icon: '📋', titulo: 'Secretaría / Administración', desc: 'Personas, asistencia, seguimiento y comunicación del día a día.' },
                  { id: 'PASTOR',     icon: '🕊️', titulo: 'Pastor',                      desc: 'Panorama de la iglesia, quién necesita cuidado y reportes.' },
                  { id: 'LIDER',      icon: '👥', titulo: 'Líder de área o ministerio',  desc: 'Tu grupo o ministerio: miembros, asistencia y mensajes.' },
                ].map(opt => {
                  const selected = enfoque === opt.id
                  return (
                    <button key={opt.id} onClick={() => setEnfoqueState(opt.id)} style={{
                      textAlign: 'left', padding: '14px 16px', borderRadius: 12, cursor: 'pointer',
                      display: 'flex', gap: 12, alignItems: 'flex-start',
                      background: selected ? 'color-mix(in srgb, var(--primary) 20%, transparent)' : 'color-mix(in srgb, #fff 4%, transparent)',
                      border: selected ? '1px solid color-mix(in srgb, var(--primary) 75%, transparent)' : '1px solid color-mix(in srgb, #fff 8%, transparent)',
                      color: 'white',
                    }}>
                      <span style={{ fontSize: 22, lineHeight: 1 }}>{opt.icon}</span>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 3, color: selected ? '#fff' : 'rgba(255,255,255,0.9)' }}>{opt.titulo}</div>
                        <div style={{ fontSize: 12, color: selected ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.45)', lineHeight: 1.5 }}>{opt.desc}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {/* ── PASO 2: Facturación ─────────────────────────── */}
            {paso === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{
                  padding: '14px 16px', borderRadius: 12,
                  background: 'color-mix(in srgb, var(--primary) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--primary) 30%, transparent)',
                }}>
                  <div style={{ color: 'var(--c-info)', fontWeight: 800, fontSize: 14, marginBottom: 4 }}>
                    Trial activo por {billing?.diasTrial ?? 30} días
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, lineHeight: 1.5 }}>
                    Plan efectivo: <strong style={{ color: 'var(--surface-raised)' }}>{billing?.efectivePlan || user?.plan || 'PRO'}</strong>.
                    No hace falta cargar tarjeta para empezar; podés configurar el cobro cuando valides el plan.
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))', gap: 10 }}>
                  {onboardingPlans.map(plan => {
                    const selected = config.onboarding_plan === plan.id
                    return (
                      <button key={plan.id}
                        onClick={() => f('onboarding_plan', plan.id)}
                        style={{
                          textAlign: 'left',
                          padding: '14px',
                          borderRadius: 12,
                          background: selected ? 'color-mix(in srgb, var(--primary) 20%, transparent)' : 'color-mix(in srgb, #fff 4%, transparent)',
                          border: selected ? '1px solid color-mix(in srgb, var(--c-purple) 75%, transparent)' : '1px solid color-mix(in srgb, #fff 8%, transparent)',
                          color: 'var(--surface-raised)',
                          cursor: 'pointer',
                        }}>
                        <div style={{ fontSize: 12, color: selected ? 'var(--c-info)' : 'color-mix(in srgb, #fff 45%, transparent)', fontWeight: 800 }}>
                          {plan.label}
                        </div>
                        <div style={{ fontSize: 18, fontWeight: 900, marginTop: 6 }}>
                          {plan.free ? 'Gratis' : `${plan.currency} ${plan.precio}`}
                        </div>
                        <div style={{ fontSize: 11, color: 'color-mix(in srgb, #fff 45%, transparent)', marginTop: 6, lineHeight: 1.4 }}>
                          {plan.personas} personas · {plan.includedWhatsApp || 0} WhatsApp incluidos
                        </div>
                        <div style={{ fontSize: 11, color: selected ? 'color-mix(in srgb, #fff 72%, transparent)' : 'color-mix(in srgb, #fff 42%, transparent)', marginTop: 8, lineHeight: 1.5 }}>
                          {plan.description}
                        </div>
                      </button>
                    )
                  })}
                </div>

                <div style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: 'rgba(255,255,255,0.5)',
                  fontSize: 12,
                  lineHeight: 1.6,
                }}>
                  {requiresBillingConfirmation
                    ? 'Esta etapa deja documentado el plan objetivo del onboarding. Si elegís un plan pago, al terminar este wizard te llevamos a Facturación para revisar el checkout real con Mercado Pago/PayPal según país y configuración.'
                    : 'Esta etapa deja documentado que arrancás con el plan Free. Podés terminar el onboarding sin configurar cobro y subir de plan después cuando lo necesites.'}
                </div>

                {requiresBillingConfirmation ? (
                  <label style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '14px',
                    borderRadius: 12,
                    background: String(config.onboarding_billing_confirmed || '0') === '1'
                      ? 'var(--c-success-bg)'
                      : 'color-mix(in srgb, #fff 4%, transparent)',
                    border: String(config.onboarding_billing_confirmed || '0') === '1'
                      ? '1px solid var(--c-success-brd)'
                      : '1px solid color-mix(in srgb, #fff 8%, transparent)',
                    cursor: 'pointer',
                  }}>
                    <input
                      type="checkbox"
                      checked={String(config.onboarding_billing_confirmed || '0') === '1'}
                      onChange={e => f('onboarding_billing_confirmed', e.target.checked ? '1' : '0')}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <div style={{ color: 'var(--surface-raised)', fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
                        Confirmo el plan objetivo del onboarding
                      </div>
                      <div style={{ color: 'color-mix(in srgb, #fff 50%, transparent)', fontSize: 12, lineHeight: 1.5 }}>
                        Entiendo que el trial queda activo ahora y que la configuración comercial final se completa después desde Facturación.
                      </div>
                    </div>
                  </label>
                ) : (
                  <div style={{
                    padding: '14px',
                    borderRadius: 12,
                    background: 'var(--c-success-bg)',
                    border: '1px solid var(--c-success-brd)',
                    color: 'color-mix(in srgb, #fff 78%, transparent)',
                    fontSize: 12,
                    lineHeight: 1.6,
                  }}>
                    El plan Free no requiere confirmar facturación en esta etapa. Podés completar el setup ahora y decidir un upgrade más adelante desde Facturación.
                  </div>
                )}
              </div>
            )}

            {/* ── PASO 3: Apariencia ──────────────────────────── */}
            {paso === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <Field label="Color principal">
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {COLORES.map(c => (
                      <button key={c.val}
                        onClick={() => f('color_primario', c.val)}
                        style={{
                          width: 40, height: 40, borderRadius: 10,
                          background: c.val, border: 'none', cursor: 'pointer',
                          outline: config.color_primario === c.val
                            ? `3px solid white`
                            : '3px solid transparent',
                          outlineOffset: 2,
                          transition: 'outline 0.15s, transform 0.15s',
                          transform: config.color_primario === c.val ? 'scale(1.15)' : 'scale(1)',
                        }} title={c.label} />
                    ))}
                    <input type="color" value={config.color_primario}
                      onChange={e => f('color_primario', e.target.value)}
                      style={{ width: 40, height: 40, borderRadius: 10, border: 'none', cursor: 'pointer', padding: 0, background: 'none' }}
                      title="Color personalizado" />
                  </div>
                  <div style={{ marginTop: 10, padding: '10px 16px', borderRadius: 10, background: config.color_primario, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 18 }}><Icons.Dashboard /></span>
                    <div>
                      <div style={{ color: 'white', fontWeight: 700, fontSize: 14 }}>
                        {config.nombre_iglesia || 'Tu iglesia'}
                      </div>
                      <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>
                        Vista previa del color
                      </div>
                    </div>
                  </div>
                </Field>
                <Field label="URL del logo (opcional)">
                  <input name="logo_url" style={inputStyle}
                    placeholder="https://tu-iglesia.com/logo.png"
                    value={config.logo_url}
                    onChange={e => f('logo_url', e.target.value)} />
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', margin: '6px 0 0' }}>
                    Podés agregar el logo después desde Configuración
                  </p>
                </Field>
                <Field label="Sitio web (opcional)">
                  <input name="sitio_web" style={inputStyle}
                    placeholder="https://www.tu-iglesia.com"
                    value={config.sitio_web}
                    onChange={e => f('sitio_web', e.target.value)} />
                </Field>
              </div>
            )}

            {/* ── PASO 4: Integraciones ───────────────────────── */}
            {paso === 4 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{
                  padding: '12px 14px', borderRadius: 10,
                  background: 'var(--c-success-bg)',
                  border: '1px solid var(--c-success-brd)',
                }}>
                  <div style={{ color: 'var(--c-success)', fontWeight: 700, fontSize: 13, marginBottom: 3 }}>
                    Email con Resend configurado
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
                    Los emails salen desde {EMAILS.noreply}
                  </div>
                </div>

                <div style={{
                  padding: '12px 14px', borderRadius: 10,
                  background: 'var(--c-success-bg)',
                  border: '1px solid var(--c-success-brd)',
                }}>
                  <div style={{ color: 'var(--c-success)', fontWeight: 700, fontSize: 13, marginBottom: 3 }}>
                    WhatsApp con Twilio configurado
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
                    Mensajes individuales y masivos activos
                  </div>
                </div>

                <div style={{
                  padding: '12px 14px', borderRadius: 10,
                  background: 'color-mix(in srgb, var(--primary) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--primary) 28%, transparent)',
                }}>
                  <div style={{ color: 'var(--c-info)', fontWeight: 700, fontSize: 13, marginBottom: 3 }}>
                    <Icons.AI /> IA pastoral con Groq activa
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
                    Asistente inteligente con datos de tu congregación
                  </div>
                </div>

                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, lineHeight: 1.6, margin: '4px 0 0' }}>
                  Podés cambiar estas integraciones en cualquier momento desde Configuración → Integraciones
                </p>
              </div>
            )}

            {/* ── PASO 5: Requisitos de discipulado ───────────── */}
            {paso === 5 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                  Estos son los requisitos que verás en el progreso de discipulado de cada persona.
                  Renombralos, quitá los que no correspondan a tu iglesia y agregá los propios.
                  Podés cambiarlos cuando quieras en Configuración → Pastoral → Discipulado.
                </p>
                <EditorMateriales value={materiales} onChange={setMateriales}
                  texts={{ add: '+ Agregar requisito', placeholder: 'Ej: Bautismo en agua', remove: 'Quitar' }} />
              </div>
            )}

            {/* ── PASO 6: Listo ───────────────────────────────── */}
            {paso === 6 && (
              <div style={{ textAlign: 'center', padding: '8px 0' }}>
                <div style={{ fontSize: 64, marginBottom: 16 }}><Icons.Premium /></div>
                <h3 style={{ color: 'white', fontSize: 20, fontWeight: 800, marginBottom: 10 }}>
                  {config.nombre_iglesia ? `¡${config.nombre_iglesia} ya está lista!` : '¡Ya está listo!'}
                </h3>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, lineHeight: 1.7, margin: '0 0 20px' }}>
                  Church System está configurado para tu iglesia.<br />
                  Podés empezar cargando personas, grupos y cultos.
                </p>
                {shouldRouteToBilling && (
                  <div style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    margin: '0 0 20px',
                    background: 'color-mix(in srgb, var(--primary) 14%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--primary) 30%, transparent)',
                    color: 'rgba(255,255,255,0.74)',
                    fontSize: 13,
                    lineHeight: 1.6,
                  }}>
                    Siguiente paso recomendado: revisar facturación y checkout para dejar listo el plan <strong style={{ color: 'white' }}>{getCommercialPlanUi(selectedOnboardingPlan, user?.idioma || 'es').name}</strong>.
                  </div>
                )}
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 8, textAlign: 'left',
                  marginBottom: 8,
                }}>
                  {[
                    [Icons.Users, 'Agregar personas', '/personas'],
                    [Icons.Groups, 'Crear grupos', '/grupos'],
                    [Icons.Attendance, 'Registrar un culto', '/asistencia'],
                    [Icons.Settings, 'Más configuración', '/configuracion'],
                  ].map(([Icon, label, path]) => (
                    <button key={path}
                      onClick={async () => { await persistirCompletado(); onCompleto?.(); navigate(path) }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '10px 14px', borderRadius: 10,
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: 'white', fontSize: 13, cursor: 'pointer',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'color-mix(in srgb, #fff 10%, transparent)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'color-mix(in srgb, #fff 5%, transparent)' }}>
                      <span style={{ display: 'inline-flex', flexShrink: 0 }}><Icon size={18} color="var(--surface-raised)" /></span> {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Footer con botones */}
          <div style={{
            padding: '16px 28px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 10, alignItems: 'center',
          }}>
            <button onClick={() => setPaso(p => Math.max(0, p - 1))}
              disabled={paso === 0}
              style={{
                padding: '10px 20px', borderRadius: 10, cursor: paso === 0 ? 'default' : 'pointer',
                background: 'transparent', border: '1px solid rgba(255,255,255,0.12)',
                color: paso === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.6)',
                fontSize: 14,
              }}>
              ← Atrás
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              {paso < PASOS.length - 1 && (
                <button onClick={saltar} disabled={saving || loading}
                  style={{
                    padding: '10px 20px', borderRadius: 10, cursor: saving || loading ? 'default' : 'pointer',
                    background: 'transparent', border: '1px solid rgba(255,255,255,0.15)',
                    color: 'rgba(255,255,255,0.5)', fontSize: 13,
                    opacity: saving || loading ? 0.6 : 1,
                  }}>
                  Saltar
                </button>
              )}

              {paso < PASOS.length - 1 ? (
                <button onClick={siguiente} disabled={saving || loading || (paso === 0 && !config.nombre_iglesia.trim())}
                  style={{
                    padding: '10px 24px', borderRadius: 10, cursor: saving || loading ? 'default' : 'pointer',
                    background: config.color_primario, border: 'none',
                    color: 'white', fontSize: 14, fontWeight: 700,
                    opacity: saving || loading || (paso === 0 && !config.nombre_iglesia.trim()) ? 0.6 : 1,
                    transition: 'opacity 0.15s',
                  }}>
                  {saving ? 'Guardando...' : 'Siguiente →'}
                </button>
              ) : (
                <button onClick={completar} disabled={saving || loading}
                  style={{
                    padding: '12px 28px', borderRadius: 10, cursor: saving || loading ? 'default' : 'pointer',
                    background: `linear-gradient(135deg, ${config.color_primario}, var(--primary))`,
                    border: 'none', color: 'white', fontSize: 15, fontWeight: 800,
                    opacity: saving || loading ? 0.6 : 1,
                  }}>
                  {saving ? 'Guardando...' : shouldRouteToBilling ? 'Continuar a facturación →' : 'Empezar'}
                </button>
              )}
            </div>
          </div>
        </div>

        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 11, marginTop: 16 }}>
          Podés cambiar todo esto después en Configuración
        </p>
      </div>
    </div>
  )
}

// Helpers
const inputStyle = {
  width: '100%', padding: '11px 14px', borderRadius: 10, boxSizing: 'border-box',
  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
  color: 'white', fontSize: 15, outline: 'none', fontFamily: 'inherit',
  transition: 'border-color 0.15s',
}

function Field({ label, children, required }) {
  return (
    <div>
      <label style={{
        display: 'block', fontSize: 11, fontWeight: 700,
        textTransform: 'uppercase', letterSpacing: 0.5,
        color: 'rgba(255,255,255,0.4)', marginBottom: 6,
      }}>
        {label}{required && <span style={{ color: '#EF4444', marginLeft: 3 }}>*</span>}
      </label>
      {children}
    </div>
  )
}
