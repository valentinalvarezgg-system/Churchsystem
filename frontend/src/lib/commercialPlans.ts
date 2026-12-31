export type Role = 'PASTOR_GENERAL' | 'PASTOR_CULTO' | 'CONSOLIDACION' | 'STAFF' | 'LIDER' | 'GODMODE'

export const APP_ROLES: Role[] = ['PASTOR_GENERAL', 'PASTOR_CULTO', 'CONSOLIDACION', 'STAFF', 'LIDER']
export const MANAGEMENT_ROLES: Role[] = ['PASTOR_GENERAL', 'PASTOR_CULTO', 'CONSOLIDACION', 'STAFF']
export const ADMIN_ROLES: Role[] = ['PASTOR_GENERAL']
export const AUDIT_ROLES: Role[] = ['PASTOR_GENERAL', 'CONSOLIDACION']
export const INVENTORY_MANAGER_ROLES: Role[] = ['PASTOR_GENERAL', 'PASTOR_CULTO', 'STAFF']

export function canManageInventory(role: Role | string) {
  return INVENTORY_MANAGER_ROLES.includes(role as Role)
}

export type CommercialPlanKey = 'FREE' | 'STARTER' | 'PRO' | 'MAX' | 'CHURCH_100' | 'CHURCH_500' | 'CHURCH_1000'

export const COMMERCIAL_PLAN_ORDER: CommercialPlanKey[] = ['FREE', 'STARTER', 'PRO', 'MAX', 'CHURCH_100', 'CHURCH_500', 'CHURCH_1000']

export interface CommercialPlanUI {
  group: 'leadership' | 'church'
  name: string
  badge?: string
  description: Record<string, string>
  features: Record<string, string[]>
}

export const COMMERCIAL_TO_ACCESS: Record<string, CommercialPlanKey | string> = {
  FREE: 'STARTER',
  STARTER: 'STARTER',
  PRO: 'PRO',
  MAX: 'MAX',
  CHURCH_100: 'MAX',
  CHURCH_500: 'MAX',
  CHURCH_1000: 'MAX',
  LIDER: 'STARTER',
  CULTO: 'PRO',
  CONSOLIDACION: 'PRO',
  ADMINISTRACION: 'MAX',
  GENERAL: 'MAX',
  BASICO: 'STARTER',
  ESTANDAR: 'PRO',
}

export function normalizeCommercialPlan(plan = ''): CommercialPlanKey | string {
  const key = String(plan || '').trim().toUpperCase()
  if (COMMERCIAL_PLAN_ORDER.includes(key as CommercialPlanKey)) return key
  const aliases: Record<string, CommercialPlanKey | string> = {
    BASICO: 'STARTER',
    ESTANDAR: 'PRO',
    LIDER: 'STARTER',
    CULTO: 'PRO',
    CONSOLIDACION: 'PRO',
    ADMINISTRACION: 'MAX',
    GENERAL: 'MAX',
    CHURCH100: 'CHURCH_100',
    CHURCH500: 'CHURCH_500',
    CHURCH1000: 'CHURCH_1000',
  }
  return aliases[key] || (COMMERCIAL_PLAN_ORDER.includes(key.replace('+', '') as CommercialPlanKey) ? key.replace('+', '') : '')
}

export function resolveAccessTier(plan = 'STARTER'): CommercialPlanKey | string {
  const normalized = normalizeCommercialPlan(plan)
  const key = normalized || String(plan || 'STARTER').trim().toUpperCase()
  return COMMERCIAL_TO_ACCESS[key] || 'STARTER'
}

export interface CommercialPlanEntry extends CommercialPlanUI {
  key: CommercialPlanKey | string
}

export const COMMERCIAL_PLAN_UI: Record<CommercialPlanKey, CommercialPlanUI> = {
  FREE: {
    group: 'leadership',
    name: 'Free',
    badge: 'Probar',
    description: {
      es: 'Para probar Church System sin riesgo.',
      pt: 'Para testar o Church System sem risco.',
      en: 'To try Church System with no risk.',
    },
    features: {
      es: ['Hasta 50 personas', '1 administrador', 'Check-in básico', 'Branding Church System'],
      pt: ['Até 50 pessoas', '1 administrador', 'Check-in básico', 'Branding Church System'],
      en: ['Up to 50 people', '1 admin', 'Basic check-in', 'Church System branding'],
    },
  },
  STARTER: {
    group: 'leadership',
    name: 'Starter',
    description: {
      es: 'Base operativa para líderes y equipos pastorales.',
      pt: 'Base operacional para líderes e equipes pastorais.',
      en: 'Operational base for leaders and pastoral teams.',
    },
    features: {
      es: ['Dashboard', 'Personas y perfiles', 'Grupos', 'Check-in QR', '100 WhatsApp incluidos'],
      pt: ['Dashboard', 'Pessoas e perfis', 'Grupos', 'Check-in QR', '100 WhatsApp incluídos'],
      en: ['Dashboard', 'People profiles', 'Groups', 'QR check-in', '100 WhatsApp included'],
    },
  },
  PRO: {
    group: 'leadership',
    name: 'Pro',
    badge: 'Más popular',
    description: {
      es: 'Operación semanal completa para liderazgo activo.',
      pt: 'Operação semanal completa para liderança ativa.',
      en: 'Complete weekly operations for active leadership.',
    },
    features: {
      es: ['Todo Starter', 'Asistencia y cultos', 'Mensajes y alertas', 'Reportes', '400 WhatsApp incluidos'],
      pt: ['Tudo do Starter', 'Presença e cultos', 'Mensagens e alertas', 'Relatórios', '400 WhatsApp incluídos'],
      en: ['Everything in Starter', 'Attendance and services', 'Messaging and alerts', 'Reports', '400 WhatsApp included'],
    },
  },
  MAX: {
    group: 'leadership',
    name: 'Max',
    description: {
      es: 'Escala avanzada para liderazgo con automatización.',
      pt: 'Escala avançada para liderança com automação.',
      en: 'Advanced scale for leadership with automation.',
    },
    features: {
      es: ['Todo Pro', 'Permisos avanzados', 'Excel + IA', 'Asistente IA', '800 WhatsApp incluidos'],
      pt: ['Tudo do Pro', 'Permissões avançadas', 'Excel + IA', 'Assistente IA', '800 WhatsApp incluídos'],
      en: ['Everything in Pro', 'Advanced permissions', 'Excel + AI', 'AI assistant', '800 WhatsApp included'],
    },
  },
  CHURCH_100: {
    group: 'church',
    name: 'Church 100',
    description: {
      es: 'Iglesias pequeñas con operación y comunicación activa.',
      pt: 'Igrejas pequenas com operação e comunicação ativa.',
      en: 'Small churches with active operations and communication.',
    },
    features: {
      es: ['Hasta 100 personas', 'Todo Max', '3.000 WhatsApp', '1.000 email', '100 SMS fallback'],
      pt: ['Até 100 pessoas', 'Tudo do Max', '3.000 WhatsApp', '1.000 email', '100 SMS fallback'],
      en: ['Up to 100 people', 'Everything in Max', '3,000 WhatsApp', '1,000 email', '100 SMS fallback'],
    },
  },
  CHURCH_500: {
    group: 'church',
    name: 'Church 500',
    badge: 'Escala',
    description: {
      es: 'Iglesias medianas con seguimiento, reportes y comunicación fuerte.',
      pt: 'Igrejas médias com acompanhamento, relatórios e comunicação forte.',
      en: 'Medium churches with follow-up, reporting, and strong communication.',
    },
    features: {
      es: ['Hasta 500 personas', 'Todo Max', '15.000 WhatsApp', '5.000 email', '300 SMS fallback'],
      pt: ['Até 500 pessoas', 'Tudo do Max', '15.000 WhatsApp', '5.000 email', '300 SMS fallback'],
      en: ['Up to 500 people', 'Everything in Max', '15,000 WhatsApp', '5,000 email', '300 SMS fallback'],
    },
  },
  CHURCH_1000: {
    group: 'church',
    name: 'Church 1000+',
    description: {
      es: 'Iglesias grandes o multisede con operación integral.',
      pt: 'Igrejas grandes ou multisite com operação integral.',
      en: 'Large or multi-campus churches with full operations.',
    },
    features: {
      es: ['Hasta 1.000+ personas', 'Todo Max', '30.000 WhatsApp', '10.000 email', '800 SMS fallback'],
      pt: ['Até 1.000+ pessoas', 'Tudo do Max', '30.000 WhatsApp', '10.000 email', '800 SMS fallback'],
      en: ['Up to 1,000+ people', 'Everything in Max', '30,000 WhatsApp', '10,000 email', '800 SMS fallback'],
    },
  },
}

export function getCommercialPlanUi(planKey = 'PRO', lang = 'es'): { key: CommercialPlanKey | string; group: 'leadership' | 'church'; badge: string; name: string; description: string; features: string[] } {
  const normalized = normalizeCommercialPlan(planKey) || 'PRO'
  const entry = COMMERCIAL_PLAN_UI[normalized as CommercialPlanKey] || COMMERCIAL_PLAN_UI.PRO
  return {
    key: normalized,
    group: entry.group,
    badge: entry.badge || '',
    name: entry.name,
    description: entry.description?.[lang] || entry.description?.es || entry.name,
    features: entry.features?.[lang] || entry.features?.es || [],
  }
}

type LangKey = 'es' | 'pt' | 'en'

interface CommonDict {
  [key: string]: string
}

const COMMON: Record<LangKey, CommonDict> = {
  es: {
    loading:'Cargando...', noRecords:'Sin registros', retry:'Reintentar',
    save:'Guardar', cancel:'Cancelar', edit:'Editar', delete:'Eliminar',
    new:'Nuevo', search:'Buscar', clear:'Limpiar',
    prev:'← Anterior', next:'Siguiente →', page:'Página', of:'de',
    noGroup:'Sin grupo', noService:'Sin culto', noContact:'Sin contacto',
    close:'Cerrar', back:'← Volver', all:'Todos',
    name:'Nombre', phone:'Teléfono', status:'Estado', date:'Fecha',
    description:'Descripción', leader:'Líder', actions:'Acciones',
    noData:'Sin datos', notAssigned:'Sin asignar',
  },
  pt: {
    loading:'Carregando...', noRecords:'Sem registros', retry:'Tentar novamente',
    save:'Salvar', cancel:'Cancelar', edit:'Editar', delete:'Excluir',
    new:'Novo', search:'Buscar', clear:'Limpar',
    prev:'← Anterior', next:'Próximo →', page:'Página', of:'de',
    noGroup:'Sem grupo', noService:'Sem culto', noContact:'Sem contato',
    close:'Fechar', back:'← Voltar', all:'Todos',
    name:'Nome', phone:'Telefone', status:'Estado', date:'Data',
    description:'Descrição', leader:'Líder', actions:'Ações',
    noData:'Sem dados', notAssigned:'Sem atribuição',
  },
  en: {
    loading:'Loading...', noRecords:'No records', retry:'Retry',
    save:'Save', cancel:'Cancel', edit:'Edit', delete:'Delete',
    new:'New', search:'Search', clear:'Clear',
    prev:'← Previous', next:'Next →', page:'Page', of:'of',
    noGroup:'No group', noService:'No service', noContact:'No contact',
    close:'Close', back:'← Back', all:'All',
    name:'Name', phone:'Phone', status:'Status', date:'Date',
    description:'Description', leader:'Leader', actions:'Actions',
    noData:'No data', notAssigned:'Not assigned',
  },
}

export const I18N: Record<LangKey, CommonDict> = {
  es: { ...COMMON.es },
  pt: { ...COMMON.pt },
  en: { ...COMMON.en },
}

export function getLang(): LangKey {
  return (localStorage.getItem('church_lang') || 'es').slice(0, 2) as LangKey
}

export function t(key: string, lang?: string): string {
  const l = (lang || getLang()).slice(0, 2) as LangKey
  return I18N[l]?.[key] ?? I18N.es[key] ?? key
}

export interface PageDef {
  [lang: string]: Record<string, string>
}

export function makeI18n(pageDef: PageDef = {}) {
  const lang = getLang()
  const common = COMMON[lang] || COMMON.es
  const page = pageDef[lang] || pageDef.es || {}
  const merged = { ...common, ...page }
  const fallback = { ...COMMON.es, ...(pageDef.es || {}) }
  return (key: string) => (key in merged ? merged[key] : (key in fallback ? fallback[key] : key))
}

const LOCALE_BY_LANG: Record<LangKey, string> = { es: 'es-AR', pt: 'pt-BR', en: 'en-US' }

export function formatDate(date: string | Date | null | undefined, lang?: string): string {
  const l = (lang || getLang()).slice(0, 2) as LangKey
  const locale = LOCALE_BY_LANG[l] || LOCALE_BY_LANG.es
  const opts: Intl.DateTimeFormatOptions = l === 'en' ? { month: '2-digit', day: '2-digit', year: 'numeric' }
    : { day: '2-digit', month: '2-digit', year: 'numeric' }
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return String(date)
  return d.toLocaleDateString(locale, opts)
}

export function formatCurrency(amount: number | string | null | undefined, lang?: string, currency?: string): string {
  const l = (lang || getLang()).slice(0, 2) as LangKey
  const loc = LOCALE_BY_LANG[l] || LOCALE_BY_LANG.es
  const curr = currency || (l === 'pt' ? 'BRL' : l === 'en' ? 'USD' : 'ARS')
  return new Intl.NumberFormat(loc, { style: 'currency', currency: curr }).format(Number(amount || 0))
}

export function formatPhone(phone: string | number | null | undefined, lang?: string): string {
  const l = (lang || getLang()).slice(0, 2) as LangKey
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return ''
  if (l === 'es') {
    if (digits.startsWith('549')) return `+54 9 ${digits.slice(3,5)} ${digits.slice(5,8)}-${digits.slice(8,12)}`
    if (digits.startsWith('54')) return `+54 ${digits.slice(2,4)} ${digits.slice(4,7)}-${digits.slice(7,11)}`
    return `+54 9 ${digits.slice(0,2)} ${digits.slice(2,5)}-${digits.slice(5,9)}`
  }
  if (l === 'pt') {
    if (digits.startsWith('55')) return `+55 ${digits.slice(2,4)} ${digits.slice(4,8)}-${digits.slice(8,12)}`
    return `+55 ${digits.slice(0,2)} ${digits.slice(2,6)}-${digits.slice(6,10)}`
  }
  if (digits.startsWith('1') && digits.length === 11) return `+1 (${digits.slice(1,4)}) ${digits.slice(4,7)}-${digits.slice(7,11)}`
  if (digits.length === 10) return `+1 (${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6,10)}`
  return `+1 (${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6,10)}`
}
