// Shared rules for sensitive modules (finanzas, reportes, exports).
export const ACCESO_SENSIBLE_DIAS = 30
export const APROBADORES_SENSIBLES = ['PASTOR_GENERAL', 'SECRETARIO', 'CONSOLIDACION']

export function esAprobadorSensible(user) {
  return APROBADORES_SENSIBLES.includes(user?.rol)
}
