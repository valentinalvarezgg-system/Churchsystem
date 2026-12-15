import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { apiFetch } from '../services/api.js'

const METODOS = {
  paypal: 'PayPal',
  mercadopago: 'Mercado Pago',
  stripe: 'Stripe',
  transferencia: 'Transferencia',
}

export default function Comprobante() {
  const navigate = useNavigate()
  const [c, setC] = useState(null)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [dark] = useState(() => document.documentElement.getAttribute('data-theme') === 'dark')

  useEffect(() => {
    document.body.classList.add('comprobante-page')
    apiFetch('/subscriptions/ultimo-comprobante')
      .then(d => setC(d?.comprobante || null))
      .catch(e => setErr(e.message || 'No se pudo cargar el comprobante'))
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
    <Layout title="Comprobante de pago" subtitle="Recibo de tu última suscripción">
      <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', maxWidth: 720, margin: '0 auto 16px' }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/dashboard')}>Volver al Dashboard</button>
        {c && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>
            Descargar / Imprimir
          </button>
        )}
      </div>

      {loading ? (
        <div className="empty" style={{ maxWidth: 720, margin: '0 auto' }}><p>Cargando comprobante…</p></div>
      ) : err || !c ? (
        <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>{err || 'Todavía no hay pagos registrados.'}</p>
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
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Comprobante de pago</div>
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

          <Row label="Iglesia" value={c.iglesia} />
          <Row label="Plan" value={c.planLabel} />
          <Row label="Fecha de pago" value={c.fechaPago} />
          <Row label="Método de pago" value={c.metodoPago ? (METODOS[String(c.metodoPago).toLowerCase()] || c.metodoPago) : null} />
          <Row label="Referencia" value={c.referencia} />
          <Row label="Próximo vencimiento" value={c.vence} />
          {c.promo && (
            <Row label="Código promocional" value={`${c.promo.codigo} · ${c.promo.descuento}% OFF por ${c.promo.meses} meses`} />
          )}

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, paddingTop: 18 }}>
            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Total pagado</span>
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
            Emitido el {c.emitidoEn ? String(c.emitidoEn).slice(0, 10) : ''} · Church System: guardá este comprobante como respaldo de tu pago.
          </p>
        </div>
      )}
    </Layout>
  )
}
