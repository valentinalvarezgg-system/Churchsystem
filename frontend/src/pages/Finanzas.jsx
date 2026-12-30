import { useEffect, useMemo, useState } from 'react'
import Layout from '../components/Layout.jsx'
import TerminosGate from '../components/TerminosGate.jsx'
import Icons from '../components/Icons.jsx'
import { apiFetch, getApiUrl, getAuthToken, getUser } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import { ConfirmModal } from '../components/Modal.jsx'
import { makeI18n } from '../lib/i18n.js'

const TIPOS_BASE = ['OFRENDA', 'DIEZMO', 'EGRESO']

const FIN_I18N = {
  es: { title:'Finanzas', subtitle:'Ofrendas, diezmos y egresos de tu iglesia', exportExcel:'Exportar Excel',
    ingresos:'INGRESOS DEL MES', egresos:'EGRESOS DEL MES', saldo:'SALDO DEL MES',
    edit:'Editar movimiento', add:'Registrar movimiento', monto:'Monto', tipo:'Tipo', fecha:'Fecha', desc:'Descripción',
    anonimo:'Anónimo (no mostrar quién entregó)', cancelEdit:'Cancelar edición', saving:'Guardando…', save:'Guardar cambios', addMove:'Agregar movimiento',
    mes:'Mes', filtroTipo:'Tipo', todos:'Todos', registros:'registros', noMoves:'Sin movimientos en este período.',
    fechaCol:'Fecha', tipoCol:'Tipo', concepto:'Concepto', autor:'Autor', montoCol:'Monto', acciones:'Acciones',
    editar:'Editar', borrar:'Borrar', anterior:'Anterior', pagina:'Página {page} de {pages}', siguiente:'Siguiente',
    borrarTitle:'¿Borrar movimiento?', borrarMsg:'Se elimina el registro de {tipo} por {monto} del {fecha}.', borrarLabel:'Borrar',
    moduloDisabled:'Módulo no habilitado', moduloTxt:'El módulo de finanzas todavía no está activado en el servidor.',
    loadError:'Error al cargar finanzas', saveOk:'Movimiento registrado', saveOkEdit:'Movimiento actualizado', saveErr:'Error al guardar',
    delOk:'Movimiento eliminado', delErr:'Error al eliminar', exportErr:'No se pudo exportar',
    reqMonto:'Completá monto y fecha', ok:'OK', error:'Error' },
  pt: { title:'Finanças', subtitle:'Ofertas, dízimos e egresos da sua igreja', exportExcel:'Exportar Excel',
    ingressos:'INGRESOS DEL MES', egresos:'EGRESOS DEL MES', saldo:'SALDO DEL MES',
    edit:'Editar movimento', add:'Registrar movimento', monto:'Valor', tipo:'Tipo', fecha:'Data', desc:'Descrição',
    anonimo:'Anônimo (não mostrar quem entregou)', cancelEdit:'Cancelar edição', saving:'Salvando…', save:'Salvar alterações', addMove:'Adicionar movimento',
    mes:'Mês', filtroTipo:'Tipo', todos:'Todos', registros:'registros', noMoves:'Sem movimentos neste período.',
    fechaCol:'Data', tipoCol:'Tipo', conceito:'Conceito', autor:'Autor', valor:'Valor', acoes:'Ações',
    editar:'Editar', excluir:'Excluir', anterior:'Anterior', pagina:'Página {page} de {pages}', seguinte:'Seguinte',
    borrarTitle:'Excluir movimento?', borrarMsg:'Se elimina el registro de {tipo} por {monto} del {fecha}.', borrarLabel:'Excluir',
    moduloDisabled:'Módulo não habilitado', moduloTxt:'O módulo de finanças ainda não está ativado no servidor.',
    loadError:'Erro ao carregar finanças', saveOk:'Movimento registrado', saveOkEdit:'Movimento atualizado', saveErr:'Erro ao guardar',
    delOk:'Movimento excluído', delErr:'Erro ao excluir', exportErr:'Não foi possível exportar',
    reqMonto:'Complete o valor e a data', ok:'OK', error:'Erro' },
  en: { title:'Finances', subtitle:'Offerings, tithes and expenses of your church', exportExcel:'Export Excel',
    ingresos:'INCOME THIS MONTH', egresos:'EXPENSES THIS MONTH', saldo:'BALANCE THIS MONTH',
    edit:'Edit movement', add:'Register movement', monto:'Amount', tipo:'Type', fecha:'Date', desc:'Description',
    anonimo:'Anonymous (do not show who gave)', cancelEdit:'Cancel editing', saving:'Saving…', save:'Save changes', addMove:'Add movement',
    mes:'Month', filtroTipo:'Type', todos:'All', registros:'records', noMoves:'No movements in this period.',
    fechaCol:'Date', tipoCol:'Type', concepto:'Concept', autor:'Author', amount:'Amount', acciones:'Actions',
    editar:'Edit', borrar:'Delete', anterior:'Previous', pagina:'Page {page} of {pages}', siguiente:'Next',
    borrarTitle:'Delete movement?', borrarMsg:'Se elimina el registro de {tipo} por {monto} del {fecha}.', borrarLabel:'Delete',
    moduloDisabled:'Module not enabled', moduloTxt:'The finance module is not yet enabled on the server.',
    loadError:'Error loading finances', saveOk:'Movement registered', saveOkEdit:'Movement updated', saveErr:'Error saving',
    delOk:'Movement deleted', delErr:'Error deleting', exportErr:'Could not export',
    reqMonto:'Complete amount and date', ok:'OK', error:'Error' },
}

function hoyISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function rangoMes(mes) {
  const [y, m] = mes.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return { desde: `${mes}-01`, hasta: `${mes}-${String(last).padStart(2, '0')}` }
}

export default function Finanzas() {
  const user = getUser()
  const puedeBorrar = user?.rol === 'PASTOR_GENERAL'
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [porTipo, setPorTipo] = useState([])
  const [currency, setCurrency] = useState('ARS')
  const [lang, setLang] = useState('es')
  const [mes, setMes] = useState(hoyISO().slice(0, 7))
  const [tipoFiltro, setTipoFiltro] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [fuera, setFuera] = useState(false)
  const [form, setForm] = useState({ monto: '', tipo: 'OFRENDA', fecha: hoyISO(), descripcion: '', anonimo: true })
  const t = makeI18n(FIN_I18N)
  const [editandoId, setEditandoId] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [aBorrar, setABorrar] = useState(null)

  const fmt = useMemo(
    () => new Intl.NumberFormat(lang === 'pt' ? 'pt-BR' : lang === 'en' ? 'en-US' : 'es-AR', { style: 'currency', currency }),
    [lang, currency]
  )
  const tiposOpciones = useMemo(() => [...new Set([...TIPOS_BASE, ...porTipo.map(t => t.tipo).filter(Boolean)])], [porTipo])
  const ingresos = porTipo.filter(t => t.tipo !== 'EGRESO').reduce((s, t) => s + Number(t.subtotal || 0), 0)
  const egresos = porTipo.filter(t => t.tipo === 'EGRESO').reduce((s, t) => s + Number(t.subtotal || 0), 0)

  async function cargar() {
    setCargando(true)
    setError('')
    try {
      const { desde, hasta } = rangoMes(mes)
      const qs = new URLSearchParams({ page: String(page), limit: '30', desde, hasta })
      if (tipoFiltro) qs.set('tipo', tipoFiltro)
      const r = await apiFetch(`/finanzas?${qs}`)
      setItems(r.data || [])
      setTotal(r.total || 0)
      setPages(r.pages || 1)
      setPorTipo(r.porTipo || [])
      if (r.currency) setCurrency(r.currency)
      if (r.lang) setLang(r.lang)
      setFuera(false)
    } catch (e) {
      if (e.status === 404) setFuera(true)
      else setError(e.message || t('loadError'))
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [page, mes, tipoFiltro])

  function cambiarMes(v) { setMes(v); setPage(1) }
  function cambiarTipo(v) { setTipoFiltro(v); setPage(1) }

  async function guardar(e) {
    e.preventDefault()
    const monto = Number(form.monto)
    if (!monto || monto <= 0 || !form.fecha) { toast.error(t('reqMonto')); return }
    setGuardando(true)
    try {
      const payload = { monto, tipo: form.tipo, fecha: form.fecha, descripcion: form.descripcion, anonimo: !!form.anonimo }
      if (editandoId) {
        await apiFetch(`/finanzas/${editandoId}`, { method: 'PUT', body: JSON.stringify(payload) })
        toast.success(t('saveOkEdit'))
      } else {
        await apiFetch('/finanzas', { method: 'POST', body: JSON.stringify(payload) })
        toast.success(t('saveOk'))
      }
      setForm({ monto: '', tipo: 'OFRENDA', fecha: hoyISO(), descripcion: '', anonimo: true })
      setEditandoId(null)
      cargar()
    } catch (err) {
      toast.error(err.message || t('saveErr'))
    } finally {
      setGuardando(false)
    }
  }

  function editar(f) {
    setEditandoId(f.id)
    setForm({ monto: String(f.monto), tipo: f.tipo || 'OFRENDA', fecha: f.fecha || hoyISO(), descripcion: f.descripcion || '', anonimo: !!f.anonimo })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function borrar() {
    if (!aBorrar) return
    try {
      await apiFetch(`/finanzas/${aBorrar.id}`, { method: 'DELETE' })
      toast.success(t('delOk'))
      setABorrar(null)
      cargar()
    } catch (err) {
      toast.error(err.message || t('delErr'))
    }
  }

  async function exportar() {
    try {
      const { desde, hasta } = rangoMes(mes)
      const r = await fetch(`${getApiUrl()}/finanzas/export?desde=${desde}&hasta=${hasta}`, { headers: { Authorization: `Bearer ${getAuthToken()}` } })
      if (!r.ok) { toast.error(t('exportErr')); return }
      const b = await r.blob()
      const u = URL.createObjectURL(b)
      const a = document.createElement('a')
      a.href = u; a.download = `finanzas-${mes}.xlsx`; a.click()
      URL.revokeObjectURL(u)
    } catch { toast.error(t('exportErr')) }
  }

  if (fuera) {
    return (
      <Layout>
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-title)' }}>Módulo no habilitado</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>El módulo de finanzas todavía no está activado en el servidor.</p>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <TerminosGate modulo="finanzas" onAceptado={() => cargar()}>
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">{t('title')}</h1>
            <p className="page-subtitle">{t('subtitle')}</p>
          </div>
          <div className="page-actions">
            <button type="button" className="btn btn-ghost" onClick={exportar}><Icons.Reports size={16} /> {t('exportExcel')}</button>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12 }}>
          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>{t('ingresos')}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--c-success)' }}>{fmt.format(ingresos)}</div>
          </div>
          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>{t('egresos')}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--c-danger)' }}>{fmt.format(egresos)}</div>
          </div>
          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>{t('saldo')}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text)' }}>{fmt.format(ingresos - egresos)}</div>
          </div>
        </div>

        <form className="card" onSubmit={guardar} style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontFamily: 'var(--font-title)' }}>{editandoId ? t('edit') : t('add')}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, alignItems: 'end' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>{t('monto')}
              <input className="form-input" type="number" min="0" step="any" value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} required />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>{t('tipo')}
              <select className="form-input" value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })}>
                {tiposOpciones.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>{t('fecha')}
              <input className="form-input" type="date" value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} required />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>{t('desc')}
              <input className="form-input" type="text" placeholder="Ofrenda domingo, material, etc." value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} />
            </label>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.anonimo} onChange={e => setForm({ ...form, anonimo: e.target.checked })} style={{ width: 17, height: 17, accentColor: 'var(--primary)' }} />
              {t('anonimo')}
            </label>
            <span style={{ flex: 1 }} />
            {editandoId && <button type="button" className="btn btn-ghost" onClick={() => { setEditandoId(null); setForm({ monto: '', tipo: 'OFRENDA', fecha: hoyISO(), descripcion: '', anonimo: true }) }}>{t('cancelEdit')}</button>}
            <button type="submit" className="btn btn-primary" disabled={guardando}>{guardando ? t('saving') : editandoId ? t('save') : t('addMove')}</button>
          </div>
        </form>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>{t('mes')}
            <input className="form-input" type="month" value={mes} onChange={e => cambiarMes(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>{t('filtroTipo')}
            <select className="form-input" value={tipoFiltro} onChange={e => cambiarTipo(e.target.value)}>
              <option value="">{t('todos')}</option>
              {tiposOpciones.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <span style={{ fontSize: 13, color: 'var(--text-muted)', paddingBottom: 10 }}>{total} {t('registros')}</span>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {cargando ? (
            <div style={{ padding: 28, textAlign: 'center' }}><span className="spinner" /></div>
          ) : items.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>{t('noMoves')}</div>
          ) : (
            <div className="table-responsive">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '12px 16px' }}>{t('fechaCol')}</th>
                    <th style={{ padding: '12px 8px' }}>{t('tipoCol')}</th>
                    <th style={{ padding: '12px 8px' }}>{t('concepto')}</th>
                    <th style={{ padding: '12px 8px' }}>{t('autor')}</th>
                    <th style={{ padding: '12px 8px', textAlign: 'right' }}>{t('montoCol')}</th>
                    <th style={{ padding: '12px 16px' }}><span className="sr-only">{t('acciones')}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(f => (
                    <tr key={f.id} style={{ borderTop: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>{f.fecha}</td>
                      <td style={{ padding: '10px 8px' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 20, background: f.tipo === 'EGRESO' ? 'var(--c-danger-bg)' : 'var(--primary-soft)', color: f.tipo === 'EGRESO' ? 'var(--c-danger)' : 'var(--primary)' }}>{f.tipo}</span>
                      </td>
                      <td style={{ padding: '10px 8px' }}>{f.descripcion || f.cultoNombre || '—'}{f.cultoNombre && f.descripcion ? <span style={{ color: 'var(--text-muted)' }}> · {f.cultoNombre}</span> : null}</td>
                      <td style={{ padding: '10px 8px', color: 'var(--text-muted)' }}>{f.anonimo ? 'Anónimo' : (f.autorNombre || '—')}</td>
                      <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: f.tipo === 'EGRESO' ? 'var(--c-danger)' : 'var(--c-success)', whiteSpace: 'nowrap' }}>
                        {f.tipo === 'EGRESO' ? '- ' : ''}{fmt.format(Number(f.monto || 0))}
                      </td>
                      <td style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => editar(f)}>{t('editar')}</button>
                        {puedeBorrar && <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--c-danger)' }} onClick={() => setABorrar(f)}>{t('borrar')}</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>{t('anterior')}</button>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t('pagina').replace('{page}', page).replace('{pages}', pages)}</span>
          <button type="button" className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage(p => Math.min(pages, p + 1))}>{t('siguiente')}</button>
        </div>

        <ConfirmModal
          open={!!aBorrar}
          onClose={() => setABorrar(null)}
          onConfirm={borrar}
          danger
          title={t('borrarTitle')}
          message={aBorrar ? t('borrarMsg').replace('{tipo}', aBorrar.tipo || '').replace('{monto}', fmt.format(Number(aBorrar.monto || 0))).replace('{fecha}', aBorrar.fecha || '') : ''}
          confirmLabel={t('borrarLabel')}
        />
      </div>
      </TerminosGate>
    </Layout>
  )
}
