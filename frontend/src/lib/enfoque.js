const KEY = 'church_enfoque'

export const ENFOQUES = ['SECRETARIA', 'PASTOR', 'LIDER']

export function getEnfoque(user) {
  const v = localStorage.getItem(KEY)
  if (ENFOQUES.includes(v)) return v
  const rol = user?.rol
  if (rol === 'LIDER') return 'LIDER'
  if (rol === 'PASTOR_GENERAL') return 'PASTOR'
  return 'SECRETARIA'
}

export function setEnfoque(v) {
  if (ENFOQUES.includes(v)) localStorage.setItem(KEY, v)
}

export const ENFOQUE_LABELS = {
  SECRETARIA: 'Secretaría / Administración',
  PASTOR: 'Pastor',
  LIDER: 'Líder de área',
}
