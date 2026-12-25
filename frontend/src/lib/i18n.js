const COMMON = {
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

// Dizionario centrale es/pt/en con le chiavi trasversali usate dall'app.
// Le pagine possono aggiungere le proprie chiavi tramite makeI18n(pageDef)
export const I18N = {
  es: { ...COMMON.es },
  pt: { ...COMMON.pt },
  en: { ...COMMON.en },
}

export function getLang() {
  return (localStorage.getItem('church_lang') || 'es').slice(0, 2)
}

export function t(key, lang) {
  const l = (lang || getLang()).slice(0, 2)
  return I18N[l]?.[key] ?? I18N.es[key] ?? key
}

export function makeI18n(pageDef = {}) {
  const lang = getLang()
  const common = COMMON[lang] || COMMON.es
  const page = pageDef[lang] || pageDef.es || {}
  const merged = { ...common, ...page }
  const fallback = { ...COMMON.es, ...(pageDef.es || {}) }
  return key => (key in merged ? merged[key] : (key in fallback ? fallback[key] : key))
}

// ----- Localizzazione date, valute, numeri -----

const LOCALE_BY_LANG = { es: 'es-AR', pt: 'pt-BR', en: 'en-US' }

export function formatDate(date, lang) {
  const l = (lang || getLang()).slice(0, 2)
  const locale = LOCALE_BY_LANG[l] || LOCALE_BY_LANG.es
  const opts = l === 'en' ? { month: '2-digit', day: '2-digit', year: 'numeric' }
    : { day: '2-digit', month: '2-digit', year: 'numeric' }
  if (!date) return ''
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return String(date)
  return d.toLocaleDateString(locale, opts)
}

export function formatCurrency(amount, lang, currency) {
  const l = (lang || getLang()).slice(0, 2)
  const loc = LOCALE_BY_LANG[l] || LOCALE_BY_LANG.es
  const curr = currency || (l === 'pt' ? 'BRL' : l === 'en' ? 'USD' : 'ARS')
  return new Intl.NumberFormat(loc, { style: 'currency', currency: curr }).format(Number(amount || 0))
}

export function formatPhone(phone, lang) {
  const l = (lang || getLang()).slice(0, 2)
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return ''
  if (l === 'es') {
    // +54 9 XX XXX-XXXX (Argentina mobile)
    if (digits.startsWith('549')) return `+54 9 ${digits.slice(3,5)} ${digits.slice(5,8)}-${digits.slice(8,12)}`
    if (digits.startsWith('54')) return `+54 ${digits.slice(2,4)} ${digits.slice(4,7)}-${digits.slice(7,11)}`
    return `+54 9 ${digits.slice(0,2)} ${digits.slice(2,5)}-${digits.slice(5,9)}`
  }
  if (l === 'pt') {
    // +55 XX XXXX-XXXX (Brasile)
    if (digits.startsWith('55')) return `+55 ${digits.slice(2,4)} ${digits.slice(4,8)}-${digits.slice(8,12)}`
    return `+55 ${digits.slice(0,2)} ${digits.slice(2,6)}-${digits.slice(6,10)}`
  }
  // +1 (XXX) XXX-XXXX (USA)
  if (digits.startsWith('1') && digits.length === 11) return `+1 (${digits.slice(1,4)}) ${digits.slice(4,7)}-${digits.slice(7,11)}`
  if (digits.length === 10) return `+1 (${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6,10)}`
  return `+1 (${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6,10)}`
}
