import os from 'node:os'

// Direcciones que pertenecen a esta misma computadora (loopback + interfaces
// locales). Se usan para distinguir el equipo servidor de los clientes de la LAN.
export function localAddresses () {
  const out = new Set(['127.0.0.1', '::1'])
  try {
    for (const list of Object.values(os.networkInterfaces())) {
      for (const nic of list || []) {
        if (nic && nic.address) out.add(nic.address)
      }
    }
  } catch {}
  return out
}

export function isLocalAddress (value) {
  const addr = String(value || '').replace(/^::ffff:/, '').trim()
  if (!addr) return false
  if (addr === '127.0.0.1' || addr === '::1') return true
  return localAddresses().has(addr)
}

export function isLocalRequest (req) {
  const raw = String(req?.socket?.remoteAddress || req?.connection?.remoteAddress || '')
  if (!isLocalAddress(raw)) return false

  // Si hay un proxy/túnel delante, el origen real viene en estas cabeceras.
  // Un pedido exterior no debe pasar el modo "solo este equipo" aunque el
  // túnel lo entregue desde 127.0.0.1.
  const directHeaders = [
    req?.headers?.['cf-connecting-ip'],
    req?.headers?.['x-real-ip'],
  ].filter(Boolean)
  for (const value of directHeaders) {
    if (!isLocalAddress(value)) return false
  }
  const forwarded = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim()
  if (forwarded && !isLocalAddress(forwarded)) return false

  return true
}
