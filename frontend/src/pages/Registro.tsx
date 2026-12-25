import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { apiFetch, getApiUrl, getStoredContext, syncContextFromUser, setAuthToken, setRefreshToken, User } from '../services/api.ts'
import { toast } from '../components/Toast.jsx'
import EmailVerificacion from '../components/EmailVerificacion.jsx'
import { TokenIglesiaInput } from '../components/TokenIglesia.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { authCopy } from '../utils/i18n-auth.js'
import { COMMERCIAL_PLAN_ORDER, getCommercialPlanUi, normalizeCommercialPlan } from '../lib/commercialPlans.ts'

type LangKey = 'es' | 'pt' | 'en'

interface RegForm {
  nombre: string
  apellido: string
  email: string
  confirmarEmail: string
  password: string
  confirmar: string
  iglesiaToken: string
  nombreIglesia: string
}

interface PlanUi {
  key: string
  featured: boolean
  free: boolean
  audience: string
  personas: number
  includedWhatsApp: number
  includedSms: number
  currency: string
  price: number | null
  label: string
  description: string
  badge: string
  features: string[]
}

interface RegistroPlan {
  id: string
  free?: boolean
  precio?: number
  currency?: string
  label?: string
  description?: string
  audience?: string
  personas?: number
  includedWhatsApp?: number
  includedSms?: number
  featured?: boolean
  [key: string]: unknown
}

interface ThemeColors {
  text: string
  textSecondary: string
  muted: string
  primary: string
  primaryFill: string
  gradient: string
  background: string
  border: string
}

const API_BASE = getApiUrl()
const COUNTRIES: { code: string; label: string; currency: string; lang: string }[] = [
  { code:'AR', label:'Argentina', currency:'ARS', lang:'es' },
  { code:'BR', label:'Brasil', currency:'BRL', lang:'pt' },
  { code:'CL', label:'Chile', currency:'CLP', lang:'es' },
  { code:'CO', label:'Colombia', currency:'COP', lang:'es' },
  { code:'MX', label:'Mexico', currency:'MXN', lang:'es' },
  { code:'PE', label:'Peru', currency:'PEN', lang:'es' },
  { code:'UY', label:'Uruguay', currency:'UYU', lang:'es' },
  { code:'US', label:'United States', currency:'USD', lang:'en' },
]
const LANGS: { code: string; label: string }[] = [
  { code:'es', label:'Español' },
  { code:'pt', label:'Português' },
  { code:'en', label:'English' },
]

function normalizePlanInput(raw = '') {
  return normalizeCommercialPlan(raw)
}

const REG_I18N: Record<LangKey, Record<string, any>> = {
  es: {
    steps:['Plan', 'Cuenta', 'Verificar', 'Listo'],
    oauthOk:'Cuenta creada correctamente', oauthMissing:'OAuth no configurado para este dominio', oauthError:'No pudimos completar el acceso con este proveedor. Intentá nuevamente o usá email.', oauthExpired:'La sesión OAuth expiró en el navegador. Volvé a tocar Google o Apple.', oauthNoToken:'El proveedor no devolvió token. Revisá la configuración OAuth del dominio.',
    passwordMismatch:'Las contraseñas no coinciden', passwordMin:'Mínimo 8 caracteres',
    createError:'Error al crear la cuenta', choosePlanToast:'Elegí un plan para continuar',
    stepCounter:'Paso 1 de 4', choosePlan:'Elegí tu plan',
    chooseSub:'Compará los precios y elegí con qué plan empezar. Free cuesta 0; los planes pagos incluyen 30 días de prueba. Antes de cobrarte vas a ver el monto y las condiciones.',
    loadingPrices:'Cargando precios actuales…', pricesUnavailable:'No pudimos cargar los precios actuales. No continúes hasta poder revisar el costo del plan.',
    retryPrices:'Reintentar', loadingPrice:'Cargando…', priceUnavailable:'No disponible',
    country:'País', currency:'Divisa', language:'Idioma', invitation:'Invitación',
    popular:'Más popular', selected:'OK Seleccionado', perMonth:'/mes',
    free14:'30 días gratis', free14Copy:'No se cobra nada hasta que termine el período de prueba. Cancelá cuando quieras.',
    continueWith:'Continuar con', aPlan:'un plan', already:'¿Ya tenés cuenta?', signIn:'Ingresar',
    selectedPlan:'Plan seleccionado', change:'Cambiar', quickSignup:'Registrate rápido con', emailOption:'o con email',
    firstName:'Nombre *', lastName:'Apellido', email:'Email *', confirmEmail:'Confirmá tu email *',
    confirmEmailPlaceholder:'Repetí tu email',
    confirmEmailHint:'Escribilo otra vez para comprobar que el código llegue a la dirección correcta.',
    emailMismatch:'Los emails no coinciden. Revisá ambas direcciones.',
    password:'Contraseña * (mín. 8)',
    churchName:'Nombre de la iglesia *', churchNamePh:'Ej.: Iglesia Bautista Central', churchNameLen:'El nombre de la iglesia debe tener entre 2 y 80 caracteres.',
    confirmPassword:'Confirmar contraseña *', churchCode:'Código de iglesia (opcional)',
    churchHelp:'Es opcional. Pegá el código que te compartió el pastor; si no lo tenés, podés unirte después desde Mi Perfil.',
    noCharge:'Sin cobro durante 30 días', afterTrial:'Después del período de prueba se cobra',
    invitationApplied:'Invitación aplicada', cancelBefore:'Cancelá antes si no querés continuar.',
    paymentBy:'El pago se gestiona por MercadoPago.', back:'← Volver', creating:'Creando...',
    createFree:'Crear cuenta gratis', acceptA:'Acepto los', terms:'Términos y Condiciones', privacyJoin:'la',
    privacy:'Política de Privacidad', cookies:'y la Política de Cookies de Church System.',
    orgNotice:'Church System es una herramienta tecnológica de gestión. La organización es responsable por los datos que carga, los permisos que asigna y las comunicaciones que envía.',
    accountCreated:'¡Cuenta creada!', verificationOk:'Verificación exitosa para', verificationSkipped:'Continuás sin verificar el email:', planActivated:'Plan {plan} activado',
    trialActivated:'30 días de prueba gratis', connected:'Conectado a {church}', yourChurch:'tu iglesia', enter:'Ingresar a Church System',
    footerTerms:'Términos', footerPrivacy:'Privacidad',
  },
  pt: {
    steps:['Plano', 'Conta', 'Verificar', 'Pronto'],
    oauthOk:'Conta criada com sucesso', oauthMissing:'OAuth não está configurado para este domínio', oauthError:'Não foi possível concluir o acesso com este provedor. Tente novamente ou use email.', oauthExpired:'A sessão OAuth expirou no navegador. Toque novamente em Google ou Apple.', oauthNoToken:'O provedor não devolveu token. Revise a configuração OAuth do domínio.',
    passwordMismatch:'As senhas não coincidem', passwordMin:'Mínimo de 8 caracteres',
    createError:'Erro ao criar a conta', choosePlanToast:'Escolha um plano para continuar',
    stepCounter:'Passo 1 de 4', choosePlan:'Escolha seu plano',
    chooseSub:'Compare os preços e escolha com qual plano começar. Free custa 0; os planos pagos incluem 30 dias de teste. Você verá o valor e as condições antes de qualquer cobrança.',
    loadingPrices:'Carregando preços atuais…', pricesUnavailable:'Não foi possível carregar os preços atuais. Aguarde para conferir o custo do plano antes de continuar.',
    retryPrices:'Tentar novamente', loadingPrice:'Carregando…', priceUnavailable:'Indisponível',
    country:'País', currency:'Moeda', language:'Idioma', invitation:'Convite',
    popular:'Mais popular', selected:'OK Selecionado', perMonth:'/mês',
    free14:'30 dias grátis', free14Copy:'Nada será cobrado até o fim do período de teste. Cancele quando quiser.',
    continueWith:'Continuar com', aPlan:'um plano', already:'Já tem conta?', signIn:'Entrar',
    selectedPlan:'Plano selecionado', change:'Alterar', quickSignup:'Cadastre-se rápido com', emailOption:'ou com email',
    firstName:'Nome *', lastName:'Sobrenome', email:'Email *', confirmEmail:'Confirme seu email *',
    confirmEmailPlaceholder:'Digite seu email novamente',
    confirmEmailHint:'Digite novamente para garantir que o código chegue ao endereço correto.',
    emailMismatch:'Os emails não coincidem. Confira os dois endereços.',
    password:'Senha * (mín. 8)',
    churchName:'Nome da igreja *', churchNamePh:'Ex.: Igreja Batista Central', churchNameLen:'O nome da igreja deve ter entre 2 e 80 caracteres.',
    confirmPassword:'Confirmar senha *', churchCode:'Código da igreja (opcional)',
    churchHelp:'Opcional. Cole o código enviado pelo pastor; se não tiver, você poderá se unir depois em Meu Perfil.',
    noCharge:'Sem cobrança por 30 días', afterTrial:'Depois do período de teste será cobrado',
    invitationApplied:'Convite aplicado', cancelBefore:'Cancele antes se não quiser continuar.',
    paymentBy:'O pagamento é gerenciado pelo MercadoPago.', back:'← Voltar', creating:'Criando...',
    createFree:'Criar conta grátis', acceptA:'Aceito os', terms:'Termos e Condições', privacyJoin:'a',
    privacy:'Política de Privacidade', cookies:'e a Política de Cookies do Church System.',
    orgNotice:'Church System é uma ferramenta tecnológica de gestão. A organização é responsável pelos dados que carrega, pelas permissões que atribui e pelas comunicações que envia.',
    accountCreated:'Conta criada!', verificationOk:'Verificação bem-sucedida para', verificationSkipped:'Você continua sem verificar o email:', planActivated:'Plano {plan} ativado',
    trialActivated:'30 dias de teste grátis', connected:'Conectado a {church}', yourChurch:'sua igreja', enter:'Entrar no Church System',
    footerTerms:'Termos', footerPrivacy:'Privacidade',
  },
  en: {
    steps:['Plan', 'Account', 'Verify', 'Done'],
    oauthOk:'Account created successfully', oauthMissing:'OAuth is not configured for this domain', oauthError:'We could not complete sign in with this provider. Try again or use email.', oauthExpired:'The OAuth session expired in the browser. Tap Google or Apple again.', oauthNoToken:'The provider did not return a token. Check the domain OAuth configuration.',
    passwordMismatch:'Passwords do not match', passwordMin:'Minimum 8 characters',
    createError:'Error creating account', choosePlanToast:'Choose a plan to continue',
    stepCounter:'Step 1 of 4', choosePlan:'Choose your plan',
    chooseSub:'Compare prices and choose a starting plan. Free costs 0; paid plans include a 30-day trial. You will see the amount and terms before any charge.',
    loadingPrices:'Loading current prices…', pricesUnavailable:'We could not load current prices. Please wait until you can review the plan cost before continuing.',
    retryPrices:'Try again', loadingPrice:'Loading…', priceUnavailable:'Unavailable',
    country:'Country', currency:'Currency', language:'Language', invitation:'Invitation',
    popular:'Most popular', selected:'OK Selected', perMonth:'/mo',
    free14:'30 days free', free14Copy:'Nothing is charged until the trial period ends. Cancel anytime.',
    continueWith:'Continue with', aPlan:'a plan', already:'Already have an account?', signIn:'Sign in',
    selectedPlan:'Selected plan', change:'Change', quickSignup:'Sign up quickly with', emailOption:'or with email',
    firstName:'First name *', lastName:'Last name', email:'Email *', confirmEmail:'Confirm your email *',
    confirmEmailPlaceholder:'Enter your email again',
    confirmEmailHint:'Enter it again so the verification code is sent to the right address.',
    emailMismatch:'The email addresses do not match. Check both entries.',
    password:'Password * (min. 8)',
    churchName:'Church name *', churchNamePh:'E.g.: Central Baptist Church', churchNameLen:'Church name must be between 2 and 80 characters.',
    confirmPassword:'Confirm password *', churchCode:'Church code (optional)',
    churchHelp:'Optional. Paste the code shared by your pastor; if you do not have it, you can join later from My Profile.',
    noCharge:'No charge for 30 days', afterTrial:'After the trial period you will be charged',
    invitationApplied:'Invitation applied', cancelBefore:'Cancel before then if you do not want to continue.',
    paymentBy:'Payment is handled by MercadoPago.', back:'← Back', creating:'Creating...',
    createFree:'Create free account', acceptA:'I accept the', terms:'Terms and Conditions', privacyJoin:'the',
    privacy:'Privacy Policy', cookies:'and Church System Cookie Policy.',
    orgNotice:'Church System is a technology management tool. The organization is responsible for the data it uploads, the permissions it assigns, and the communications it sends.',
    accountCreated:'Account created!', verificationOk:'Successful verification for', verificationSkipped:'You are continuing without verifying your email:', planActivated:'Plan {plan} activated',
    trialActivated:'30-day free trial', connected:'Connected to {church}', yourChurch:'your church', enter:'Enter Church System',
    footerTerms:'Terms', footerPrivacy:'Privacy',
  },
}

const DEFAULT_PLAN_KEYS = COMMERCIAL_PLAN_ORDER

// ── Estilos base (paleta viola, la misma que la landing) ─────────────────────
const c = {
  bg:     'radial-gradient(circle at 50% -20%, rgba(139,124,255,.15), transparent 38%), radial-gradient(circle at 12% 82%, rgba(90,58,239,.13), transparent 30%), linear-gradient(145deg, #0E0A1A 0%, #171127 55%, #0E0A1A 100%)',
  surf:   'linear-gradient(145deg, rgba(37,30,59,.85), rgba(14,10,26,.90))',
  border: 'rgba(255,255,255,.10)',
  input:  'rgba(23,17,39,.60)',
  text:   '#F9FAFB',
  text2:  '#D5D9E3',
  muted:  '#A6AFBF',
  pri:    '#8B7CFF',
  priL:   '#A78BFA',
  fill:   '#6D4AFF',
  grad:   'linear-gradient(135deg,#6D4AFF,#5A3AEF)',
  ok:     '#22c55e',
}

const inp: any = {
  width:'100%', minHeight:48, padding:'12px 14px', fontSize:16,
  background:c.input, border:`1px solid ${c.border}`,
  borderRadius:14, color:c.text, outline:'none',
  transition:'border-color .2s, box-shadow .2s', boxSizing:'border-box',
  fontFamily:'inherit',
}
const btnPri: any = {
  width:'100%', padding:'14px', fontSize:15, fontWeight:700,
  background:c.grad,
  color:'white', border:'none', borderRadius:12,
  cursor:'pointer', transition:'all .2s', letterSpacing:.3,
}
const label: any = {
  display:'block', fontSize:12, fontWeight:600, color:c.muted,
  marginBottom:6, letterSpacing:0,
}

// ── Check icon ─────────────────────────────────────────────────────────────────
const Check = ({ size = 14, color = 'currentColor', stroke = 3 }: { size?: number; color?: string; stroke?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{flexShrink:0}}><path d="M20 6L9 17l-5-5"/></svg>
)

// ── Stepper ───────────────────────────────────────────────────────────────────
const STEPS = ['Plan', 'Cuenta', 'Verificar', 'Listo']
function Stepper({ paso, labels=STEPS }: { paso: number; labels?: string[] }) {
  const isNarrow = typeof window !== 'undefined' && window.innerWidth < 520
  return (
    <div style={{display:'flex', alignItems:'center', gap:6, marginBottom:32}}>
      {labels.map((l, i) => {
        const done = paso > i, active = paso === i
        return (
          <div key={i} style={{display:'flex', alignItems:'center', flex: i<3?1:0, gap:6}}>
            <div style={{display:'flex', alignItems:'center', gap:6, flexShrink:0}}>
              <div style={{
                width:28, height:28, borderRadius:'50%', fontSize:12, fontWeight:700,
                display:'flex', alignItems:'center', justifyContent:'center',
                background: done||active ? c.fill : 'rgba(255,255,255,0.07)',
                color: done||active ? '#fff' : c.muted,
                boxShadow: active ? '0 0 0 4px rgba(139,124,255,.18)' : 'none',
                transition:'all .3s',
              }}>{done ? <Check size={13} color="#fff" stroke={3.5}/> : i+1}</div>
              <span style={{
                fontSize:12, fontWeight: active?700:500,
                color: done||active ? c.text : c.muted,
                whiteSpace:'nowrap',
                display: isNarrow ? 'none' : 'inline',
              }}>{l}</span>
            </div>
            {i < 3 && (
              <div style={{flex:1, height:2, borderRadius:2, minWidth:8,
                background: done ? c.fill : 'rgba(255,255,255,0.07)',
                transition:'background .3s',
              }}/>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Logo ──────────────────────────────────────────────────────────────────────
function Logo() {
  return (
    <div style={{display:'flex', alignItems:'center', gap:10, justifyContent:'center', marginBottom:8, '--primary-fill': c.fill} as any}>
      <BrandLogo size={40} textColor={c.text} subtitleColor={c.text2} />
    </div>
  )
}

// ── OAuth botones ─────────────────────────────────────────────────────────────
function OAuthButtons({ context = {} }: { context?: { plan?: string; country?: string; currency?: string; lang?: string; promo?: string } }) {
  const query = new URLSearchParams({
    plan: context.plan || 'FREE',
    country: context.country || 'AR',
    currency: context.currency || 'ARS',
    lang: context.lang || 'es',
    promo: context.promo || '',
  }).toString()
  return (
    <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
      <button onClick={()=>{ window.location.href=`${API_BASE}/oauth/google?${query}` }}
        style={{
          padding:'12px 10px', background:'rgba(255,255,255,.05)',
          border:`1.5px solid ${c.border}`, borderRadius:12,
          color:c.text, fontSize:14, fontWeight:600, cursor:'pointer',
          display:'flex', alignItems:'center', justifyContent:'center', gap:8,
          fontFamily:'inherit', transition:'all .2s',
        }}
        onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,.1)'}
        onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,.05)'}>
        <svg width="17" height="17" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Google
      </button>
      <button onClick={()=>{ window.location.href=`${API_BASE}/oauth/apple?${query}` }}
        style={{
          padding:'12px 10px', background:'rgba(255,255,255,.05)',
          border:`1.5px solid ${c.border}`, borderRadius:12,
          color:c.text, fontSize:14, fontWeight:600, cursor:'pointer',
          display:'flex', alignItems:'center', justifyContent:'center', gap:8,
          fontFamily:'inherit', transition:'all .2s',
        }}
        onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,.1)'}
        onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,.05)'}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zm-3.02-17c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
        </svg>
        Apple
      </button>
    </div>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────
export default function Registro() {
  const navigate     = useNavigate()
  const [searchParams] = useSearchParams()

  const [paso, setPaso]           = useState(0)
  const [planSel, setPlanSel]     = useState(normalizePlanInput(searchParams.get('plan') || '') || '')
  const storedContext = getStoredContext()
  const initialCountry = (searchParams.get('country') || storedContext.country || 'AR').toUpperCase()
  const initialCountryInfo = COUNTRIES.find(c => c.code === initialCountry) || COUNTRIES[0]
  const [country, setCountry]     = useState(initialCountryInfo.code)
  const [currency, setCurrency]   = useState((searchParams.get('currency') || storedContext.currency || initialCountryInfo.currency).toUpperCase())
  const [lang, setLang]           = useState<LangKey>(((searchParams.get('lang') || storedContext.lang || initialCountryInfo.lang) as string).slice(0, 2) as LangKey)
  const [promo, setPromo]         = useState((searchParams.get('promo') || storedContext.promo || '').toUpperCase())
  const [planPrices, setPlanPrices] = useState<Record<string, RegistroPlan>>({})
  const [planCatalog, setPlanCatalog] = useState<RegistroPlan[]>([])
  const [pricesLoading, setPricesLoading] = useState(true)
  const [pricesError, setPricesError] = useState('')
  const [pricesAttempt, setPricesAttempt] = useState(0)
  const [loading, setLoading]     = useState(false)
  const [emailReg, setEmailReg]   = useState('')
  const [nombreReg, setNombreReg] = useState('')
  const [codigoVerificacionDev, setCodigoVerificacionDev] = useState('')
  const [emailDeliveryFailed, setEmailDeliveryFailed] = useState(false)
  const [verificacionOmitida, setVerificacionOmitida] = useState(false)
  const [iglesiaJoin, setIglesiaJoin] = useState<{ iglesia?: { nombre?: string }; token?: string } | null>(null)
  const [showPass, setShowPass]   = useState(false)
  const [showPass2, setShowPass2] = useState(false)
  const [aceptoTerminos, setAceptoTerminos] = useState(false)
  const [form, setForm]           = useState<RegForm>({ nombre:'', apellido:'', email:'', confirmarEmail:'', password:'', confirmar:'', iglesiaToken:'', nombreIglesia:'' })
  const f = (k: keyof RegForm, v: string) => setForm(p=>({...p,[k]:v}))
  const emailDoesNotMatch = Boolean(form.confirmarEmail) &&
    form.email.trim().toLowerCase() !== form.confirmarEmail.trim().toLowerCase()
  const inviteTokenParam = searchParams.get('invite') || ''
  const [inviteInfo, setInviteInfo] = useState<any>(null)
  useEffect(() => {
    if (!inviteTokenParam) return
    apiFetch(`/invitaciones/verificar/${inviteTokenParam}`, { skipAuthRedirect: true })
      .then(r => { setInviteInfo(r); setForm(p => ({ ...p, email: p.email || (r as any).email || '' })) })
      .catch(() => {})
  }, [inviteTokenParam])

  function clearOAuthParams() {
    const next = new URLSearchParams(searchParams)
    next.delete('oauth')
    next.delete('error')
    next.delete('setup')
    next.delete('bridge')
    const query = next.toString()
    navigate({ pathname: '/app/registro', search: query ? `?${query}` : '' }, { replace: true })
  }

  async function touchSesion() {
    try { await apiFetch('/sesiones/touch', { method: 'POST' }) } catch {}
  }

  // Si vuelve de OAuth, la sesión se recupera desde cookie refresh HttpOnly.
  useEffect(() => {
    async function handleOAuthReturn() {
      const msg = REG_I18N[lang] || REG_I18N.es
      const oauth = searchParams.get('oauth')
      const error = searchParams.get('error')
      if (oauth === '1') {
        const bridge = String(searchParams.get('bridge') || '').trim()
        try {
          let res: { token: string; refreshToken: string; user: User }
          try {
            res = await apiFetch('/auth/refresh', { method: 'POST', skipAuthRedirect: true }) as { token: string; refreshToken: string; user: User }
          } catch (refreshErr) {
            if (!bridge) throw refreshErr
            res = await apiFetch('/auth/oauth-bridge', {
              method: 'POST',
              skipAuthRedirect: true,
              body: JSON.stringify({ bridge }),
            }) as { token: string; refreshToken: string; user: User }
          }
          setAuthToken(res.token); setRefreshToken(res.refreshToken)
          localStorage.setItem('user', JSON.stringify(res.user))
          syncContextFromUser(res.user)
          localStorage.setItem('church_force_setup', '1')
          await touchSesion()
          toast.success(msg.oauthOk)
          navigate('/', { replace: true })
        } catch (err: any) {
          const oauthFallback = bridge ? msg.oauthExpired : msg.oauthError
          toast.error(bridge ? (err?.message || oauthFallback) : oauthFallback)
          clearOAuthParams()
        }
      } else if (error) {
        const oauthMessages: Record<string, string> = {
          oauth_not_configured: msg.oauthMissing,
          apple_not_configured: msg.oauthMissing,
          no_token: msg.oauthNoToken,
          no_code: msg.oauthError,
          oauth_failed: msg.oauthError,
          account_disabled: lang === 'pt'
            ? 'Conta desativada. Fale com o administrador.'
            : lang === 'en'
              ? 'Account disabled. Contact the administrator.'
              : 'Cuenta desactivada. Contactá al administrador.',
        }
        toast.error(oauthMessages[error] || msg.oauthError)
        clearOAuthParams()
      }
    }
    handleOAuthReturn()
  }, [searchParams, navigate, lang])

  useEffect(() => {
    const selected = COUNTRIES.find(c => c.code === country) || COUNTRIES[0]
    if (selected.currency !== currency) setCurrency(selected.currency)
    if (!searchParams.get('lang')) setLang(selected.lang as LangKey)
    localStorage.setItem('church_country', selected.code)
    localStorage.setItem('church_currency', selected.currency)
    localStorage.setItem('church_lang', searchParams.get('lang') || selected.lang)
  }, [country])

  useEffect(() => {
    localStorage.setItem('church_lang', lang)
    localStorage.setItem('church_currency', currency)
    if (promo) localStorage.setItem('church_promo', promo)
  }, [lang, currency, promo])

  useEffect(() => {
    let active = true
    let retryTimer: ReturnType<typeof setTimeout> | null = null
    setPricesLoading(true)
    setPricesError('')
    setPlanPrices({})
    setPlanCatalog([])
    const loadPrices = async () => {
      // Reintentos automáticos: 304/caché o red intermitente no deben bloquear el registro.
      for (let attempt = 0; attempt < 3; attempt++) {
        if (!active) return
        if (attempt > 0) {
          await new Promise(resolve => { retryTimer = setTimeout(resolve, 400 * 2 ** (attempt - 1)) })
          if (!active) return
        }
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 10000)
        try {
          const list = await apiFetch(`/mp/planes?country=${country}&lang=${lang}&_=${Date.now()}`, {
            skipAuthRedirect: true,
            cache: 'no-store',
            signal: controller.signal,
          }) as RegistroPlan[]
          if (!Array.isArray(list) || list.length === 0) throw new Error('Empty plan catalog')
          if (list.some(plan => !plan.free && (
            plan.precio == null || !Number.isFinite(Number(plan.precio)) || Number(plan.precio) <= 0
          ))) {
            throw new Error('Plan catalog contains a paid plan without a price')
          }
          const prices = Object.fromEntries(list.map(p => [String(p.id || '').toUpperCase(), p]))
          if (!active) return
          setPlanPrices(prices)
          setPlanCatalog(list)
          setPricesLoading(false)
          return
        } catch {
          // siguiente intento
        } finally {
          clearTimeout(timeoutId)
        }
      }
      if (!active) return
      setPlanPrices({})
      setPlanCatalog([])
      setPricesError((REG_I18N[lang] || REG_I18N.es).pricesUnavailable)
      setPricesLoading(false)
    }
    loadPrices()
    return () => {
      active = false
      if (retryTimer) clearTimeout(retryTimer)
    }
  }, [country, lang, pricesAttempt])

  async function handleRegistro(e: React.FormEvent) {
    e.preventDefault()
    const msg = REG_I18N[lang] || REG_I18N.es
    if (form.password !== form.confirmar) { toast.error(msg.passwordMismatch); return }
    if (form.password.length < 8) { toast.error(msg.passwordMin); return }
    const email = form.email.trim().toLowerCase()
    if (email !== form.confirmarEmail.trim().toLowerCase()) {
      toast.error(msg.emailMismatch)
      return
    }
    if (!form.iglesiaToken && !inviteTokenParam) {
      const n = form.nombreIglesia.trim()
      if (n.length < 2 || n.length > 80) { toast.error(msg.churchNameLen); return }
    }
    setLoading(true)
    try {
      const res = await apiFetch('/registro/crear', { method:'POST', body:JSON.stringify({
        nombre: form.nombre,
        apellido: form.apellido,
        email,
        password: form.password,
        plan: planSel || 'PRO',
        country,
        currency,
        lang,
        promo: promo || undefined,
        iglesiaToken: form.iglesiaToken || undefined,
        inviteToken: inviteTokenParam || undefined,
        nombreIglesia: (form.iglesiaToken || inviteTokenParam) ? undefined : form.nombreIglesia.trim(),
      })})
      if ((res as any)?.token) {
        setAuthToken((res as any).token); setRefreshToken((res as any).refreshToken)
        localStorage.setItem('user', JSON.stringify((res as any).user))
        if ((res as any).user) syncContextFromUser((res as any).user)
      }
      setEmailReg(email)
      setNombreReg(form.nombre)
      setCodigoVerificacionDev(String((res as any)?.codigoVerificacionDev || ''))
      setEmailDeliveryFailed((res as any)?.verificationEmailSent === false)
      setVerificacionOmitida(false)
      setPaso(2)
    } catch(e: any) { toast.error(e.message || msg.createError) }
    finally { setLoading(false) }
  }

  const availablePlans: PlanUi[] = DEFAULT_PLAN_KEYS
    .map(key => {
      const server = planPrices[key] || {}
      const ui = getCommercialPlanUi(key, lang)
      return {
        key,
        featured: !!server.featured || ui.badge === 'Más popular',
        free: server.free === undefined ? key === 'FREE' : !!server.free,
        audience: server.audience || ui.group,
        personas: Number(server.personas || 0),
        includedWhatsApp: Number(server.includedWhatsApp || 0),
        includedSms: Number(server.includedSms || 0),
        currency: server.currency || currency,
        price: server.precio == null ? null : Number(server.precio),
        label: server.label || ui.name,
        description: server.description || ui.description,
        badge: ui.badge || '',
        features: ui.features,
      }
    })
    .filter(plan => planCatalog.length === 0 || planCatalog.some(item => item.id === plan.key))

  const planActual = availablePlans.find(p=>p.key === planSel) || availablePlans.find(p => p.key === 'PRO') || availablePlans[0]
  const leadershipPlans = availablePlans.filter(plan => plan.audience === 'individual' || plan.audience === 'leadership')
  const churchPlans = availablePlans.filter(plan => plan.audience === 'church')
  const priceFor = (plan: PlanUi | undefined) => Number(plan?.price ?? 0).toLocaleString('es-AR')
  const currencyFor = (plan: PlanUi | undefined) => plan?.currency || currency
  const messages = REG_I18N[lang] || REG_I18N.es
  const t = (key: string) => messages[key] || REG_I18N.es[key] || key
  const planName = (plan: PlanUi | undefined) => plan?.label || getCommercialPlanUi(plan?.key || 'PRO', lang).name
  const planFeatures = (plan: PlanUi | undefined) => plan?.features || getCommercialPlanUi(plan?.key || 'PRO', lang).features
  const planDescription = (plan: PlanUi | undefined) => plan?.description || getCommercialPlanUi(plan?.key || 'PRO', lang).description
  const planBadge = (plan: PlanUi | undefined) => plan?.badge || ''
  const planIsPopular = (plan: PlanUi | undefined) => plan?.featured || planBadge(plan) === 'Más popular'
  const isFreePlan = planActual?.free || planActual?.key === 'FREE'

  // ── Card wrapper ──────────────────────────────────────────────────────────
  const cardW = paso===0 ? 920 : paso===1 ? 500 : 440
  return (
    <div style={{
      minHeight:'100vh', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center',
      background:c.bg, padding:'24px 16px', position:'relative', overflow:'hidden',
      fontFamily:"'Geist','Geist',sans-serif",
    }}>
      {/* Orbs */}
      <div style={{position:'fixed', width:520, height:520, borderRadius:'50%',
        background:c.pri, filter:'blur(130px)', opacity:.10, top:-160, right:-110, pointerEvents:'none'}}/>

      {/* Logo top */}
      <div style={{marginBottom:20}}><Logo/></div>

      <div style={{
        width:'100%', maxWidth:cardW,
        background:c.surf, backdropFilter:'blur(24px)',
        borderRadius:24, padding: paso===0 ? '24px 18px' : '28px 18px',
        border:`1px solid ${c.border}`,
        boxShadow:'0 30px 60px -12px rgba(0,0,0,0.6)',
        transition:'max-width .4s ease',
      }}>

        {/* Stepper (pasos 1-3) */}
        {paso > 0 && <Stepper paso={paso} labels={t('steps') as unknown as string[]}/>}

        {/* ══ PASO 0: ELEGIR PLAN ═════════════════════════════════════════════════ */}
        {paso === 0 && (
          <>
            <div style={{textAlign:'center', marginBottom:32}}>
              <div style={{fontSize:12, fontWeight:700, textTransform:'uppercase',
                letterSpacing:2, color:c.pri, marginBottom:8}}>{t('stepCounter')}</div>
              <h2 style={{fontFamily:"'Geist',sans-serif", fontSize:26, fontWeight:800,
                color:c.text, margin:'0 0 6px'}}>{t('choosePlan')}</h2>
              <p style={{fontSize:14, color:c.muted, lineHeight:1.6}}>{t('chooseSub')}</p>
            </div>

            {(pricesLoading || pricesError) && (
              <div
                role={pricesError ? 'alert' : 'status'}
                style={{
                  display:'flex', alignItems:'center', justifyContent:'space-between', gap:12,
                  flexWrap:'wrap', background:'rgba(255,255,255,.04)',
                  border:`1px solid ${pricesError ? 'rgba(248,113,113,.45)' : c.border}`,
                  borderRadius:12, padding:'12px 14px', marginBottom:18,
                  color:pricesError ? '#FCA5A5' : c.text2, fontSize:13,
                }}>
                <span>{pricesError || t('loadingPrices')}</span>
                {pricesError && (
                  <button type="button" onClick={()=>setPricesAttempt(value=>value+1)}
                    style={{minHeight:40,padding:'8px 12px',border:`1px solid ${c.border}`,borderRadius:10,
                      background:'rgba(255,255,255,.06)',color:c.text,fontWeight:700,cursor:'pointer'}}>
                    {t('retryPrices')}
                  </button>
                )}
              </div>
            )}

            <div style={{
              display:'grid',
              gridTemplateColumns:'repeat(auto-fit, minmax(140px, 1fr))',
              gap:12,
              marginBottom:22,
              background:'rgba(23,17,39,.55)',
              border:`1px solid ${c.border}`,
              borderRadius:14,
              padding:14,
            }}>
              <div>
                <label htmlFor="registro-country" style={label}>{t('country')}</label>
                <select id="registro-country" value={country} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>setCountry(e.target.value)} style={inp}>
                  {COUNTRIES.map(item => (
                    <option key={item.code} value={item.code}>{item.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="registro-currency" style={label}>{t('currency')}</label>
                <input id="registro-currency" value={currency} readOnly style={{...inp, opacity:.8}} />
              </div>
              <div>
                <label htmlFor="registro-language" style={label}>{t('language')}</label>
                <select id="registro-language" value={lang} onChange={(e: React.ChangeEvent<HTMLSelectElement>)=>setLang(e.target.value as LangKey)} style={inp}>
                  {LANGS.map(item => (
                    <option key={item.code} value={item.code}>{item.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={label}>{t('invitation')}</label>
                <input value={promo} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>setPromo(e.target.value.toUpperCase())} placeholder="15OFF" style={{...inp, textTransform:'uppercase'}} />
              </div>
            </div>

            {[{  // eslint-disable-line no-lone-blocks
              key: 'leadership',
              title: lang === 'pt' ? 'Planos para líderes' : lang === 'en' ? 'Plans for leaders' : 'Planes para líderes',
              subtitle: lang === 'pt' ? 'Ideal para acompanhar pessoas, grupos e check-ins sem complexidade.' : lang === 'en' ? 'Ideal for people, groups, and check-ins without heavy setup.' : 'Ideal para acompañar personas, grupos y check-ins sin complejidad.',
              plans: leadershipPlans,
            }, {
              key: 'church',
              title: lang === 'pt' ? 'Planos para igrejas' : lang === 'en' ? 'Plans for churches' : 'Planes para iglesias',
              subtitle: lang === 'pt' ? 'Pensado para congregações com operação semanal, comunicações e equipe.' : lang === 'en' ? 'Built for congregations with weekly operations, communications, and teams.' : 'Pensado para congregaciones con operación semanal, comunicaciones y equipo.',
              plans: churchPlans,
            }].map(section => (
              <div key={section.key} style={{ marginBottom: 22 }}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase', color: c.priL }}>
                    {section.title}
                  </div>
                  <div style={{ fontSize: 12, color: c.muted, marginTop: 4 }}>{section.subtitle}</div>
                </div>
                <div style={{
                  display:'grid',
                  gridTemplateColumns:'repeat(auto-fit, minmax(170px, 1fr))',
                  gap:12,
                  marginBottom:10,
                }}>
                  {section.plans.map(plan => {
                    const sel = planSel === plan.key
                    return (
                      <button key={plan.key}
                        type="button"
                        role="button"
                        tabIndex={0}
                        onClick={()=>setPlanSel(plan.key)}
                        onKeyDown={(e: React.KeyboardEvent) => {
                          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPlanSel(plan.key) }
                        }}
                        style={{
                          border:`2px solid ${sel ? c.pri : planIsPopular(plan) ? 'rgba(139,124,255,.35)' : c.border}`,
                          borderRadius:16, padding:'20px 16px', cursor:'pointer',
                          background: sel ? 'rgba(139,124,255,.13)' : planIsPopular(plan) ? 'rgba(139,124,255,.06)' : 'rgba(255,255,255,.02)',
                          position:'relative', transition:'all .2s',
                        }}>
                        {planIsPopular(plan) && !sel && (
                          <div style={{
                            position:'absolute', top:-11, left:'50%', transform:'translateX(-50%)',
                            background:c.grad,
                            color:'white', fontSize:11, fontWeight:700,
                            padding:'2px 10px', borderRadius:100, whiteSpace:'nowrap',
                          }}>{planBadge(plan) || t('popular')}</div>
                        )}
                        {sel && (
                          <div style={{
                            position:'absolute', top:-11, left:'50%', transform:'translateX(-50%)',
                            background:c.grad,
                            color:'white', fontSize:11, fontWeight:700,
                            padding:'2px 10px', borderRadius:100,
                          }}>{t('selected')}</div>
                        )}
                        <div style={{fontFamily:"'Geist',sans-serif", fontSize:15, fontWeight:800,
                          color: sel ? c.priL : c.text, marginBottom:4}}>{planName(plan)}</div>
                        <div style={{
                          fontFamily:"'Geist',sans-serif", fontSize:26, fontWeight:800,
                          color: sel ? c.pri : c.text2, marginBottom:4,
                        }}>
                          {plan.free
                            ? '0'
                            : plan.price === null
                              ? (pricesLoading ? t('loadingPrice') : t('priceUnavailable'))
                              : `${currencyFor(plan)} ${priceFor(plan)}`}
                          <span style={{fontSize:12, fontWeight:400, color:c.muted}}>{plan.free || plan.price === null ? '' : t('perMonth')}</span>
                        </div>
                        <div style={{fontSize:11, color:c.muted, marginBottom:12}}>{planDescription(plan)}</div>
                        <ul style={{listStyle:'none', padding:0, margin:0, display:'flex', flexDirection:'column', gap:5}}>
                          {planFeatures(plan).map(f => (
                            <li key={f} style={{fontSize:12, color: sel ? c.text2 : c.muted,
                              display:'flex', alignItems:'flex-start', gap:6}}>
                              <span style={{marginTop:2, display:'inline-flex'}}><Check size={12} color={sel ? c.priL : 'rgba(255,255,255,.30)'} stroke={3}/></span>
                              {f}
                            </li>
                          ))}
                        </ul>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}

            {!pricesLoading && !pricesError && (
              <>
                {/* Info 30 días */}
                <div style={{
                  background:'rgba(139,124,255,.08)',
                  border:'1px solid rgba(139,124,255,.22)',
                  borderRadius:12, padding:'12px 16px', marginBottom:24,
                  display:'flex', alignItems:'flex-start', gap:10, fontSize:13,
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={c.priL} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{flexShrink:0, marginTop:1}}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
                  <div>
                    <strong style={{color:c.priL}}>
                      {isFreePlan
                        ? (lang === 'pt' ? 'Sem cobrança inicial' : lang === 'en' ? 'No upfront charge' : 'Sin cobro inicial')
                        : t('free14')}
                    </strong>
                    <span style={{color:c.muted}}>
                      {'. '}{isFreePlan
                        ? (lang === 'pt'
                            ? 'Perfeito para experimentar o sistema, com branding Church System e limites claros para fazer upgrade.'
                            : lang === 'en'
                              ? 'Perfect to try the system, with Church System branding and clear upgrade limits.'
                              : 'Perfecto para probar el sistema, con branding Church System y límites claros para subir de plan.')
                        : t('free14Copy')}
                    </span>
                  </div>
                </div>
              </>
            )}

            <button
              onClick={()=>{
                if (!planSel) { toast.error(t('choosePlanToast')); return }
                if (pricesLoading || pricesError) return
                setPaso(1)
              }}
              disabled={!planSel || pricesLoading || !!pricesError}
              style={{...btnPri, opacity: planSel && !pricesLoading && !pricesError ? 1 : .5}}>
              {t('continueWith')} {planSel ? planName(planActual) : t('aPlan')}
            </button>

            <p style={{textAlign:'center', fontSize:13, color:c.muted, marginTop:16}}>
              {t('already')}{' '}
              <a href="login" style={{color:c.pri, fontWeight:600, textDecoration:'none'}}>{authCopy(lang).register.signIn}</a>
            </p>
          </>
        )}

        {/* ══ PASO 1: CREAR CUENTA ════════════════════════════════════════════════ */}
        {paso === 1 && (
          <>
            {inviteInfo && (
              <div style={{ background:'rgba(139,124,255,.10)', border:'1px solid rgba(139,124,255,.28)', borderRadius:12, padding:'10px 14px', marginBottom:16, fontSize:13 }}>
                {lang === 'pt' ? `Você foi convidado para ${(inviteInfo as any).iglesiaNombre}. Sua conta será vinculada a essa igreja.` : lang === 'en' ? `You were invited to ${(inviteInfo as any).iglesiaNombre}. Your account will be linked to that church.` : `Fuiste invitado a ${(inviteInfo as any).iglesiaNombre}. Tu cuenta se vinculará a esa iglesia.`}
              </div>
            )}
            {/* Plan badge */}
            <div style={{
              display:'flex', alignItems:'center', justifyContent:'space-between',
              background:'rgba(139,124,255,.10)', border:'1px solid rgba(139,124,255,.22)',
              borderRadius:12, padding:'10px 14px', marginBottom:24,
            }}>
              <div>
                <span style={{fontSize:12, color:c.muted}}>{t('selectedPlan')} · </span>
                <strong style={{fontSize:13, color:c.priL}}>{planName(planActual)}</strong>
                <span style={{fontSize:12, color:c.muted}}>
                  {' · '}
                  {isFreePlan ? (lang === 'pt' ? 'Gratis' : lang === 'en' ? 'Free' : 'Gratis') : `${currencyFor(planActual)} ${priceFor(planActual)}${t('perMonth')}`}
                </span>
              </div>
              <button onClick={()=>setPaso(0)}
                style={{background:'none', border:'none', cursor:'pointer',
                  fontSize:12, color:c.pri, fontWeight:600, padding:0}}>
                {t('change')}
              </button>
            </div>

            {/* OAuth */}
            <div style={{marginBottom:20}}>
              <p style={{fontSize:13, color:c.muted, marginBottom:12, textAlign:'center'}}>
                {t('quickSignup')}
              </p>
              <OAuthButtons context={{ plan: planSel || 'FREE', country, currency, lang, promo }}/>
            </div>

            {/* Divider */}
            <div style={{display:'flex', alignItems:'center', gap:12, margin:'20px 0'}}>
              <div style={{flex:1, height:1, background:'rgba(255,255,255,.07)'}}/>
              <span style={{fontSize:12, color:c.muted}}>{t('emailOption')}</span>
              <div style={{flex:1, height:1, background:'rgba(255,255,255,.07)'}}/>
            </div>

            {/* Form */}
            <form onSubmit={handleRegistro} autoComplete="on" style={{display:'flex', flexDirection:'column', gap:13}}>
              <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:12}}>
                <div>
                  <label htmlFor="registro-firstName" style={label}>{t('firstName')}</label>
                  <input
                    id="registro-firstName"
                    name="givenName"
                    autoComplete="given-name"
                    autoCapitalize="words"
                    enterKeyHint="next"
                    type="text" required value={form.nombre} placeholder="Juan"
                    style={inp} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>f('nombre',e.target.value)}
                    onFocus={e=>e.target.style.borderColor=c.pri}
                    onBlur={e=>e.target.style.borderColor=c.border}/>
                </div>
                <div>
                  <label htmlFor="registro-lastName" style={label}>{t('lastName')}</label>
                  <input
                    id="registro-lastName"
                    name="familyName"
                    autoComplete="family-name"
                    autoCapitalize="words"
                    enterKeyHint="next"
                    type="text" value={form.apellido} placeholder="Pérez"
                    style={inp} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>f('apellido',e.target.value)}
                    onFocus={e=>e.target.style.borderColor=c.pri}
                    onBlur={e=>e.target.style.borderColor=c.border}/>
                </div>
              </div>
              {!form.iglesiaToken && (
                <div>
                  <label htmlFor="registro-churchName" style={label}>{t('churchName')}</label>
                  <input
                    id="registro-churchName"
                    name="churchName"
                    autoComplete="organization"
                    autoCapitalize="words"
                    enterKeyHint="next"
                    type="text" required minLength={2} maxLength={80} value={form.nombreIglesia} placeholder={t('churchNamePh')}
                    style={inp} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>f('nombreIglesia',e.target.value)}
                    onFocus={e=>e.target.style.borderColor=c.pri}
                    onBlur={e=>e.target.style.borderColor=c.border}/>
                </div>
              )}
              <div>
                <label htmlFor="registro-email" style={label}>{t('email')}</label>
                <input
                  id="registro-email"
                  name="email"
                  autoComplete="email"
                  autoCorrect="off"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  type="email" required value={form.email} placeholder="vos@iglesia.com"
                  style={inp} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>f('email',e.target.value)}
                  onFocus={e=>e.target.style.borderColor=c.pri}
                  onBlur={e=>e.target.style.borderColor=c.border}/>
              </div>
              <div>
                <label htmlFor="registro-confirm-email" style={label}>{t('confirmEmail')}</label>
                <input
                  id="registro-confirm-email"
                  name="confirmEmail"
                  autoComplete="off"
                  autoCorrect="off"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  type="email" required value={form.confirmarEmail} placeholder={t('confirmEmailPlaceholder')}
                  style={{...inp, borderColor:emailDoesNotMatch?'#ef4444':c.border}}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>)=>f('confirmarEmail',e.target.value)}
                  onFocus={e=>e.target.style.borderColor=c.pri}
                  onBlur={e=>e.target.style.borderColor=emailDoesNotMatch?'#ef4444':c.border}/>
                <p style={{fontSize:11,color:c.muted,margin:'5px 0 0'}}>{t('confirmEmailHint')}</p>
                {emailDoesNotMatch &&
                  <p style={{fontSize:11,color:'#ef4444',margin:'4px 0 0'}}>{t('emailMismatch')}</p>}
              </div>
              <div>
                <label htmlFor="registro-password" style={label}>{t('password')}</label>
                <div style={{position:'relative'}}>
                  <input
                    id="registro-password"
                    name="password"
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    type={showPass?'text':'password'} required minLength={8}
                    value={form.password} placeholder="••••••••"
                    style={{...inp, paddingRight:40}} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>f('password',e.target.value)}
                    onFocus={e=>e.target.style.borderColor=c.pri}
                    onBlur={e=>e.target.style.borderColor=c.border}/>
                  <button type="button" onClick={()=>setShowPass(!showPass)} aria-label="Mostrar contraseña" aria-pressed={showPass}
                    style={{position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',
                      background:'none',border:'none',cursor:'pointer',color:c.muted,display:'flex',padding:4}}>
                    {showPass
                      ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="registro-confirmPassword" style={label}>{t('confirmPassword')}</label>
                <div style={{position:'relative'}}>
                  <input
                    id="registro-confirmPassword"
                    name="passwordConfirm"
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="done"
                    type={showPass2?'text':'password'} required
                    value={form.confirmar} placeholder="••••••••"
                    style={{...inp, paddingRight:40,
                      borderColor: form.confirmar && form.confirmar!==form.password ? '#ef4444' : c.border}}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>)=>f('confirmar',e.target.value)}
                    onFocus={e=>e.target.style.borderColor=c.pri}
                    onBlur={e=>e.target.style.borderColor= form.confirmar&&form.confirmar!==form.password?'#ef4444':c.border}/>
                  <button type="button" onClick={()=>setShowPass2(!showPass2)} aria-label="Mostrar contraseña" aria-pressed={showPass2}
                    style={{position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',
                      background:'none',border:'none',cursor:'pointer',color:c.muted,display:'flex',padding:4}}>
                    {showPass2
                      ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>}
                  </button>
                </div>
                {form.confirmar && form.confirmar!==form.password &&
                  <p style={{fontSize:11,color:'#ef4444',marginTop:4}}>{t('passwordMismatch')}</p>}
              </div>

              {/* Token iglesia */}
              <div style={{
                background:'rgba(139,124,255,.07)',
                border:`1px solid rgba(139,124,255,.16)`,
                borderRadius:12, padding:'14px 16px',
              }}>
                <TokenIglesiaInput
                  label={t('churchCode')}
                  onSuccess={(res: any)=>{ setIglesiaJoin(res); f('iglesiaToken', res?.token||'') }}
                />
                <p style={{fontSize:11,color:c.muted,marginTop:6}}>
                  {t('churchHelp')}
                </p>
              </div>

              {/* Info pago */}
              <div style={{
                background:'rgba(23,17,39,.6)', border:`1px solid ${c.border}`,
                borderRadius:12, padding:'14px 16px',
                display:'flex', gap:12, alignItems:'flex-start',
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                  stroke={c.priL} strokeWidth="2" style={{flexShrink:0, marginTop:1}}>
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
                  <line x1="1" y1="10" x2="23" y2="10"/>
                </svg>
                <div>
                  <p style={{fontSize:13, color:c.text2, margin:'0 0 4px', fontWeight:600}}>
                    {isFreePlan
                      ? (lang === 'pt' ? 'Ativação imediata sem cobrança' : lang === 'en' ? 'Immediate activation with no charge' : 'Activación inmediata sin cobro')
                      : t('noCharge')}
                  </p>
                  <p style={{fontSize:12, color:c.muted, margin:0, lineHeight:1.5}}>
                    {isFreePlan
                      ? (lang === 'pt'
                          ? 'Você começa com o plano Free e pode subir para um plano pago quando precisar de mais usuários, comunicações ou automações.'
                          : lang === 'en'
                            ? 'You start on the Free plan and can upgrade later when you need more users, communications, or automations.'
                            : 'Empezás con el plan Free y podés subir a un plan pago cuando necesites más usuarios, comunicaciones o automatizaciones.')
                      : <>{t('afterTrial')} <strong style={{color:c.text2}}>{currencyFor(planActual)} {priceFor(planActual)}{t('perMonth')}</strong>.</>}
                    {promo ? <span> {t('invitationApplied')}: <strong style={{color:c.text2}}>{promo}</strong>.</span> : null}
                    {!isFreePlan && <>{' '}{t('cancelBefore')} {' '}{t('paymentBy')}</>}
                  </p>
                </div>
              </div>

              {/* Checkbox legal (arriba de los botones: es lo que habilita el submit) */}
              <label style={{display:'flex', alignItems:'flex-start', gap:10, cursor:'pointer'}}>
                <input type="checkbox" checked={aceptoTerminos} onChange={e=>setAceptoTerminos(e.target.checked)}
                  style={{marginTop:2, accentColor:c.pri, flexShrink:0, width:16, height:16}}/>
                <span style={{fontSize:12, color:c.muted, lineHeight:1.5}}>
                  {t('acceptA')}{' '}
                  <a href="terminos" style={{color:c.pri, textDecoration:'none'}} target="_blank" rel="noopener noreferrer">{t('terms')}</a>,
                  {' '}{t('privacyJoin')}{' '}
                  <a href="privacidad" style={{color:c.pri, textDecoration:'none'}} target="_blank" rel="noopener noreferrer">{t('privacy')}</a>
                  {' '}{t('cookies')}
                </span>
              </label>

              <div style={{display:'flex', gap:10}}>
                <button type="button" onClick={()=>setPaso(0)}
                  style={{flex:1, padding:'13px', fontSize:14, fontWeight:600,
                    background:'rgba(255,255,255,.06)', color:c.text2,
                    border:`1px solid ${c.border}`, borderRadius:12, cursor:'pointer'}}>
                  {t('back')}
                </button>
                <button type="submit" disabled={loading||emailDoesNotMatch||(form.confirmar&&form.confirmar!==form.password)||!aceptoTerminos}
                  style={{...btnPri, flex:2, opacity:(loading||emailDoesNotMatch||!aceptoTerminos)?0.5:1}}>
                  {loading
                    ? t('creating')
                    : isFreePlan
                      ? (lang === 'pt' ? 'Criar conta Free' : lang === 'en' ? 'Create Free account' : 'Crear cuenta Free')
                      : t('createFree')}
                </button>
              </div>

              {/* Aviso organización */}
              <div style={{fontSize:11, color:c.muted, lineHeight:1.6, padding:'10px 12px',
                background:'rgba(255,255,255,0.03)', borderRadius:10, border:`1px solid ${c.border}`}}>
                {t('orgNotice')}
              </div>
            </form>
          </>
        )}

        {/* ══ PASO 2: VERIFICACIÓN EMAIL ═══════════════════════════════════════ */}
        {paso === 2 && (
          <EmailVerificacion
            email={emailReg}
            nombre={nombreReg}
            lang={lang}
            theme={{
              text:c.text,
              textSecondary:c.text2,
              muted:c.muted,
              primary:c.pri,
              primaryFill:c.fill,
              gradient:c.grad,
              background:'#171127',
              border:c.border,
            } as ThemeColors}
            initialDevCode={codigoVerificacionDev}
            initialRequestAlreadySent
            initialDeliveryFailed={emailDeliveryFailed}
            onVerificado={() => { setVerificacionOmitida(false); setPaso(3) }}
            onSaltar={() => { setVerificacionOmitida(true); setPaso(3) }}
          />
        )}

        {/* ══ PASO 3: LISTO ═══════════════════════════════════════════════════════ */}
        {paso === 3 && (
          <div style={{textAlign:'center', padding:'12px 0'}}>
            <div style={{
              width:80, height:80, borderRadius:24, margin:'0 auto 24px',
              background:c.grad,
              display:'flex', alignItems:'center', justifyContent:'center',
              boxShadow:'0 12px 30px rgba(109,74,255,.35)',
            }}><Check size={40} color="#fff" stroke={3}/></div>
            <h2 style={{fontFamily:"'Geist',sans-serif", fontSize:24, fontWeight:800,
              color:c.text, margin:'0 0 8px'}}>
              {t('accountCreated')}
            </h2>
            <p style={{fontSize:14, color:c.muted, margin:'0 0 6px', lineHeight:1.6}}>
              {t(verificacionOmitida ? 'verificationSkipped' : 'verificationOk')}<br/>
              <strong style={{color:c.text2}}>{emailReg}</strong>
            </p>
            <div style={{
              display:'flex', flexDirection:'column', gap:10, margin:'24px 0',
              background:'rgba(255,255,255,.03)', borderRadius:14, padding:'16px',
            }}>
              {[
                { text:t('planActivated').replace('{plan}', planName(planActual)), color:c.ok },
                { text:t('trialActivated'), color:c.priL },
                iglesiaJoin && { text:t('connected').replace('{church}', iglesiaJoin.iglesia?.nombre||t('yourChurch')), color:c.ok },
              ].filter(Boolean).map((item:any,i) => (
                <div key={i} style={{display:'flex', alignItems:'center', gap:10,
                  fontSize:13, color:c.text2, fontWeight:600}}>
                  <Check size={15} color={item.color} stroke={3}/>
                  {item.text}
                </div>
              ))}
            </div>
            <button onClick={() => {
              localStorage.setItem('church_force_setup', '1')
              navigate('/')
            }} style={btnPri}>
              {t('enter')}
            </button>
          </div>
        )}

      </div>

      {/* Footer links */}
      <div style={{display:'flex', gap:16, marginTop:20}}>
        {[`FAQ:/app/faq`,`${t('footerTerms')}:/app/terminos`,`${t('footerPrivacy')}:/app/privacidad`].map(x => {
          const [label, href] = x.split(':')
          return <a key={label} href={href} target="_blank" rel="noopener noreferrer"
            style={{fontSize:12, color:c.muted, textDecoration:'none'}}>{label}</a>
        })}
      </div>
    </div>
  )
}
