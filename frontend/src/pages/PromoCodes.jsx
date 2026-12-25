import { useState, useEffect } from 'react'
import Icons from '../components/Icons.jsx'
import Layout from '../components/Layout.jsx'
import { apiFetch, getStoredContext } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import Modal from '../components/Modal.jsx'
import { makeI18n } from '../lib/i18n.js'

const PC_I18N = {
  es: { title:'Invitaciones y descuentos', subtitle:'Enlaces con 15% OFF por 3 meses', crear:'+ Crear código', creando:'Creando...', crearBtn:'Crear',
    codigo:'Código', crearTitle:'Crear invitación con descuento', dias:'Días extra de prueba', descuento:'Descuento (%)', meses:'Duración del descuento (meses)',
    usos:'Usos máximos', usosHint:'Usá 0 para enlaces ilimitados.', cancelar:'Cancelar', copiar:'Copiar enlace', copiado:'Enlace copiado',
    ninguno:'No hay códigos creados', disponible:'Disponible', usado:'Usado', creado:'Creado el', beneficio:'% OFF por meses', diasExtra:'días extra' },
  pt: { title:'Convites e descontos', subtitle:'Links com 15% OFF por 3 meses', criar:'+ Criar código', criando:'Criando...', criarBtn:'Criar',
    codigo:'Código', criarTitle:'Criar convite com desconto', dias:'Dias extras de teste', descuento:'Desconto (%)', meses:'Duração do desconto (meses)',
    usos:'Usos máximos', usosHint:'Use 0 para links ilimitados.', cancelar:'Cancelar', copiar:'Copiar link', copiado:'Link copiado',
    ninguno:'Não há códigos criados', disponível:'Disponível', usado:'Usado', criado:'Criado em', beneficio:'% OFF por meses', diasExtra:'dias extras' },
  en: { title:'Invitations and discounts', subtitle:'Links with 15% OFF for 3 months', crear:'+ Create code', creando:'Creating...', criarBtn:'Create',
    codigo:'Code', crearTitle:'Create invitation with discount', dias:'Extra trial days', descuento:'Discount (%)', meses:'Discount duration (months)',
    usos:'Max uses', usosHint:'Use 0 for unlimited links.', cancelar:'Cancel', copiar:'Copy link', copiado:'Link copied',
    ninguno:'No codes created', disponible:'Available', usado:'Used', creado:'Created on', beneficio:'% OFF for months', diasExtra:'extra days' },
}

export default function PromoCodes() {
  const [codes, setCodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ code: '', dias_extra: 0, descuento_porcentaje: 15, duracion_meses: 3, max_usos: 1 })
  const [saving, setSaving] = useState(false)
  const t = makeI18n(PC_I18N)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const data = await apiFetch('/promo-codes')
      setCodes(data)
    } catch (e) {
      toast.error('Error al cargar códigos')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    if (!form.code.trim()) { toast.warning('Ingresá un código'); return }
    setSaving(true)
    try {
      await apiFetch('/promo-codes', {
        method: 'POST',
        body: JSON.stringify(form)
      })
      toast.success('Código creado')
      setModal(false)
      setForm({ code: '', dias_extra: 0, descuento_porcentaje: 15, duracion_meses: 3, max_usos: 1 })
      load()
    } catch (e) {
      toast.error(e.message || 'Error al crear')
    } finally {
      setSaving(false)
    }
  }

  function inviteLink(code) {
    const ctx = getStoredContext()
    const qp = new URLSearchParams({ promo: code })
    if (ctx.country) qp.set('country', ctx.country)
    if (ctx.currency) qp.set('currency', ctx.currency)
    if (ctx.lang) qp.set('lang', ctx.lang)
    return `${window.location.origin}/app/registro?${qp.toString()}`
  }

  return (
    <Layout title={t('title')} subtitle={t('subtitle')}>
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={() => setModal(true)}>{t('crear')}</button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <span className="spinner-xs" style={{ width: 32, height: 32 }} />
        </div>
      ) : codes.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: 48 }}><Icons.Ticket /></span>
          <p>{t('ninguno')}</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Beneficio</th>
                <th>Usos</th>
                <th>Enlace</th>
                <th>Estado</th>
                <th>Creado</th>
              </tr>
            </thead>
            <tbody>
              {codes.map(c => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>{c.code}</td>
                  <td>
                    {Number(c.descuento_porcentaje || 0) > 0
                      ? `${c.descuento_porcentaje}% OFF por ${c.duracion_meses || 0} meses`
                      : `${c.dias_extra} dias extra`}
                  </td>
                  <td>{c.usos || 0}/{Number(c.max_usos || 0) === 0 ? 'Ilimitado' : c.max_usos}</td>
                  <td>
                    <button
                      className="btn btn-ghost btn-xs"
                      onClick={() => {
                        navigator.clipboard?.writeText(inviteLink(c.code))
                        toast.success('Enlace copiado')
                      }}
                    >
                      Copiar enlace
                    </button>
                  </td>
                  <td>
                    <span className={`badge ${!c.disponible ? 'badge-secondary' : 'badge-success'}`}>
                      {c.disponible ? t('disponible') : t('usado')}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                    {new Date(c.createdAt).toLocaleDateString('es-AR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={t('crearTitle')}
        size="sm"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModal(false)} disabled={saving}>
              {t('cancelar')}
            </button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
              {saving ? t('creando') : t('crearBtn')}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label htmlFor="code">{t('codigo')}</label>
          <input
            type="text"
            id="code"
            value={form.code}
            onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
            placeholder="PROMO2026"
            style={{ textTransform: 'uppercase' }}
          />
        </div>
        <div className="form-group">
          <label htmlFor="dias">{t('dias')}</label>
          <input
            type="number"
            id="dias"
            value={form.dias_extra}
            onChange={e => setForm(f => ({ ...f, dias_extra: parseInt(e.target.value) || 0 }))}
            min="0"
            max="365"
          />
        </div>
        <div className="form-group">
          <label htmlFor="descuento">{t('descuento')}</label>
          <input
            type="number"
            id="descuento"
            value={form.descuento_porcentaje}
            onChange={e => setForm(f => ({ ...f, descuento_porcentaje: parseInt(e.target.value) || 0 }))}
            min="0"
            max="100"
          />
        </div>
        <div className="form-group">
          <label htmlFor="meses">{t('meses')}</label>
          <input
            type="number"
            id="meses"
            value={form.duracion_meses}
            onChange={e => setForm(f => ({ ...f, duracion_meses: parseInt(e.target.value) || 0 }))}
            min="1"
            max="24"
          />
        </div>
        <div className="form-group">
          <label htmlFor="usos">{t('usos')}</label>
          <input
            type="number"
            id="usos"
            value={form.max_usos}
            onChange={e => setForm(f => ({ ...f, max_usos: Math.max(0, parseInt(e.target.value) || 0) }))}
            min="0"
            max="1000"
          />
          <small style={{ color: 'var(--text-muted)' }}>{t('usosHint')}</small>
        </div>
      </Modal>
    </Layout>
  )
}
