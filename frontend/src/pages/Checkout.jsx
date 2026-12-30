import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Layout from '../components/Layout.jsx'
import Icons from '../components/Icons.jsx'
import { apiFetch, getStoredContext } from '../services/api.js'
import { normalizeCommercialPlan, getCommercialPlanUi } from '../lib/commercialPlans.js'

function fmtPrice(amount, currency) {
  const n = Number(amount || 0)
  return `${currency || ''} ${n.toLocaleString()}`
}

export default function Checkout() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const ctx = getStoredContext()
  const lang = (ctx.lang || 'es').slice(0, 2)
  const L = (es, pt, en) => (lang === 'pt' ? pt : lang === 'en' ? en : es)

  const planKey = normalizeCommercialPlan(searchParams.get('plan') || '') || ''
  const [catalog, setCatalog] = useState([])
  const [estado, setEstado] = useState(null)
  const [metodos, setMetodos] = useState(null)
  const [metodo, setMetodo] = useState('')
  const [promo, setPromo] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)
  const [transf, setTransf] = useState(null)

  useEffect(() => {
    apiFetch(`/plan/lista?country=${ctx.country || 'AR'}&lang=${lang}`, { skipAuthRedirect: true })
      .then(list => setCatalog(Array.isArray(list) ? list : []))
      .catch(() => setCatalog([]))
    apiFetch('/subscriptions/billing-estado')
      .then(setEstado)
      .catch(() => setEstado(null))
    apiFetch('/subscriptions/metodos')
      .then(setMetodos)
      .catch(() => setMetodos(null))
  }, [ctx.country, lang])

  const plan = useMemo(
    () => catalog.find(p => String(p.id || '').toUpperCase() === planKey) || null,
    [catalog, planKey],
  )

  const methodOptions = useMemo(() => {
    if (!metodos) return []
    const isAr = (ctx.country || 'AR').toUpperCase() === 'AR'
    const list = [
      {
        key: 'mercadopago',
        label: 'Mercado Pago',
        desc: L('Tarjeta, dinero en cuenta u otros medios de Mercado Pago', 'Cartão, dinheiro em conta ou outros meios do Mercado Pago', 'Card, account balance or other Mercado Pago methods'),
        currency: ctx.currency === 'USD' ? 'USD' : 'ARS',
        configured: !!metodos.mercadopago?.configured,
        testMode: !!metodos.mercadopago?.testMode,
      },
      {
        key: 'paypal',
        label: 'PayPal',
        desc: L('Pago internacional en USD con tu cuenta PayPal', 'Pagamento internacional em USD com sua conta PayPal', 'International payment in USD with your PayPal account'),
        currency: 'USD',
        configured: !!metodos.paypal?.configured,
        testMode: !!metodos.paypal?.testMode,
      },
      {
        key: 'stripe',
        label: 'Stripe',
        desc: L('Tarjeta de crédito en USD', 'Cartão de crédito em USD', 'Credit card in USD'),
        currency: 'USD',
        configured: !!metodos.stripe?.configured,
        testMode: false,
      },
      {
        key: 'transferencia',
        label: L('Transferencia bancaria', 'Transferência bancária', 'Bank transfer'),
        desc: L('Manual: tu plan se activa al validar el pago (hasta 24 hs hábiles)', 'Manual: seu plano é ativado ao validar o pagamento (até 24h úteis)', 'Manual: your plan activates once the payment is validated (within 24 business hours)'),
        currency: ctx.currency || '',
        configured: !!metodos.transferencia?.configured,
        testMode: false,
      },
    ]
    return isAr ? list : [list[1], list[2], list[0], list[3]]
  }, [metodos, ctx.country, ctx.currency, lang])

  useEffect(() => {
    if (!metodo && methodOptions.length) {
      const first = methodOptions.find(m => m.configured) || methodOptions[0]
      if (first) setMetodo(first.key)
    }
  }, [methodOptions, metodo])

  async function pagar() {
    if (!plan || !metodo) return
    setLoading(true)
    setMsg(null)
    setTransf(null)
    try {
      if (metodo === 'mercadopago') {
        const data = await apiFetch('/subscriptions/create', {
          method: 'POST',
          body: JSON.stringify({ plan: planKey, planName: planKey, platform: 'mercadopago', frequency: 'mensual', promo }),
        })
        const url = data?.checkoutUrl || data?.checkout_url || data?.init_point || data?.initPoint
        if (!url) throw new Error(data?.error || L('No se pudo iniciar el checkout.', 'Não foi possível iniciar o checkout.', 'Could not start checkout.'))
        window.location.href = url
        return
      }
      if (metodo === 'paypal') {
        const data = await apiFetch('/paypal/crear-orden', {
          method: 'POST',
          body: JSON.stringify({ plan: planKey, promo }),
        })
        const url = data?.approveUrl || data?.approvalUrl
        if (!url) throw new Error(data?.error || L('No se pudo iniciar el checkout.', 'Não foi possível iniciar o checkout.', 'Could not start checkout.'))
        window.location.href = url
        return
      }
      if (metodo === 'stripe') {
        const data = await apiFetch('/stripe/crear-sesion', {
          method: 'POST',
          body: JSON.stringify({ plan: planKey, currency: 'USD', promo }),
        })
        const url = data?.url || data?.checkoutUrl
        if (!url) throw new Error(data?.error || L('No se pudo iniciar el checkout.', 'Não foi possível iniciar o checkout.', 'Could not start checkout.'))
        window.location.href = url
        return
      }
      if (metodo === 'transferencia') {
        const data = await apiFetch('/transferencia/solicitar', {
          method: 'POST',
          body: JSON.stringify({ plan: planKey }),
        })
        if (!data?.ok) throw new Error(data?.error || L('No se pudo registrar la solicitud.', 'Não foi possível registrar a solicitação.', 'Could not register the request.'))
        setTransf(data)
        setMsg({ tipo: 'success', texto: data.mensaje || L('Solicitud registrada.', 'Solicitação registrada.', 'Request registered.') })
      }
    } catch (err) {
      setMsg({ tipo: 'error', texto: err?.message || L('No se pudo iniciar el checkout.', 'Não foi possível iniciar o checkout.', 'Could not start checkout.') })
    } finally {
      setLoading(false)
    }
  }

  const ui = plan ? getCommercialPlanUi(plan.id, lang) : null
  const selectedMethod = methodOptions.find(m => m.key === metodo)

  return (
    <Layout title="Checkout" subtitle={L('Confirmá tu plan y elegí cómo pagar', 'Confirme seu plano e escolha como pagar', 'Confirm your plan and choose how to pay')}>
      <button className="btn btn-ghost btn-sm" onClick={() => navigate('/billing')} style={{ marginBottom: 16 }}>
        ← {L('Volver a facturación', 'Voltar para faturamento', 'Back to billing')}
      </button>

      {!planKey || (catalog.length > 0 && !plan) ? (
        <div className="card" style={{ padding: 28, textAlign: 'center', maxWidth: 760, margin: '0 auto' }}>
          <Icons.AlertTriangle size={28} color="var(--c-warning)" />
          <p style={{ marginTop: 12, color: 'var(--text)' }}>
            {L('No se encontró el plan seleccionado. Elegilo desde Facturación.', 'O plano selecionado não foi encontrado. Escolha-o em Faturamento.', 'Selected plan not found. Choose it from Billing.')}
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/billing')} style={{ marginTop: 12 }}>
            {L('Ir a facturación', 'Ir para faturamento', 'Go to billing')}
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 20, maxWidth: 760, margin: '0 auto' }}>
          <div className="card" style={{ padding: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>
              {L('Resumen del pedido', 'Resumo do pedido', 'Order summary')}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 12, marginTop: 10 }}>
              <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--text)' }}>{plan?.label || ui?.name || planKey}</span>
              {plan && (
                <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)' }}>
                  {fmtPrice(plan.precio, plan.currency)}<span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}> /{L('mes', 'mês', 'month')}</span>
                </span>
              )}
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8 }}>{plan?.description || ui?.description}</p>
            {plan && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 12, fontSize: 13, color: 'var(--text-2)' }}>
                <span>{L('Hasta', 'Até', 'Up to')} {Number(plan.personas || 0).toLocaleString()} {L('personas', 'pessoas', 'people')}</span>
                <span>{L('WhatsApp incluidos', 'WhatsApp incluídos', 'WhatsApp included')}: {Number(plan.includedWhatsApp || 0).toLocaleString()}</span>
              </div>
            )}
            {estado?.enTrial && (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 10 }}>
                {L('Trial activo hasta', 'Teste ativo até', 'Active trial until')} <strong style={{ color: 'var(--text)' }}>{estado.trialFin}</strong>.
                {' '}{L('El plan pago se activa al confirmarse el cobro.', 'O plano pago é ativado quando o pagamento for confirmado.', 'The paid plan activates once payment is confirmed.')}
              </p>
            )}
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>
              {L('Suscripción mensual renovable. Podés cancelar cuando quieras desde tu panel.', 'Assinatura mensal renovável. Você pode cancelar quando quiser no seu painel.', 'Renewable monthly subscription. You can cancel anytime from your dashboard.')}
            </p>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 14 }}>
              {L('Método de pago', 'Método de pagamento', 'Payment method')}
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {methodOptions.map(m => (
                <label
                  key={m.key}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 12,
                    border: metodo === m.key ? '2px solid var(--primary)' : '1px solid var(--border)',
                    background: metodo === m.key ? 'var(--primary-soft)' : 'var(--surface)',
                    cursor: m.configured ? 'pointer' : 'not-allowed', opacity: m.configured ? 1 : 0.55,
                  }}
                >
                  <input
                    type="radio"
                    name="metodo-pago"
                    checked={metodo === m.key}
                    disabled={!m.configured}
                    onChange={() => setMetodo(m.key)}
                  />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontWeight: 700, color: 'var(--text)', fontSize: 14 }}>
                      {m.label}
                      {m.testMode && (
                        <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, color: 'var(--c-warning)', background: 'var(--c-warning-bg)', border: '1px solid var(--c-warning-brd)', padding: '2px 8px', borderRadius: 999, textTransform: 'uppercase' }}>
                          {L('Modo de prueba', 'Modo de teste', 'Test mode')}
                        </span>
                      )}
                      {!m.configured && (
                        <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', background: 'var(--bg-2)', border: '1px solid var(--border)', padding: '2px 8px', borderRadius: 999, textTransform: 'uppercase' }}>
                          {L('No configurado', 'Não configurado', 'Not configured')}
                        </span>
                      )}
                    </span>
                    <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{m.desc} · {m.currency}</span>
                  </span>
                </label>
              ))}
            </div>
            {metodos && methodOptions.every(m => !m.configured) && (
              <p style={{ fontSize: 13, color: 'var(--c-danger)', marginTop: 14 }}>
                {L('No hay ningún método de pago disponible para este checkout. Probá nuevamente después de configurar un método sandbox o contactá al administrador.', 'Nenhum método de pagamento está disponível para este checkout. Tente novamente após configurar um método sandbox ou contate o administrador.', 'No payment method is available for this checkout. Try again after configuring a sandbox method or contact the administrator.')}
              </p>
            )}

            <div style={{ marginTop: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                {L('Código promocional (opcional)', 'Cupom promocional (opcional)', 'Promo code (optional)')}
              </label>
              <input
                value={promo}
                onChange={e => setPromo(e.target.value.toUpperCase())}
                placeholder="—"
                style={{ marginTop: 8, width: '100%', maxWidth: 320, padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontFamily: 'var(--font)', fontSize: 14, textTransform: 'uppercase' }}
              />
            </div>

            {msg && (
              <div
                style={{
                  marginTop: 16, padding: '12px 14px', borderRadius: 12, fontSize: 13, lineHeight: 1.5,
                  color: 'var(--text)',
                  background: msg.tipo === 'error' ? 'var(--c-danger-bg)' : 'var(--c-success-bg)',
                  border: `1px solid ${msg.tipo === 'error' ? 'var(--c-danger-brd)' : 'var(--c-success-brd)'}`,
                }}
              >
                {msg.texto}
              </div>
            )}

            {transf && (
              <div style={{ marginTop: 16, padding: '14px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)' }}>
                <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>
                  {L('Datos para la transferencia', 'Dados para a transferência', 'Transfer details')} · {transf.monto}
                </div>
                {transf.datos && Object.entries(transf.datos).map(([k, v]) => v ? (
                  <div key={k} style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 4 }}>
                    <strong style={{ color: 'var(--text)', textTransform: 'capitalize' }}>{k}:</strong> {String(v)}
                  </div>
                ) : null)}
              </div>
            )}

            <button
              className="btn btn-primary"
              onClick={pagar}
              disabled={loading || !plan || !selectedMethod?.configured}
              style={{ width: '100%', marginTop: 20, padding: '13px 20px', fontSize: 15, fontWeight: 700 }}
            >
              {loading ? '…' : `${L('Continuar con', 'Continuar com', 'Continue with')} ${selectedMethod?.label || ''} →`}
            </button>
            {selectedMethod?.testMode && (
              <p style={{ fontSize: 12, color: 'var(--c-warning)', marginTop: 10 }}>
                {L('Mercado Pago está en modo de prueba: el pago real todavía no está habilitado.', 'O Mercado Pago está em modo de teste: o pagamento real ainda não está habilitado.', 'Mercado Pago is in test mode: real payments are not enabled yet.')}
              </p>
            )}
          </div>
        </div>
      )}
    </Layout>
  )
}
