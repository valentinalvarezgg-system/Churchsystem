export type Role = 'PASTOR_GENERAL' | 'PASTOR_CULTO' | 'CONSOLIDACION' | 'STAFF' | 'LIDER'

export const APP_ROLES: Role[] = ['PASTOR_GENERAL', 'PASTOR_CULTO', 'CONSOLIDACION', 'STAFF', 'LIDER']
export const MANAGEMENT_ROLES: Role[] = ['PASTOR_GENERAL', 'PASTOR_CULTO', 'CONSOLIDACION', 'STAFF']
export const ADMIN_ROLES: Role[] = ['PASTOR_GENERAL']
export const AUDIT_ROLES: Role[] = ['PASTOR_GENERAL', 'CONSOLIDACION']
export const INVENTORY_MANAGER_ROLES: Role[] = ['PASTOR_GENERAL', 'PASTOR_CULTO', 'STAFF']

export function canManageInventory(role: Role | string) {
  return INVENTORY_MANAGER_ROLES.includes(role as Role)
}
