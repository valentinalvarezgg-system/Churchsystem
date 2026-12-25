import {
  readTenantConfig, upsertTenantConfig, removeTenantConfigKeys,
} from '../tenant-config.js'

class TenantError extends Error {
  constructor(code, status, error) {
    super(error)
    this.code = code
    this.status = status
    this.error = error
  }
}

// GET /config o lettura configurazione per iglesia (multi-tenant)
async function getTenantConfig(iglesiaId) {
  if (!iglesiaId) throw new TenantError('IGLESIA_REQUIRED', 400, 'iglesiaId requerido')
  return readTenantConfig(Number(iglesiaId))
}

// Scrittura/upsert di una o più chiavi di configurazione per iglesia
async function setTenantConfig(iglesiaId, values = {}) {
  if (!iglesiaId) throw new TenantError('IGLESIA_REQUIRED', 400, 'iglesiaId requerido')
  const changed = await upsertTenantConfig(Number(iglesiaId), values)
  return { iglesiaId: Number(iglesiaId), changed }
}

// Rimozione di chiavi di configurazione per iglesia
async function removeTenantConfig(iglesiaId, keys = []) {
  if (!iglesiaId) throw new TenantError('IGLESIA_REQUIRED', 400, 'iglesiaId requerido')
  await removeTenantConfigKeys(Number(iglesiaId), keys)
  return { iglesiaId: Number(iglesiaId), removed: keys }
}

export { TenantError, getTenantConfig, setTenantConfig, removeTenantConfig }
