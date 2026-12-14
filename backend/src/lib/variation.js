// Variación porcentual entre períodos (para KPIs de stats).
// Bordes: sin período anterior, cualquier valor actual positivo es +100%.
export function variation(current, previous) {
  if (!previous) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 100)
}
