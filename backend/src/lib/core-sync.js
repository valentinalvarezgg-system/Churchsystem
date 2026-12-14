// Legacy sql.js sync eliminado: el runtime es PostgreSQL via lib/pg.js.
// shortcut: stubs no-op (el legacy ya no hacía nada: db.js no existe y todo
// caía en catch -> []), se mantienen para no tocar los 29 call sites.
// Cuando volver: si se necesita sync externo real, implementar contra pg.js.
export async function ensureCoreTenantDataSynced() {}
export async function ensureOperationalTenantDataSynced() {}
