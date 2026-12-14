import { useEffect, useMemo, useState } from 'react'
import Layout from '../components/Layout.jsx'
import TerminosGate from '../components/TerminosGate.jsx'
import Icons from '../components/Icons.jsx'
import { apiFetch, getApiUrl, getAuthToken, getUser } from '../services/api.js'
import { toast } from '../components/Toast.jsx'
import { ConfirmModal } from '../components/Modal.jsx'

const TIPOS_BASE = ['OFRENDA', 'DIEZMO', 'EGRESO']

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
      else setError(e.message || 'Error al cargar finanzas')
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
    if (!monto || monto <= 0 || !form.fecha) { toast.error('Completá monto y fecha'); return }
    setGuardando(true)
    try {
      const payload = { monto, tipo: form.tipo, fecha: form.fecha, descripcion: form.descripcion, anonimo: !!form.anonimo }
      if (editandoId) {
        await apiFetch(`/finanzas/${editandoId}`, { method: 'PUT', body: JSON.stringify(payload) })
        toast.success('Movimiento actualizado')
      } else {
        await apiFetch('/finanzas', { method: 'POST', body: JSON.stringify(payload) })
        toast.success('Movimiento registrado')
      }
      setForm({ monto: '', tipo: 'OFRENDA', fecha: hoyISO(), descripcion: '', anonimo: true })
      setEditandoId(null)
      cargar()
    } catch (err) {
      toast.error(err.message || 'Error al guardar')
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
      toast.success('Movimiento eliminado')
      setABorrar(null)
      cargar()
    } catch (err) {
      toast.error(err.message || 'Error al eliminar')
    }
  }

  async function exportar() {
    try {
      const { desde, hasta } = rangoMes(mes)
      const r = await fetch(`${getApiUrl()}/finanzas/export?desde=${desde}&hasta=${hasta}`, { headers: { Authorization: `Bearer ${getAuthToken()}` } })
      if (!r.ok) { toast.error('No se pudo exportar'); return }
      const b = await r.blob()
      const u = URL.createObjectURL(b)
      const a = document.createElement('a')
      a.href = u; a.download = `finanzas-${mes}.xlsx`; a.click()
      URL.revokeObjectURL(u)
    } catch { toast.error('No se pudo exportar') }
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
        <div className="page-header" style={{ marginBottom: 4 }}>
          <div>
            <h1 className="page-title">Finanzas</h1>
            <p className="page-subtitle">Ofrendas, diezmos y egresos de tu iglesia</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={exportar}><Icons.Reports size={16} /> Exportar Excel</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12 }}>
          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>INGRESOS DEL MES</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--c-success)' }}>{fmt.format(ingresos)}</div>
          </div>
          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>EGRESOS DEL MES</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--c-danger)' }}>{fmt.format(egresos)}</div>
          </div>
          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>SALDO DEL MES</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text)' }}>{fmt.format(ingresos - egresos)}</div>
          </div>
        </div>

        <form className="card" onSubmit={guardar} style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 15, fontFamily: 'var(--font-title)' }}>{editandoId ? 'Editar movimiento' : 'Registrar movimiento'}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, alignItems: 'end' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>Monto
              <input className="form-input" type="number" min="0" step="any" value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} required />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>Tipo
              <select className="form-input" value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })}>
                {tiposOpciones.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>Fecha
              <input className="form-input" type="date" value={form.fecha} onChange={e => setForm({ ...form, fecha: e.target.value })} required />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>Descripción
              <input className="form-input" type="text" placeholder="Ofrenda domingo, material, etc." value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} />
            </label>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.anonimo} onChange={e => setForm({ ...form, anonimo: e.target.checked })} style={{ width: 17, height: 17, accentColor: 'var(--primary)' }} />
              Anónimo (no mostrar quién entregó)
            </label>
            <span style={{ flex: 1 }} />
            {editandoId && <button type="button" className="btn btn-ghost" onClick={() => { setEditandoId(null); setForm({ monto: '', tipo: 'OFRENDA', fecha: hoyISO(), descripcion: '', anonimo: true }) }}>Cancelar edición</button>}
            <button type="submit" className="btn btn-primary" disabled={guardando}>{guardando ? 'Guardando…' : editandoId ? 'Guardar cambios' : 'Agregar movimiento'}</button>
          </div>
        </form>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>Mes
            <input className="form-input" type="month" value={mes} onChange={e => cambiarMes(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>Tipo
            <select className="form-input" value={tipoFiltro} onChange={e => cambiarTipo(e.target.value)}>
              <option value="">Todos</option>
              {tiposOpciones.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <span style={{ fontSize: 13, color: 'var(--text-muted)', paddingBottom: 10 }}>{total} registros</span>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {cargando ? (
            <div style={{ padding: 28, textAlign: 'center' }}><span className="spinner" /></div>
          ) : items.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>Sin movimientos en este período.</div>
          ) : (
            <div className="table-responsive">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '12px 16px' }}>Fecha</th>
                    <th style={{ padding: '12px 8px' }}>Tipo</th>
                    <th style={{ padding: '12px 8px' }}>Concepto</th>
                    <th style={{ padding: '12px 8px' }}>Autor</th>
                    <th style={{ padding: '12px 8px', textAlign: 'right' }}>Monto</th>
                    <th style={{ padding: '12px 16px' }}><span className="sr-only">Acciones</span></th>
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
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => editar(f)}>Editar</button>
                        {puedeBorrar && <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--c-danger)' }} onClick={() => setABorrar(f)}>Borrar</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Anterior</button>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Página {page} de {pages}</span>
          <button type="button" className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage(p => Math.min(pages, p + 1))}>Siguiente</button>
        </div>

        <ConfirmModal
          open={!!aBorrar}
          onClose={() => setABorrar(null)}
          onConfirm={borrar}
          danger
          title="¿Borrar movimiento?"
          message={aBorrar ? `Se elimina el registro de ${aBorrar.tipo || ''} por ${fmt.format(Number(aBorrar.monto || 0))} del ${aBorrar.fecha || ''}.` : ''}
          confirmLabel="Borrar"
        />
      </div>
      </TerminosGate>
    </Layout>
  )
}
