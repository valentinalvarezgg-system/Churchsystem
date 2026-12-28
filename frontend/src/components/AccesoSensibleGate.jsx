import { useCallback, useEffect, useState } from 'react'
import Layout from './Layout.jsx'
import SolicitudAcceso, { NOMBRES_MODULOS } from './SolicitudAcceso.jsx'
import { apiFetch } from '../services/api.js'

// Bloquea el módulo hasta que el backend confirme acceso aprobado.
// Ahora también soporta la regla de los 30 días (verificar/:modulo devuelve needsRenewal).
export default function AccesoSensibleGate({ modulo, children }) {
  const [acceso, setAcceso] = useState(null)   // true | false | null (cargando)
  const [solicitud, setSolicitud] = useState(null) // objeto solicitud o null
  const [needsRenewal, setNeedsRenewal] = useState(false)
  const [modal, setModal] = useState(false)

  const verificar = useCallback(async () => {
    setAcceso(null)
    setSolicitud(null)
    setNeedsRenewal(false)
    try {
      const r = await apiFetch(`/acceso-sensible/verificar/${modulo}`)
      // r = { ok: true, acceso: boolean, needsRenewal?: boolean, solicitud?: object }
      setAcceso(r.acceso)
      setSolicitud(r.solicitud || null)
      setNeedsRenewal(!!r.needsRenewal)
    } catch (err) {
      setAcceso(null)
      setSolicitud(null)
      setNeedsRenewal(false)
    }
  }, [modulo])

  useEffect(() => { verificar() }, [verificar])

  if (acceso === true) return children

  const titulo = NOMBRES_MODULOS[modulo] || modulo

  // Determinar el estado visual
  const esBloqueadoSinRenovacion = acceso === false && !solicitud && !needsRenewal
  const esPendiente = acceso === false && !!solicitud && !needsRenewal
  const esRenovacionNecesaria = needsRenewal

  return (
    <Layout title={titulo}>
      <div className="card" style={{ textAlign: 'center', padding: 40, maxWidth: 560, margin: '0 auto' }}>
        {acceso === null && (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Verificando acceso…</p>
        )}
        {acceso === null && (
          <p style={{ color: 'var(--text-muted)', margin: '0 0 20px' }}>Revisá tu conexión e intentá nuevamente.</p>
        )}
        {esRenovacionNecesaria && (
          <>
            <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-title)' }}>Aprobación vencida</h2>
            <p style={{ color: 'var(--text-muted)', margin: '0 0 20px', lineHeight: 1.6 }}>
              La aprobación de {titulo} venció 30 días atrás. Podés renovarla enviando una nueva justificación.
            </p>
            <button className="btn btn-primary" onClick={() => setModal(true)}>Renovar acceso</button>
          </>
        )}
        {esBloqueadoSinRenovacion && (
          <>
            <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-title)' }}>Acceso restringido</h2>
            <p style={{ color: 'var(--text-muted)', margin: '0 0 20px', lineHeight: 1.6 }}>
              {titulo} contiene información sensible de la iglesia. Necesitás la aprobación del pastor o secretario para acceder.
            </p>
            <button className="btn btn-primary" onClick={() => setModal(true)}>Solicitar acceso</button>
          </>
        )}
        {esPendiente && (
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
        onEnviada={() => { setModal(false); setAcceso(false); setSolicitud(null) }}
      />
    </Layout>
  )
}