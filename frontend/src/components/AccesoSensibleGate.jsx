import { useCallback, useEffect, useState } from 'react'
import Layout from './Layout.jsx'
import SolicitudAcceso, { NOMBRES_MODULOS } from './SolicitudAcceso.jsx'
import { apiFetch } from '../services/api.js'

// Bloquea el módulo hasta que el backend confirme acceso aprobado.
export default function AccesoSensibleGate({ modulo, children }) {
  const [estado, setEstado] = useState('cargando')
  const [modal, setModal] = useState(false)

  const verificar = useCallback(async () => {
    setEstado('cargando')
    try {
      const r = await apiFetch(`/acceso-sensible/verificar/${modulo}`)
      setEstado(r.acceso ? 'ok' : r.solicitud ? 'pendiente' : 'bloqueado')
    } catch (err) {
      setEstado(err?.code === 'ACCESO_SENSIBLE_REQUERIDO' ? 'bloqueado' : 'error')
    }
  }, [modulo])

  useEffect(() => { verificar() }, [verificar])

  if (estado === 'ok') return children

  const titulo = NOMBRES_MODULOS[modulo] || modulo
  return (
    <Layout title={titulo}>
      <div className="card" style={{ textAlign: 'center', padding: 40, maxWidth: 560, margin: '0 auto' }}>
        {estado === 'cargando' && (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Verificando acceso…</p>
        )}
        {estado === 'error' && (
          <>
            <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-title)' }}>No se pudo verificar el acceso</h2>
            <p style={{ color: 'var(--text-muted)', margin: '0 0 20px' }}>Revisá tu conexión e intentá nuevamente.</p>
            <button className="btn btn-primary" onClick={verificar}>Reintentar</button>
          </>
        )}
        {estado === 'bloqueado' && (
          <>
            <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-title)' }}>Acceso restringido</h2>
            <p style={{ color: 'var(--text-muted)', margin: '0 0 20px', lineHeight: 1.6 }}>
              {titulo} contiene información sensible de la iglesia. Necesitás la aprobación del pastor o secretario para acceder.
            </p>
            <button className="btn btn-primary" onClick={() => setModal(true)}>Solicitar acceso</button>
          </>
        )}
        {estado === 'pendiente' && (
          <>
            <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-title)' }}>Solicitud pendiente</h2>
            <p style={{ color: 'var(--text-muted)', margin: '0 0 20px', lineHeight: 1.6 }}>
              Ya enviaste una solicitud de acceso a {titulo}. Un pastor o secretario debe aprobarla.
            </p>
            <button className="btn btn-ghost" onClick={verificar}>Actualizar estado</button>
          </>
        )}
      </div>
      <SolicitudAcceso
        modulo={modulo}
        open={modal}
        onClose={() => setModal(false)}
        onEnviada={() => { setModal(false); setEstado('pendiente') }}
      />
    </Layout>
  )
}
