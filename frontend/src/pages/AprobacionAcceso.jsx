import { useEffect, useState } from 'react'
import Layout from '../components/Layout.jsx'
import Modal, { ConfirmModal } from '../components/Modal.jsx'
import { NOMBRES_MODULOS } from '../components/SolicitudAcceso.jsx'
import { apiFetch } from '../services/api.js'
import { toast } from '../components/Toast.jsx'

function fecha(iso) {
  return iso ? new Date(iso).toLocaleDateString('es-AR') : '—'
}

export default function AprobacionAcceso() {
  const [pendientes, setPendientes] = useState([])
  const [aprobadas, setAprobadas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [aRechazar, setARechazar] = useState(null)
  const [motivo, setMotivo] = useState('')
  const [aRevocar, setARevocar] = useState(null)

  async function cargar() {
    try {
      const [p, a] = await Promise.all([
        apiFetch('/acceso-sensible/pendientes'),
        apiFetch('/acceso-sensible/aprobadas'),
      ])
      setPendientes(p.solicitudes || [])
      setAprobadas(a.solicitudes || [])
    } catch (err) {
      toast.error(err.message || 'Error al cargar solicitudes')
    } finally {
      setCargando(false)
    }
  }

  async function post(path, body, okMsg) {
    try {
      await apiFetch(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined })
      toast.success(okMsg)
      cargar()
    } catch (err) {
      toast.error(err.message || 'Error al procesar la solicitud')
    }
  }

  useEffect(() => { cargar() }, [])

  const fila = (s, acciones) => (
    <div key={s.id} style={{ border: '1px solid var(--border)', borderRadius: 'var(--r)', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: 'var(--surface)' }}>
      <div style={{ minWidth: 200, flex: 1 }}>
        <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: 15, marginBottom: 4 }}>
          {s.solicitanteNombre} ({s.solicitanteEmail})
        </div>
        <div style={{ color: 'var(--text-2)', fontSize: 13 }}>
          <strong>Módulo:</strong> {NOMBRES_MODULOS[s.modulo] || s.modulo}
        </div>
        <div style={{ color: 'var(--text-2)', fontSize: 13 }}>
          <strong>Justificación:</strong> {s.justificacion || '—'}
        </div>
        <div style={{ color: 'var(--text-2)', fontSize: 12 }}>
          <strong>Fecha:</strong> {fecha(s.createdAt)}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>{acciones}</div>
    </div>
  )

  return (
    <Layout title="Solicitudes de acceso" subtitle="Aprobá o revocá el acceso a módulos sensibles de tu iglesia.">
      {cargando ? (
        <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-2)' }}>Cargando...</div>
      ) : (
        <>
          <h2 style={{ fontFamily: 'var(--font-title)', fontSize: 18, fontWeight: 700, margin: '0 0 12px', color: 'var(--text)' }}>
            Pendientes
          </h2>
          {pendientes.length === 0 ? (
            <div className="card" style={{ padding: 24, color: 'var(--text-muted)', marginBottom: 24 }}>No hay solicitudes pendientes.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
              {pendientes.map(s => fila(s, <>
                <button className="btn btn-primary btn-sm" onClick={() => post(`/acceso-sensible/${s.id}/aprobar`, null, 'Solicitud aprobada')}>Aprobar</button>
                <button className="btn btn-ghost btn-sm" onClick={() => { setMotivo(''); setARechazar(s) }}>Rechazar</button>
              </>))}
            </div>
          )}

          <h2 style={{ fontFamily: 'var(--font-title)', fontSize: 18, fontWeight: 700, margin: '0 0 12px', color: 'var(--text)' }}>
            Accesos aprobados
          </h2>
          {aprobadas.length === 0 ? (
            <div className="card" style={{ padding: 24, color: 'var(--text-muted)' }}>No hay accesos aprobados.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {aprobadas.map(s => fila(s, <button className="btn btn-danger btn-sm" onClick={() => setARevocar(s)}>Revocar</button>))}
            </div>
          )}
        </>
      )}

      <Modal
        open={!!aRechazar}
        onClose={() => setARechazar(null)}
        title="Rechazar solicitud"
        size="sm"
        footer={<>
          <button className="btn btn-ghost" onClick={() => setARechazar(null)}>Cancelar</button>
          <button
            className="btn btn-danger"
            onClick={() => { post(`/acceso-sensible/${aRechazar.id}/rechazar`, { motivoRechazo: motivo || null }, 'Solicitud rechazada'); setARechazar(null) }}
          >Rechazar</button>
        </>}
      >
        <label htmlFor="motivo-rechazo" style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--text-2)', marginBottom: 6 }}>
          Motivo del rechazo (opcional)
        </label>
        <textarea
          id="motivo-rechazo"
          className="input"
          value={motivo}
          onChange={e => setMotivo(e.target.value)}
          rows={3}
          style={{ width: '100%', resize: 'vertical' }}
        />
      </Modal>

      <ConfirmModal
        open={!!aRevocar}
        onClose={() => setARevocar(null)}
        onConfirm={() => { post(`/acceso-sensible/${aRevocar.id}/revocar`, null, 'Acceso revocado'); setARevocar(null) }}
        title="Revocar acceso"
        message={aRevocar ? `¿Revocar el acceso de ${aRevocar.solicitanteNombre} a ${NOMBRES_MODULOS[aRevocar.modulo] || aRevocar.modulo}?` : ''}
        confirmLabel="Revocar"
        danger
      />
    </Layout>
  )
}
