import { useEffect, useState } from 'react'
import Modal from './Modal.jsx'
import { apiFetch, getStoredContext } from '../services/api.js'
import { toast } from './Toast.jsx'

const COPY = {
  es: {
    title: 'Ayuda y reportes', subtitle: 'Te hacemos 2 o 3 preguntas y te contactamos a la brevedad',
    sent: 'Reporte enviado. ¡Gracias!', failed: 'No se pudo enviar. Intentá de nuevo.',
    cancel: 'Cancelar', sending: 'Enviando…', back: 'Atrás', cont: 'Continuar',
    stepOf: 'Paso {n} de 3',
    catTitle: '¿Qué tipo de consulta es?',
    cats: { BUG: 'Error en la app', FACTURACION: 'Pagos y planes', CUENTA: 'Cuenta y acceso', SUGERENCIA: 'Sugerencia', OTRO: 'Otro tema' },
    detailTitle: 'Contanos el detalle',
    detallePh: {
      BUG: 'Ej.: entré a Asistencia, toqué Guardar y apareció un error. Esperaba que se guardara. Pasos: 1) … 2) …',
      FACTURACION: 'Ej.: pagué el plan y no se activó, o me cobraron dos veces. Fecha y monto si los tenés.',
      CUENTA: 'Ej.: no puedo entrar con Google, u olvidé mi contraseña y el email no llega.',
      SUGERENCIA: 'Ej.: sería útil poder exportar los cumpleaños del mes a Excel.',
      OTRO: 'Contanos con detalle qué necesitás.',
    },
    minChars: 'Contanos un poco más (mínimo 20 caracteres)',
    urgencyTitle: '¿Qué urgencia tiene?',
    urgencias: { BAJA: 'Baja — cuando puedas', NORMAL: 'Normal', ALTA: 'Alta — no podemos trabajar' },
    summary: 'Tu reporte:',
    duplicate: 'Parece que ya nos reportaste algo muy parecido: lo sumamos a tu ticket anterior.',
    note: 'Se adjunta automáticamente tu usuario, iglesia, plan y esta página para ayudarte más rápido.',
  },
  pt: {
    title: 'Ajuda e relatos', subtitle: 'Fazemos 2 ou 3 perguntas e entraremos em contato em breve',
    sent: 'Relatório enviado. Obrigado!', failed: 'Não foi possível enviar. Tente novamente.',
    cancel: 'Cancelar', sending: 'Enviando…', back: 'Voltar', cont: 'Continuar',
    stepOf: 'Passo {n} de 3',
    catTitle: 'Que tipo de consulta é?',
    cats: { BUG: 'Erro no app', FACTURACION: 'Pagamentos e planos', CUENTA: 'Conta e acesso', SUGERENCIA: 'Sugestão', OTRO: 'Outro tema' },
    detailTitle: 'Descreva em detalhes',
    detallePh: {
      BUG: 'Ex.: entrei em Presença, toquei em Salvar e apareceu um erro. Esperava que salvasse. Passos: 1) … 2) …',
      FACTURACION: 'Ex.: paguei o plano e não foi ativado, ou fui cobrado duas vezes. Data e valor se tiver.',
      CUENTA: 'Ex.: não consigo entrar com o Google, ou esqueci minha senha e o e-mail não chega.',
      SUGERENCIA: 'Ex.: seria útil exportar os aniversários do mês para o Excel.',
      OTRO: 'Conte em detalhes do que você precisa.',
    },
    minChars: 'Conte um pouco mais (mínimo 20 caracteres)',
    urgencyTitle: 'Qual é a urgência?',
    urgencias: { BAJA: 'Baixa — quando puder', NORMAL: 'Normal', ALTA: 'Alta — não conseguimos trabalhar' },
    summary: 'Seu relatório:',
    duplicate: 'Parece que você já nos relatou algo muito parecido: somamos ao seu ticket anterior.',
    note: 'Seu usuário, igreja, plano e esta página serão anexados automaticamente para ajudar mais rápido.',
  },
  en: {
    title: 'Help and reports', subtitle: 'We will ask you 2 or 3 questions and get back to you shortly',
    sent: 'Report sent. Thank you!', failed: 'Could not send it. Try again.',
    cancel: 'Cancel', sending: 'Sending…', back: 'Back', cont: 'Continue',
    stepOf: 'Step {n} of 3',
    catTitle: 'What type of request is it?',
    cats: { BUG: 'App error', FACTURACION: 'Payments and plans', CUENTA: 'Account and access', SUGERENCIA: 'Suggestion', OTRO: 'Other topic' },
    detailTitle: 'Tell us the details',
    detallePh: {
      BUG: 'E.g.: I opened Attendance, tapped Save and got an error. I expected it to save. Steps: 1) … 2) …',
      FACTURACION: 'E.g.: I paid for the plan and it was not activated, or I was charged twice. Date and amount if you have them.',
      CUENTA: 'E.g.: I cannot sign in with Google, or I forgot my password and the email never arrives.',
      SUGERENCIA: 'E.g.: it would be useful to export this month\'s birthdays to Excel.',
      OTRO: 'Tell us in detail what you need.',
    },
    minChars: 'Tell us a little more (at least 20 characters)',
    urgencyTitle: 'How urgent is it?',
    urgencias: { BAJA: 'Low — whenever you can', NORMAL: 'Normal', ALTA: 'High — we cannot work' },
    summary: 'Your report:',
    duplicate: 'It looks like you already reported something very similar: we added it to your previous ticket.',
    note: 'Your user, church, plan and this page will be attached automatically to help you faster.',
  },
}

const CATEGORIAS = ['BUG', 'FACTURACION', 'CUENTA', 'SUGERENCIA', 'OTRO']
const URGENCIAS = ['BAJA', 'NORMAL', 'ALTA']

export default function BugReporter() {
  const [abierto, setAbierto] = useState(false)
  const [paso, setPaso] = useState(1)
  const [categoria, setCategoria] = useState('')
  const [detalle, setDetalle] = useState('')
  const [urgencia, setUrgencia] = useState('NORMAL')
  const [web, setWeb] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [lang, setLang] = useState(() => (getStoredContext().lang || 'es').slice(0, 2))
  const t = key => COPY[lang]?.[key] || COPY.es[key] || key

  useEffect(() => {
    const syncLang = () => setLang((getStoredContext().lang || 'es').slice(0, 2))
    window.addEventListener('church:data-changed', syncLang)
    window.addEventListener('storage', syncLang)
    return () => {
      window.removeEventListener('church:data-changed', syncLang)
      window.removeEventListener('storage', syncLang)
    }
  }, [])

  function abrir() {
    setPaso(1)
    setAbierto(true)
  }

  function cerrar() {
    setAbierto(false)
  }

  const enviar = async () => {
    if (detalle.trim().length < 20) { toast.warning(t('minChars')); return }
    setEnviando(true)
    try {
      const res = await apiFetch('/soporte', {
        method: 'POST',
        body: JSON.stringify({
          categoria,
          detalle: detalle.trim(),
          urgencia,
          web,
          contexto: {
            url: window.location.href,
            ruta: window.location.pathname,
            userAgent: navigator.userAgent,
            idioma: lang,
            tema: document.documentElement.getAttribute('data-theme') || '',
          },
        }),
      })
      if (res?.duplicadoPosible) toast.info(t('duplicate'))
      else toast.success(t('sent'))
      setAbierto(false)
      setCategoria('')
      setDetalle('')
      setUrgencia('NORMAL')
      setWeb('')
      setPaso(1)
    } catch (e) {
      toast.error(t('failed'))
    } finally {
      setEnviando(false)
    }
  }

  const chip = (activo) => ({
    display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 20,
    fontSize: 13, fontWeight: 700, cursor: 'pointer', minHeight: 40,
    border: `1px solid ${activo ? 'var(--primary)' : 'var(--border)'}`,
    background: activo ? 'var(--primary-soft)' : 'transparent',
    color: activo ? 'var(--primary)' : 'var(--text-2)',
  })

  const footer = paso === 1 ? (
    <>
      <button className="btn btn-ghost" onClick={cerrar}>{t('cancel')}</button>
      <button className="btn btn-primary" disabled={!categoria} onClick={() => setPaso(2)}>{t('cont')}</button>
    </>
  ) : paso === 2 ? (
    <>
      <button className="btn btn-ghost" onClick={() => setPaso(1)} disabled={enviando}>{t('back')}</button>
      <button className="btn btn-primary" disabled={detalle.trim().length < 20} onClick={() => setPaso(3)}>{t('cont')}</button>
    </>
  ) : (
    <>
      <button className="btn btn-ghost" onClick={() => setPaso(2)} disabled={enviando}>{t('back')}</button>
      <button className="btn btn-primary" onClick={enviar} disabled={enviando}>{enviando ? <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="spinner-xs" />{t('sending')}</span> : t('send')}</button>
    </>
  )

  return (
    <>
      <button className="bug-reporter-btn" onClick={abrir} aria-label={t('title')} title={t('title')}>?</button>
      <Modal open={abierto} onClose={cerrar} title={t('title')} subtitle={t('subtitle')} size="md" footer={footer}>
        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', margin: '0 0 12px' }}>{t('stepOf').replace('{n}', paso)}</p>

        {paso === 1 && (
          <div>
            <p style={{ fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>{t('catTitle')}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {CATEGORIAS.map(c => (
                <button key={c} type="button" style={chip(categoria === c)} onClick={() => setCategoria(c)}>{t('cats')[c]}</button>
              ))}
            </div>
          </div>
        )}

        {paso === 2 && (
          <div className="form-group">
            <label htmlFor="bug-desc">{t('detailTitle')}</label>
            <textarea id="bug-desc" rows={6} value={detalle} onChange={e => setDetalle(e.target.value)} placeholder={t('detallePh')[categoria] || t('detallePh').OTRO} style={{ width: '100%', resize: 'vertical' }} />
            <p style={{ fontSize: 12, color: detalle.trim().length >= 20 ? 'var(--c-success)' : 'var(--text-muted)', margin: '6px 0 0' }}>{detalle.trim().length}/20</p>
          </div>
        )}

        {paso === 3 && (
          <div>
            <p style={{ fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>{t('urgencyTitle')}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              {URGENCIAS.map(u => (
                <button key={u} type="button" style={chip(urgencia === u)} onClick={() => setUrgencia(u)}>{t('urgencias')[u]}</button>
              ))}
            </div>
            <p style={{ fontSize: 13, fontWeight: 700, margin: '0 0 6px' }}>{t('summary')} <span style={{ color: 'var(--primary)' }}>{t('cats')[categoria]}</span></p>
            <p style={{ fontSize: 14, color: 'var(--text-2)', whiteSpace: 'pre-wrap', margin: 0 }}>{detalle.trim()}</p>
          </div>
        )}

        <input type="text" name="web" value={web} onChange={e => setWeb(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 1, width: 1 }} />
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '12px 0 0' }}>{t('note')}</p>
      </Modal>
      <style>{`.bug-reporter-btn{position:fixed;bottom:14px;right:14px;width:40px;height:40px;border-radius:50%;background:var(--primary);color:#fff;border:2px solid var(--surface);font-size:18px;font-weight:700;cursor:pointer;box-shadow:var(--shadow-lg);transition:var(--t);z-index:500;display:flex;align-items:center;justify-content:center}.bug-reporter-btn:hover{transform:scale(1.06);box-shadow:0 10px 26px rgba(109,93,251,.3)}.bug-reporter-btn:active{transform:scale(.98)}@media(max-width:640px){.bug-reporter-btn{bottom:78px;right:12px;width:40px;height:40px}}`}</style>
    </>
  )
}
