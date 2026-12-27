import { useState } from 'react'
import Modal from './Modal.jsx'
import { apiFetch } from '../services/api.js'
import { toast } from './Toast.jsx'

export const NOMBRES_MODULOS = {
  finanzas: 'Finanzas',
  reportes: 'Reportes',
  'export-personas': 'Exportación de personas',
}

export default function SolicitudAcceso({ modulo, open, onClose, onEnviada }) {
  const [justificacion, setJustificacion] = useState('')
  const [acepta, setAcepta] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function solicitar() {
    if (!acepta) {
      toast.error('Debe aceptar la responsabilidad para continuar')
      return
    }
    setEnviando(true)
    try {
      await apiFetch('/acceso-sensible/solicitar', {
        method: 'POST',
        body: JSON.stringify({ modulo, justificacion, aceptaResponsabilidad: true }),
      })
      toast.success('Solicitud enviada. Espere la aprobación del pastor o secretario.')
      setJustificacion('')
      setAcepta(false)
      onEnviada?.()
    } catch (err) {
      toast.error(err.message || 'Error al enviar la solicitud')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Acceso a ${NOMBRES_MODULOS[modulo] || modulo}`}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose} disabled={enviando}>Cancelar</button>
        <button className="btn btn-primary" onClick={solicitar} disabled={enviando || !acepta}>
          {enviando ? 'Enviando...' : 'Solicitar acceso'}
        </button>
      </>}
    >
      <p style={{ color: 'var(--text-2)', fontSize: 14, lineHeight: 1.6, marginTop: 0 }}>
        Este módulo contiene información sensible de la iglesia. Para acceder necesita la aprobación del pastor o secretario de su iglesia.
      </p>
      <label htmlFor="solicitud-justificacion" style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--text-2)', marginBottom: 6 }}>
        Justificación
      </label>
      <textarea
        id="solicitud-justificacion"
        className="input"
        value={justificacion}
        onChange={e => setJustificacion(e.target.value)}
        placeholder="¿Por qué necesita acceder a este módulo?"
        rows={3}
        style={{ width: '100%', resize: 'vertical' }}
      />
      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 16, fontSize: 13, color: 'var(--text-2)', cursor: 'pointer' }}>
        <input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} style={{ marginTop: 2 }} />
        <span>Confirmo que me hago responsable del acceso a información sensible de la iglesia</span>
      </label>
    </Modal>
  )
}
