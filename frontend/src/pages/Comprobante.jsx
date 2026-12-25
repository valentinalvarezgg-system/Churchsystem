import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { apiFetch } from '../services/api.js'
import { makeI18n } from '../lib/i18n.js'

const METODOS = {
  es: { paypal: 'PayPal', mercadopago: 'Mercado Pago', stripe: 'Stripe', transferencia: 'Transferencia' },
  pt: { paypal: 'PayPal', mercadopago: 'Mercado Pago', stripe: 'Stripe', transferencia: 'Transferência' },
  en: { paypal: 'PayPal', mercadopago: 'Mercado Pago', stripe: 'Stripe', transferencia: 'Bank transfer' },
}

const CP_I18N = {
  es: { title:'Comprobante de pago', subtitle:'Recibo de tu última suscripción', promoFor:'por',
    back:'Volver al Dashboard', print:'Descargar / Imprimir', loading:'Cargando comprobante…',
    noPayments:'Todavía no hay pagos registrados.', docTitle:'Comprobante de pago',
    church:'Iglesia', plan:'Plan', payDate:'Fecha de pago', payMethod:'Método de pago',
    reference:'Referencia', nextDue:'Próximo vencimiento', promoCode:'Código promocional',
    total:'Total pagado', issued:'Emitido el', keep:'guardá este comprobante como respaldo de tu pago.' },
  pt: { title:'Comprovante de pagamento', subtitle:'Recibo da sua última assinatura', promoFor:'por',
    back:'Voltar ao painel', print:'Baixar / Imprimir', loading:'Carregando comprovante…',
    noPayments:'Todavia não há pagamentos registrados.', docTitle:'Comprovante de pagamento',
    church:'Igreja', plan:'Plano', payDate:'Data do pagamento', payMethod:'Método de pagamento',
    reference:'Referência', nextDue:'Próximo vencimento', promoCode:'Código promocional',
    total:'Total pago', issued:'Emitido em', keep:'guarde este comprovante como comprovante do seu pagamento.' },
  en: { title:'Payment receipt', subtitle:'Receipt of your last subscription', promoFor:'for',
    back:'Back to Dashboard', print:'Download / Print', loading:'Loading receipt…',
    noPayments:'No payments recorded yet.', docTitle:'Payment receipt',
    church:'Church', plan:'Plan', payDate:'Payment date', payMethod:'Payment method',
    reference:'Reference', nextDue:'Next due date', promoCode:'Promo code',
    total:'Total paid', issued:'Issued on', keep:'keep this receipt as proof of your payment.' },
}

export default function Comprobante() {
  const t = makeI18n(CP_I18N)
  const navigate = useNavigate()
  const [c, setC] = useState(null)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [dark] = useState(() => document.documentElement.getAttribute('data-theme') === 'dark')
  const lang = (localStorage.getItem('church_lang') || 'es').slice(0, 2)

  useEffect(() => {
    document.body.classList.add('comprobante-page')
    apiFetch('/subscriptions/ultimo-comprobante')
      .then(d => setC(d?.comprobante || null))
      .catch(e => setErr(e.message || t('noPayments')))
      .finally(() => setLoading(false))
    return () => document.body.classList.remove('comprobante-page')
  }, [])

  const Row = ({ label, value }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '10px 0', borderBottom: '1px dashed var(--border)' }}>
      <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', textAlign: 'right' }}>{value ?? '—'}</span>
    </div>
  )

  return (
    <Layout title={t('title')} subtitle={t('subtitle')}>
      <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', maxWidth: 720, margin: '0 auto 16px' }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/dashboard')}>{t('back')}</button>
        {c && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
            {t('print')}
          </button>
        )}
      </div>

      {loading ? (
        <div className="empty" style={{ maxWidth: 720, margin: '0 auto' }}><p>{t('loading')}</p></div>
      ) : err || !c ? (
        <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>{err || t('noPayments')}</p>
        </div>
      ) : (
        <div id="comprobante-recibo" style={{
          maxWidth: 720, margin: '0 auto', background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 'var(--r-2xl)', padding: 32, boxShadow: 'var(--shadow-card)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <BrandLogo variant={dark ? 'dark' : 'light'} size={44} wordmark={false} />
              <div>
                <div style={{ fontFamily: 'var(--font-title)', fontWeight: 700, fontSize: 17, color: 'var(--text)', letterSpacing: '-0.3px' }}>Church System</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('docTitle')}</div>
              </div>
            </div>
            <span style={{
              background: 'var(--c-success-bg, #EAFBF1)', color: 'var(--c-success, #15803D)',
              border: '1px solid var(--c-success-brd, rgba(34,197,94,.25))',
              padding: '5px 14px', borderRadius: 999, fontWeight: 700, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.4px',
            }}>
              {c.estado}
            </span>
          </div>

          <Row label={t('church')} value={c.iglesia} />
          <Row label={t('plan')} value={c.planLabel} />
          <Row label={t('payDate')} value={c.fechaPago} />
          <Row label={t('payMethod')} value={c.metodoPago ? (METODOS[lang][String(c.metodoPago).toLowerCase()] || c.metodoPago) : null} />
          <Row label={t('reference')} value={c.referencia} />
          <Row label={t('nextDue')} value={c.vence} />
          {c.promo && (
            <Row label={t('promoCode')} value={`${c.promo.codigo} · ${c.promo.descuento}% OFF ${t('promoFor')} ${c.promo.meses}`} />
          )}

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, paddingTop: 18 }}>
            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{t('total')}</span>
            <span style={{ textAlign: 'right' }}>
              {Number(c.monto?.descuento || 0) > 0 && (
                <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                  US$ {Number(c.monto.original).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </span>
              )}
              <b style={{ fontSize: 22, color: 'var(--text)' }}>
                US$ {Number(c.monto.final).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
              </b>
            </span>
          </div>

          <p style={{ marginTop: 22, fontSize: 12, color: 'var(--text-muted)' }}>
            {t('issued')} {c.emitidoEn ? String(c.emitidoEn).slice(0, 10) : ''} · Church System: {t('keep')}
          </p>
        </div>
      )}
    </Layout>
  )
}
