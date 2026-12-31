import { useState, useEffect, useRef, useId, cloneElement } from 'react'
import Icons from '../components/Icons.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { useNavigate } from 'react-router-dom'
import { apiFetch, getUser, setStoredContext } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import { EMAILS } from '../utils/legal.js'
import { COMMERCIAL_PLAN_ORDER, getCommercialPlanUi, normalizeCommercialPlan } from '../lib/commercialPlans.js'
import { EditorMateriales, MATERIALES_DEFAULT, materialesDesdeConfig } from './Discipulado.jsx'
import { ENFOQUES, getEnfoque, setEnfoque } from '../lib/enfoque.js'

const PASOS = [
  { id: 'iglesia',      icon: '1', tituloKey: 'stepIglesia',      subKey: 'stepIglesiaSub' },
  { id: 'enfoque',      icon: '2', tituloKey: 'stepEnfoque',      subKey: 'stepEnfoqueSub' },
  { id: 'facturacion',  icon: '3', tituloKey: 'stepFacturacion',  subKey: 'stepFacturacionSub' },
  { id: 'apariencia',   icon: '4', tituloKey: 'stepApariencia',   subKey: 'stepAparienciaSub' },
  { id: 'integraciones',icon: '5', tituloKey: 'stepIntegraciones',subKey: 'stepIntegracionesSub' },
  { id: 'discipulado',  icon: '6', tituloKey: 'stepDiscipulado',  subKey: 'stepDiscipuladoSub' },
  { id: 'listo',        icon: '7', tituloKey: 'stepListo',        subKey: 'stepListoSub' },
]

const COLORES = [
  { val:'#2563EB', key:'colorBlue' },
  { val:'#7C3AED', key:'colorViolet' },
  { val:'#059669', key:'colorGreen' },
  { val:'#DC2626', key:'colorRed' },
  { val:'#D97706', key:'colorAmber' },
  { val:'#0891B2', key:'colorSky' },
  { val:'#DB2777', key:'colorPink' },
  { val:'#374151', key:'colorGray' },
]

const WIZ_I18N = {
  es: {
    headerSubtitle: 'Configuración inicial',
    language: 'Idioma',
    stepIglesia: 'Tu iglesia', stepIglesiaSub: 'Nombre, dirección y pastor',
    stepEnfoque: 'Tu rol', stepEnfoqueSub: 'Para mostrarte lo que más usás',
    enfoqueIntro: 'Elegí tu rol para mostrarte primero lo que más usás. Podés cambiarlo después en Configuración.',
    enfoqueSecretaria: 'Secretaría / Administración', enfoqueSecretariaDesc: 'Personas, asistencia, seguimiento y comunicación del día a día.',
    enfoquePastor: 'Pastor', enfoquePastorDesc: 'Panorama de la iglesia, quién necesita cuidado y reportes.',
    enfoqueLider: 'Líder de área o ministerio', enfoqueLiderDesc: 'Tu grupo o ministerio: miembros, asistencia y mensajes.',
    stepFacturacion: 'Facturación', stepFacturacionSub: 'Plan, trial y próximo paso comercial',
    stepApariencia: 'Apariencia', stepAparienciaSub: 'Color y logo (opcional)',
    stepIntegraciones: 'Integraciones', stepIntegracionesSub: 'WhatsApp y email',
    stepDiscipulado: 'Requisitos de discipulado', stepDiscipuladoSub: 'Materiales del camino de formación',
    stepListo: 'Todo listo', stepListoSub: 'Empezá a usar Church System',
    loadingConfig: 'Cargando configuración actual...',
    loadError: 'No se pudo cargar la configuración inicial.',
    nameRequired: 'Completá el nombre de la iglesia para continuar.',
    confirmBillingRequired: 'Confirmá el plan y el próximo paso de facturación para continuar.',
    discipleRequired: 'Dejá al menos un requisito de discipulado con nombre.',
    saveStepError: 'No se pudo guardar este paso. Probá nuevamente.',
    saveDone: 'Configuración inicial guardada.',
    completeError: 'No se pudo completar la configuración inicial.',
    churchNameLabel: 'Nombre de la iglesia', churchNamePh: 'Ej: Iglesia Evangelica Vida Nueva',
    pastorLabel: 'Nombre del pastor', pastorPh: 'Ej: Pastor Juan González',
    phoneLabel: 'Teléfono', churchEmailLabel: 'Email de la iglesia',
    addressLabel: 'Dirección', addressPh: 'Calle y número, ciudad',
    colorPrimary: 'Color principal', customColor: 'Color personalizado',
    colorBlue:'Azul', colorViolet:'Violeta', colorGreen:'Verde', colorRed:'Rojo',
    colorAmber:'Ámbar', colorSky:'Celeste', colorPink:'Rosa', colorGray:'Gris',
    previewChurch: 'Tu iglesia', previewColor: 'Vista previa del color',
    logoUrlLabel: 'URL del logo (opcional)', logoUrlPh: 'https://tu-iglesia.com/logo.png',
    logoNote: 'Podés agregar el logo después desde Configuración',
    websiteLabel: 'Sitio web (opcional)', websitePh: 'https://www.tu-iglesia.com',
    trialActive: 'Trial activo por {days} días',
    trialDesc: 'Plan efectivo: {plan}. No hace falta cargar tarjeta para empezar; podés configurar el cobro cuando valides el plan.',
    freePlan: 'Gratis',
    planLine: '{personas} personas · {whatsapp} WhatsApp incluidos',
    billingPaidNote: 'Esta etapa deja documentado el plan objetivo del onboarding. Si elegís un plan pago, al terminar este wizard te llevamos a Facturación para revisar el checkout real con Mercado Pago/PayPal según país y configuración.',
    billingFreeNote: 'Esta etapa deja documentado que arrancás con el plan Free. Podés terminar el onboarding sin configurar cobro y subir de plan después cuando lo necesites.',
    billingConfirmTitle: 'Confirmo el plan objetivo del onboarding',
    billingConfirmDesc: 'Entiendo que el trial queda activo ahora y que la configuración comercial final se completa después desde Facturación.',
    billingFreeOk: 'El plan Free no requiere confirmar facturación en esta etapa. Podés completar el setup ahora y decidir un upgrade más adelante desde Facturación.',
    integrationsEmailTitle: 'Email con Resend configurado',
    integrationsEmailFrom: 'Los emails salen desde {email}',
    integrationsWhatsappTitle: 'WhatsApp con Twilio configurado',
    integrationsWhatsappDesc: 'Mensajes individuales y masivos activos',
    integrationsIaTitle: 'IA pastoral con Groq activa',
    integrationsIaDesc: 'Asistente inteligente con datos de tu congregación',
    integrationsNote: 'Podés cambiar estas integraciones en cualquier momento desde Configuración → Integraciones',
    discipuladoIntro: 'Estos son los requisitos que verás en el progreso de discipulado de cada persona. Renombralos, quitá los que no correspondan a tu iglesia y agregá los propios. Podés cambiarlos cuando quieras en Configuración → Pastoral → Discipulado.',
    discipuladoAdd: '+ Agregar requisito', discipuladoPh: 'Ej: Bautismo en agua', discipuladoRemove: 'Quitar',
    readyTitleChurch: '¡{iglesia} ya está lista!', readyTitleDefault: '¡Ya está listo!',
    readyBody: 'Church System está configurado para tu iglesia.',
    readyBody2: 'Podés empezar cargando personas, grupos y cultos.',
    readyNext: 'Siguiente paso recomendado: revisar facturación y checkout para dejar listo el plan {plan}.',
    readyAddPeople: 'Agregar personas', readyCreateGroups: 'Crear grupos',
    readyRecordService: 'Registrar un culto', readyMoreSettings: 'Más configuración',
    back: '← Atrás', skip: 'Saltar', saving: 'Guardando...', next: 'Siguiente →',
    continueBilling: 'Continuar a facturación →', start: 'Empezar',
    footerNote: 'Podés cambiar todo esto después en Configuración',
  },
  pt: {
    headerSubtitle: 'Configuração inicial',
    language: 'Idioma',
    stepIglesia: 'Sua igreja', stepIglesiaSub: 'Nome, endereço e pastor',
    stepEnfoque: 'Seu papel', stepEnfoqueSub: 'Para mostrar primeiro o que você mais usa',
    enfoqueIntro: 'Escolha seu papel para mostrar primeiro o que você mais usa. Você pode mudar depois em Configurações.',
    enfoqueSecretaria: 'Secretaria / Administração', enfoqueSecretariaDesc: 'Pessoas, presença, acompanhamento e comunicação do dia a dia.',
    enfoquePastor: 'Pastor', enfoquePastorDesc: 'Panorama da igreja, quem precisa de cuidado e relatórios.',
    enfoqueLider: 'Líder de área ou ministério', enfoqueLiderDesc: 'Seu grupo ou ministério: membros, presença e mensagens.',
    stepFacturacion: 'Faturamento', stepFacturacionSub: 'Plano, teste e próximo passo comercial',
    stepApariencia: 'Aparência', stepAparienciaSub: 'Cor e logo (opcional)',
    stepIntegraciones: 'Integrações', stepIntegracionesSub: 'WhatsApp e email',
    stepDiscipulado: 'Requisitos de discipulado', stepDiscipuladoSub: 'Materiais do caminho de formação',
    stepListo: 'Tudo pronto', stepListoSub: 'Comece a usar o Church System',
    loadingConfig: 'Carregando configuração atual...',
    loadError: 'Não foi possível carregar a configuração inicial.',
    nameRequired: 'Preencha o nome da igreja para continuar.',
    confirmBillingRequired: 'Confirme o plano e o próximo passo de faturamento para continuar.',
    discipleRequired: 'Deixe pelo menos um requisito de discipulado com nome.',
    saveStepError: 'Não foi possível salvar esta etapa. Tente novamente.',
    saveDone: 'Configuração inicial salva.',
    completeError: 'Não foi possível concluir a configuração inicial.',
    churchNameLabel: 'Nome da igreja', churchNamePh: 'Ex.: Igreja Evangélica Vida Nova',
    pastorLabel: 'Nome do pastor', pastorPh: 'Ex.: Pastor João Silva',
    phoneLabel: 'Telefone', churchEmailLabel: 'Email da igreja',
    addressLabel: 'Endereço', addressPh: 'Rua e número, cidade',
    colorPrimary: 'Cor principal', customColor: 'Cor personalizada',
    colorBlue:'Azul', colorViolet:'Violeta', colorGreen:'Verde', colorRed:'Vermelho',
    colorAmber:'Âmbar', colorSky:'Azul-claro', colorPink:'Rosa', colorGray:'Cinza',
    previewChurch: 'Sua igreja', previewColor: 'Prévia da cor',
    logoUrlLabel: 'URL do logo (opcional)', logoUrlPh: 'https://sua-igreja.com/logo.png',
    logoNote: 'Você pode adicionar o logo depois em Configurações',
    websiteLabel: 'Site (opcional)', websitePh: 'https://www.sua-igreja.com',
    trialActive: 'Teste ativo por {days} dias',
    trialDesc: 'Plano efetivo: {plan}. Não é necessário cadastrar cartão para começar; você pode configurar a cobrança quando validar o plano.',
    freePlan: 'Grátis',
    planLine: '{personas} pessoas · {whatsapp} WhatsApp incluídos',
    billingPaidNote: 'Esta etapa documenta o plano objetivo do onboarding. Se você escolher um plano pago, ao terminar este wizard você será levado a Faturamento para revisar o checkout real com Mercado Pago/PayPal conforme país e configuração.',
    billingFreeNote: 'Esta etapa documenta que você começa com o plano Free. Você pode concluir o onboarding sem configurar cobrança e fazer upgrade depois quando precisar.',
    billingConfirmTitle: 'Confirmo o plano objetivo do onboarding',
    billingConfirmDesc: 'Entendo que o teste fica ativo agora e que a configuração comercial final é concluída depois em Faturamento.',
    billingFreeOk: 'O plano Free não exige confirmar faturamento nesta etapa. Você pode concluir o setup agora e decidir um upgrade mais tarde em Faturamento.',
    integrationsEmailTitle: 'Email com Resend configurado',
    integrationsEmailFrom: 'Os emails são enviados de {email}',
    integrationsWhatsappTitle: 'WhatsApp com Twilio configurado',
    integrationsWhatsappDesc: 'Mensagens individuais e em massa ativas',
    integrationsIaTitle: 'IA pastoral com Groq ativa',
    integrationsIaDesc: 'Assistente inteligente com dados da sua congregação',
    integrationsNote: 'Você pode alterar estas integrações a qualquer momento em Configurações → Integrações',
    discipuladoIntro: 'Estes são os requisitos que você verá no progresso de discipulado de cada pessoa. Renomeie-os, remova os que não se aplicam à sua igreja e adicione os seus. Você pode alterá-los quando quiser em Configurações → Pastoral → Discipulado.',
    discipuladoAdd: '+ Adicionar requisito', discipuladoPh: 'Ex.: Batismo nas águas', discipuladoRemove: 'Remover',
    readyTitleChurch: '{iglesia} já está pronta!', readyTitleDefault: 'Tudo pronto!',
    readyBody: 'O Church System está configurado para sua igreja.',
    readyBody2: 'Você pode começar cadastrando pessoas, grupos e cultos.',
    readyNext: 'Próximo passo recomendado: revisar faturamento e checkout para deixar pronto o plano {plan}.',
    readyAddPeople: 'Adicionar pessoas', readyCreateGroups: 'Criar grupos',
    readyRecordService: 'Registrar um culto', readyMoreSettings: 'Mais configurações',
    back: '← Voltar', skip: 'Pular', saving: 'Salvando...', next: 'Próximo →',
    continueBilling: 'Continuar para faturamento →', start: 'Começar',
    footerNote: 'Você pode alterar tudo isso depois em Configurações',
  },
  en: {
    headerSubtitle: 'Initial setup',
    language: 'Language',
    stepIglesia: 'Your church', stepIglesiaSub: 'Name, address, and pastor',
    stepEnfoque: 'Your role', stepEnfoqueSub: 'To show you what you use most first',
    enfoqueIntro: 'Choose your role so we show what you use most first. You can change it later in Settings.',
    enfoqueSecretaria: 'Secretary / Administration', enfoqueSecretariaDesc: 'People, attendance, follow-up, and day-to-day communication.',
    enfoquePastor: 'Pastor', enfoquePastorDesc: 'Church overview, who needs care, and reports.',
    enfoqueLider: 'Area or ministry leader', enfoqueLiderDesc: 'Your group or ministry: members, attendance, and messages.',
    stepFacturacion: 'Billing', stepFacturacionSub: 'Plan, trial, and next commercial step',
    stepApariencia: 'Appearance', stepAparienciaSub: 'Color and logo (optional)',
    stepIntegraciones: 'Integrations', stepIntegracionesSub: 'WhatsApp and email',
    stepDiscipulado: 'Discipleship requirements', stepDiscipuladoSub: 'Materials for the training path',
    stepListo: 'All set', stepListoSub: 'Start using Church System',
    loadingConfig: 'Loading current configuration...',
    loadError: 'We could not load the initial configuration.',
    nameRequired: 'Enter the church name to continue.',
    confirmBillingRequired: 'Confirm the plan and next billing step to continue.',
    discipleRequired: 'Leave at least one named discipleship requirement.',
    saveStepError: 'We could not save this step. Please try again.',
    saveDone: 'Initial configuration saved.',
    completeError: 'We could not complete the initial configuration.',
    churchNameLabel: 'Church name', churchNamePh: 'e.g. New Life Evangelical Church',
    pastorLabel: 'Pastor name', pastorPh: 'e.g. Pastor John Smith',
    phoneLabel: 'Phone', churchEmailLabel: 'Church email',
    addressLabel: 'Address', addressPh: 'Street and number, city',
    colorPrimary: 'Primary color', customColor: 'Custom color',
    colorBlue:'Blue', colorViolet:'Violet', colorGreen:'Green', colorRed:'Red',
    colorAmber:'Amber', colorSky:'Sky blue', colorPink:'Pink', colorGray:'Gray',
    previewChurch: 'Your church', previewColor: 'Color preview',
    logoUrlLabel: 'Logo URL (optional)', logoUrlPh: 'https://your-church.com/logo.png',
    logoNote: 'You can add the logo later in Settings',
    websiteLabel: 'Website (optional)', websitePh: 'https://www.your-church.com',
    trialActive: 'Active trial for {days} days',
    trialDesc: 'Effective plan: {plan}. No card required to start; you can set up billing once you validate the plan.',
    freePlan: 'Free',
    planLine: '{personas} people · {whatsapp} WhatsApp included',
    billingPaidNote: 'This step records the onboarding target plan. If you choose a paid plan, after finishing this wizard we will take you to Billing to review the actual checkout with Mercado Pago/PayPal according to country and configuration.',
    billingFreeNote: 'This step records that you are starting with the Free plan. You can finish onboarding without setting up billing and upgrade later when you need it.',
    billingConfirmTitle: 'I confirm the onboarding target plan',
    billingConfirmDesc: 'I understand the trial is active now and final billing setup is completed later in Billing.',
    billingFreeOk: 'The Free plan does not require billing confirmation at this step. You can complete setup now and decide on an upgrade later in Billing.',
    integrationsEmailTitle: 'Email with Resend configured',
    integrationsEmailFrom: 'Emails are sent from {email}',
    integrationsWhatsappTitle: 'WhatsApp with Twilio configured',
    integrationsWhatsappDesc: 'Individual and bulk messaging active',
    integrationsIaTitle: 'Pastoral AI with Groq active',
    integrationsIaDesc: "Smart assistant with your congregation's data",
    integrationsNote: 'You can change these integrations at any time in Settings → Integrations',
    discipuladoIntro: "These are the requirements you will see in each person's discipleship progress. Rename them, remove those that do not apply to your church, and add your own. You can change them at any time in Settings → Pastoral → Discipleship.",
    discipuladoAdd: '+ Add requirement', discipuladoPh: 'e.g. Water baptism', discipuladoRemove: 'Remove',
    readyTitleChurch: '{iglesia} is ready!', readyTitleDefault: 'All set!',
    readyBody: 'Church System is set up for your church.',
    readyBody2: 'You can start by adding people, groups, and services.',
    readyNext: 'Recommended next step: review billing and checkout to set up the {plan} plan.',
    readyAddPeople: 'Add people', readyCreateGroups: 'Create groups',
    readyRecordService: 'Record a service', readyMoreSettings: 'More settings',
    back: '← Back', skip: 'Skip', saving: 'Saving...', next: 'Next →',
    continueBilling: 'Continue to billing →', start: 'Get started',
    footerNote: 'You can change all of this later in Settings',
  },
}

export default function SetupWizard({ onCompleto }) {
  const navigate  = useNavigate()
  const user      = getUser()
  const [lang, setLang] = useState(() => {
    const stored = (localStorage.getItem('church_lang') || user?.idioma || 'es').slice(0, 2)
    return ['es', 'pt', 'en'].includes(stored) ? stored : 'es'
  })
  const dict = WIZ_I18N[lang] || WIZ_I18N.es
  const t = key => (key in dict ? dict[key] : (key in WIZ_I18N.es ? WIZ_I18N.es[key] : key))
  const cambiarIdioma = next => {
    setStoredContext({ lang: next })
    setLang(next)
  }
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
    color_primario:  getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#6B5CFF',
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
          apiFetch(`/plan/lista?country=${user?.pais || 'AR'}&lang=${lang}`, { skipAuthRedirect: true }),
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
        if (alive) toast.error(err.message || t('loadError'))
      } finally {
        if (alive) setLoading(false)
      }
    }
    cargarSetup()
    return () => { alive = false }
  }, [])

  // Focus trap + Esc al abrir/cerrar el dialog del wizard
  useEffect(() => {
    const prevFocus = document.activeElement
    const dialog = document.querySelector('[role="dialog"]')
    const focusables = dialog?.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    focusables?.[0]?.focus()

    function onKey(e) {
      if (e.key === 'Escape') { onCompleto?.(); return }
      if (e.key === 'Tab') {
        e.preventDefault()
        const els = Array.from(focusables || [])
        const i = els.indexOf(document.activeElement)
        if (i === -1) { els[0]?.focus(); return }
        const next = e.shiftKey ? els[i - 1] || els[els.length - 1] : els[i + 1] || els[0]
        next?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prevFocus?.focus()
    }
  }, [])

  const f = (k, v) => setConfig(p => ({ ...p, [k]: v }))
  const selectedOnboardingPlan = normalizeCommercialPlan(config.onboarding_plan || user?.plan || 'FREE') || 'FREE'
  const requiresBillingConfirmation = selectedOnboardingPlan !== 'FREE'
  const shouldRouteToBilling = selectedOnboardingPlan !== 'FREE' && !billing?.suscActiva
  const onboardingPlans = COMMERCIAL_PLAN_ORDER
    .map(key => {
      const plan = plans.find(item => String(item.id || '').toUpperCase() === key)
      if (!plan) return null
      const ui = getCommercialPlanUi(key, lang)
      return {
        ...plan,
        label: ui.name || plan.label,
        description: ui.description || plan.description,
        badge: ui.badge || '',
        group: ui.group,
      }
    })
    .filter(Boolean)

  function validarPasoActual() {
    if (paso === 0 && !String(config.nombre_iglesia || '').trim()) {
      toast.error(t('nameRequired'))
      return false
    }
    if (paso === 2 && requiresBillingConfirmation && String(config.onboarding_billing_confirmed || '0') !== '1') {
      toast.error(t('confirmBillingRequired'))
      return false
    }
    if (paso === 5 && !materiales.some(m => m.label.trim())) {
      toast.error(t('discipleRequired'))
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
        enfoque_app: enfoque,
        materiales_discipulado: JSON.stringify(materiales.filter(m => m.label.trim()).map(m => ({ id: m.id, label: m.label.trim() }))),
      }) })
      return true
    } catch (err) {
      toast.error(err.message || t('saveStepError'))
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
      toast.success(t('saveDone'))
      onCompleto?.()
      navigate(shouldRouteToBilling ? '/billing?onboarding=1' : '/')
    } catch (err) {
      toast.error(err.message || t('completeError'))
    } finally {
      setSaving(false)
    }
  }

  const pasoActual = PASOS[paso]
  const planNombre = getCommercialPlanUi(selectedOnboardingPlan, lang).name

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="wizard-title" style={{
      position: 'fixed', inset: 0, zIndex: 9000,
      background: 'linear-gradient(135deg, #0A0E1A 0%, #0F1E3C 50%, #0A0E1A 100%)',
      overflowY: 'auto', WebkitOverflowScrolling: 'touch',
      fontFamily: '-apple-system, sans-serif',
    }}>
      <div style={{
        minHeight: '100%', boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '20px 16px 28px',
      }}>
      <div style={{ width: '100%', maxWidth: 560 }}>

        {/* Idioma */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'rgba(255,255,255,0.55)', fontSize: 12, fontWeight: 600 }}>
            <span>{t('language')}</span>
            <select
              value={lang}
              onChange={e => cambiarIdioma(e.target.value)}
              aria-label={t('language')}
              style={{
                minHeight: 44, padding: '8px 12px', borderRadius: 10,
                background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)',
                color: 'white', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer',
              }}>
              <option value="es" style={{ background: '#111827', color: '#F1F5F9' }}>Español</option>
              <option value="pt" style={{ background: '#111827', color: '#F1F5F9' }}>Português</option>
              <option value="en" style={{ background: '#111827', color: '#F1F5F9' }}>English</option>
            </select>
          </label>
        </div>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ display:'flex', justifyContent:'center', marginBottom: 10 }}>
            <BrandLogo variant="dark" size={64} wordmark={false} />
          </div>
          <h1 id="wizard-title" style={{ color: 'white', fontSize: 22, fontWeight: 800, margin: 0, letterSpacing: '-0.5px' }}>Church System</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, margin: '4px 0 0' }}>
            {t('headerSubtitle')}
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
              {pasoActual.icon} {t(pasoActual.tituloKey)}
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, margin: 0 }}>
              {t(pasoActual.subKey)}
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
                {t('loadingConfig')}
              </div>
            )}

            {/* ── PASO 1: Iglesia ─────────────────────────────── */}
            {paso === 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field label={t('churchNameLabel')} required>
                  <input name="nombre_iglesia" style={inputStyle} autoFocus
                    placeholder={t('churchNamePh')}
                    value={config.nombre_iglesia}
                    onChange={e => f('nombre_iglesia', e.target.value)} />
                </Field>
                <Field label={t('pastorLabel')}>
                  <input name="pastor_nombre" style={inputStyle}
                    placeholder={t('pastorPh')}
                    value={config.pastor_nombre}
                    onChange={e => f('pastor_nombre', e.target.value)} />
                </Field>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12 }}>
                  <Field label={t('phoneLabel')}>
                    <input name="telefono_iglesia" style={inputStyle} type="tel"
                      placeholder="11 1234-5678"
                      value={config.telefono_iglesia}
                      onChange={e => f('telefono_iglesia', e.target.value)} />
                  </Field>
                  <Field label={t('churchEmailLabel')}>
                    <input name="email_iglesia" style={inputStyle} type="email"
                      placeholder="contacto@iglesia.com"
                      value={config.email_iglesia}
                      onChange={e => f('email_iglesia', e.target.value)} />
                  </Field>
                </div>
                <Field label={t('addressLabel')}>
                  <input name="direccion" style={inputStyle}
                    placeholder={t('addressPh')}
                    value={config.direccion}
                    onChange={e => f('direccion', e.target.value)} />
                </Field>
              </div>
            )}

            {/* ── PASO 2: Tu rol ──────────────────────────────── */}
            {paso === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                  {t('enfoqueIntro')}
                </p>
                {[
                  { id: 'SECRETARIA', icon: '📋', titleKey: 'enfoqueSecretaria', descKey: 'enfoqueSecretariaDesc' },
                  { id: 'PASTOR',     icon: '🕊️', titleKey: 'enfoquePastor',     descKey: 'enfoquePastorDesc' },
                  { id: 'LIDER',      icon: '👥', titleKey: 'enfoqueLider',      descKey: 'enfoqueLiderDesc' },
                ].filter(opt => ENFOQUES.includes(opt.id)).map(opt => {
                  const selected = enfoque === opt.id
                  return (
                    <button key={opt.id} type="button" onClick={() => setEnfoqueState(opt.id)} style={{
                      textAlign: 'left', padding: '14px 16px', borderRadius: 12, cursor: 'pointer',
                      display: 'flex', gap: 12, alignItems: 'flex-start',
                      background: selected ? 'color-mix(in srgb, var(--primary) 20%, transparent)' : 'color-mix(in srgb, #fff 4%, transparent)',
                      border: selected ? '1px solid color-mix(in srgb, var(--primary) 75%, transparent)' : '1px solid color-mix(in srgb, #fff 8%, transparent)',
                      color: 'white',
                    }}>
                      <span style={{ fontSize: 22, lineHeight: 1 }} aria-hidden="true">{opt.icon}</span>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 3, color: selected ? '#fff' : 'rgba(255,255,255,0.9)' }}>{t(opt.titleKey)}</div>
                        <div style={{ fontSize: 12, color: selected ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.45)', lineHeight: 1.5 }}>{t(opt.descKey)}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {/* ── PASO 3: Facturación ─────────────────────────── */}
            {paso === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{
                  padding: '14px 16px', borderRadius: 12,
                  background: 'color-mix(in srgb, var(--primary) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--primary) 30%, transparent)',
                }}>
                  <div style={{ color: '#93C5FD', fontWeight: 800, fontSize: 14, marginBottom: 4 }}>
                    {t('trialActive').replace('{days}', String(billing?.diasTrial ?? 30))}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, lineHeight: 1.5 }}>
                    {t('trialDesc').replace('{plan}', String(billing?.efectivePlan || user?.plan || 'PRO'))}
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
                          background: selected ? 'rgba(124,58,237,0.20)' : 'rgba(255,255,255,0.04)',
                          border: selected ? '1px solid rgba(167,139,250,0.75)' : '1px solid rgba(255,255,255,0.08)',
                          color: 'white',
                          cursor: 'pointer',
                        }}>
                        <div style={{ fontSize: 12, color: selected ? '#C4B5FD' : 'rgba(255,255,255,0.45)', fontWeight: 800 }}>
                          {plan.label}
                        </div>
                        <div style={{ fontSize: 18, fontWeight: 900, marginTop: 6 }}>
                          {plan.free ? t('freePlan') : `${plan.currency} ${plan.precio}`}
                        </div>
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 6, lineHeight: 1.4 }}>
                          {t('planLine').replace('{personas}', String(plan.personas ?? 0)).replace('{whatsapp}', String(plan.includedWhatsApp || 0))}
                        </div>
                        <div style={{ fontSize: 11, color: selected ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.42)', marginTop: 8, lineHeight: 1.5 }}>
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
                  {requiresBillingConfirmation ? t('billingPaidNote') : t('billingFreeNote')}
                </div>

                {requiresBillingConfirmation ? (
                  <label style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '14px',
                    borderRadius: 12,
                    background: String(config.onboarding_billing_confirmed || '0') === '1'
                      ? 'rgba(22,163,74,0.12)'
                      : 'rgba(255,255,255,0.04)',
                    border: String(config.onboarding_billing_confirmed || '0') === '1'
                      ? '1px solid rgba(22,163,74,0.3)'
                      : '1px solid rgba(255,255,255,0.08)',
                    cursor: 'pointer',
                  }}>
                    <input
                      type="checkbox"
                      checked={String(config.onboarding_billing_confirmed || '0') === '1'}
                      onChange={e => f('onboarding_billing_confirmed', e.target.checked ? '1' : '0')}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <div style={{ color: 'white', fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
                        {t('billingConfirmTitle')}
                      </div>
                      <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, lineHeight: 1.5 }}>
                        {t('billingConfirmDesc')}
                      </div>
                    </div>
                  </label>
                ) : (
                  <div style={{
                    padding: '14px',
                    borderRadius: 12,
                    background: 'rgba(22,163,74,0.12)',
                    border: '1px solid rgba(22,163,74,0.3)',
                    color: 'rgba(255,255,255,0.78)',
                    fontSize: 12,
                    lineHeight: 1.6,
                  }}>
                    {t('billingFreeOk')}
                  </div>
                )}
              </div>
            )}

            {/* ── PASO 4: Apariencia ──────────────────────────── */}
            {paso === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <Field label={t('colorPrimary')}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {COLORES.map(c => (
                      <button key={c.val}
                        onClick={() => f('color_primario', c.val)}
                        aria-label={t(c.key)}
                        aria-pressed={config.color_primario === c.val}
                        style={{
                          width: 40, height: 40, borderRadius: 10,
                          background: c.val, border: 'none', cursor: 'pointer',
                          outline: config.color_primario === c.val
                            ? `3px solid white`
                            : '3px solid transparent',
                          outlineOffset: 2,
                          transition: 'outline 0.15s, transform 0.15s',
                          transform: config.color_primario === c.val ? 'scale(1.15)' : 'scale(1)',
                        }} title={t(c.key)} />
                    ))}
                    <input type="color" value={config.color_primario}
                      onChange={e => f('color_primario', e.target.value)}
                      aria-label={t('customColor')}
                      style={{ width: 40, height: 40, borderRadius: 10, border: 'none', cursor: 'pointer', padding: 0, background: 'none' }}
                      title={t('customColor')} />
                  </div>
                  <div style={{ marginTop: 10, padding: '10px 16px', borderRadius: 10, background: config.color_primario, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 18 }}><Icons.Dashboard /></span>
                    <div>
                      <div style={{ color: 'white', fontWeight: 700, fontSize: 14 }}>
                        {config.nombre_iglesia || t('previewChurch')}
                      </div>
                      <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>
                        {t('previewColor')}
                      </div>
                    </div>
                  </div>
                </Field>
                <Field label={t('logoUrlLabel')}>
                  <input name="logo_url" style={inputStyle}
                    placeholder={t('logoUrlPh')}
                    value={config.logo_url}
                    onChange={e => f('logo_url', e.target.value)} />
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', margin: '6px 0 0' }}>
                    {t('logoNote')}
                  </p>
                </Field>
                <Field label={t('websiteLabel')}>
                  <input name="sitio_web" style={inputStyle}
                    placeholder={t('websitePh')}
                    value={config.sitio_web}
                    onChange={e => f('sitio_web', e.target.value)} />
                </Field>
              </div>
            )}

            {/* ── PASO 5: Integraciones ───────────────────────── */}
            {paso === 4 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{
                  padding: '12px 14px', borderRadius: 10,
                  background: 'rgba(22,163,74,0.12)',
                  border: '1px solid rgba(22,163,74,0.2)',
                }}>
                  <div style={{ color: '#4ADE80', fontWeight: 700, fontSize: 13, marginBottom: 3 }}>
                    {t('integrationsEmailTitle')}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
                    {t('integrationsEmailFrom').replace('{email}', EMAILS.noreply)}
                  </div>
                </div>

                <div style={{
                  padding: '12px 14px', borderRadius: 10,
                  background: 'rgba(22,163,74,0.12)',
                  border: '1px solid rgba(22,163,74,0.2)',
                }}>
                  <div style={{ color: '#4ADE80', fontWeight: 700, fontSize: 13, marginBottom: 3 }}>
                    {t('integrationsWhatsappTitle')}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
                    {t('integrationsWhatsappDesc')}
                  </div>
                </div>

                <div style={{
                  padding: '12px 14px', borderRadius: 10,
                  background: 'color-mix(in srgb, var(--primary) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--primary) 28%, transparent)',
                }}>
                  <div style={{ color: '#60A5FA', fontWeight: 700, fontSize: 13, marginBottom: 3 }}>
                    <Icons.AI /> {t('integrationsIaTitle')}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
                    {t('integrationsIaDesc')}
                  </div>
                </div>

                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, lineHeight: 1.6, margin: '4px 0 0' }}>
                  {t('integrationsNote')}
                </p>
              </div>
            )}

            {/* ── PASO 6: Requisitos de discipulado ───────────── */}
            {paso === 5 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                  {t('discipuladoIntro')}
                </p>
                <EditorMateriales value={materiales} onChange={setMateriales}
                  texts={{ add: t('discipuladoAdd'), placeholder: t('discipuladoPh'), remove: t('discipuladoRemove') }} />
              </div>
            )}

            {/* ── PASO 7: Listo ───────────────────────────────── */}
            {paso === 6 && (
              <div style={{ textAlign: 'center', padding: '8px 0' }}>
                <div style={{ fontSize: 64, marginBottom: 16 }}><Icons.Premium /></div>
                <h3 style={{ color: 'white', fontSize: 20, fontWeight: 800, marginBottom: 10 }}>
                  {config.nombre_iglesia ? t('readyTitleChurch').replace('{iglesia}', config.nombre_iglesia) : t('readyTitleDefault')}
                </h3>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, lineHeight: 1.7, margin: '0 0 20px' }}>
                  {t('readyBody')}<br />
                  {t('readyBody2')}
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
                    {t('readyNext').split('{plan}')[0]}<strong style={{ color: 'white' }}>{planNombre}</strong>{t('readyNext').split('{plan}')[1]}
                  </div>
                )}
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 8, textAlign: 'left',
                  marginBottom: 8,
                }}>
                  {[
                    [Icons.Users, t('readyAddPeople'), '/personas'],
                    [Icons.Groups, t('readyCreateGroups'), '/grupos'],
                    [Icons.Attendance, t('readyRecordService'), '/asistencia'],
                    [Icons.Settings, t('readyMoreSettings'), '/configuracion'],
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
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}>
                      <span style={{ display: 'inline-flex', flexShrink: 0 }}><Icon size={18} color="#fff" aria-hidden="true" /></span> {label}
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
                padding: '10px 20px', borderRadius: 10, minHeight: 44, cursor: paso === 0 ? 'default' : 'pointer',
                background: 'transparent', border: '1px solid rgba(255,255,255,0.12)',
                color: paso === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.6)',
                fontSize: 14,
              }}>
              {t('back')}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              {paso < PASOS.length - 1 && (
                <button onClick={saltar} disabled={saving || loading}
                  style={{
                    padding: '10px 20px', borderRadius: 10, minHeight: 44, cursor: saving || loading ? 'default' : 'pointer',
                    background: 'transparent', border: '1px solid rgba(255,255,255,0.15)',
                    color: 'rgba(255,255,255,0.5)', fontSize: 13,
                    opacity: saving || loading ? 0.6 : 1,
                  }}>
                  {t('skip')}
                </button>
              )}

              {paso < PASOS.length - 1 ? (
                <button onClick={siguiente} disabled={saving || loading || (paso === 0 && !config.nombre_iglesia.trim())}
                  style={{
                    padding: '10px 24px', borderRadius: 10, minHeight: 44, cursor: saving || loading ? 'default' : 'pointer',
                    background: config.color_primario, border: 'none',
                    color: 'white', fontSize: 14, fontWeight: 700,
                    opacity: saving || loading || (paso === 0 && !config.nombre_iglesia.trim()) ? 0.6 : 1,
                    transition: 'opacity 0.15s',
                  }}>
                  {saving ? t('saving') : t('next')}
                </button>
              ) : (
                <button onClick={completar} disabled={saving || loading}
                  style={{
                    padding: '12px 28px', borderRadius: 10, minHeight: 44, cursor: saving || loading ? 'default' : 'pointer',
                    background: `linear-gradient(135deg, ${config.color_primario}, var(--primary))`,
                    border: 'none', color: 'white', fontSize: 15, fontWeight: 800,
                    opacity: saving || loading ? 0.6 : 1,
                  }}>
                  {saving ? t('saving') : shouldRouteToBilling ? t('continueBilling') : t('start')}
                </button>
              )}
            </div>
          </div>
        </div>

        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 11, marginTop: 16 }}>
          {t('footerNote')}
        </p>
      </div>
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
  const fieldId = useId()
  return (
    <div>
      <label htmlFor={`field-${fieldId}`} style={{
        display: 'block', fontSize: 11, fontWeight: 700,
        textTransform: 'uppercase', letterSpacing: 0.5,
        color: 'rgba(255,255,255,0.4)', marginBottom: 6,
      }}>
        {label}{required && <span style={{ color: '#EF4444', marginLeft: 3 }}>*</span>}
      </label>
      {cloneElement(children, { id: `field-${fieldId}` })}
    </div>
  )
}
