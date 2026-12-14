import React from 'react'
import { Navigate } from 'react-router-dom'
import { getUser, getAuthToken } from '../services/api.js'

export default function ProtectedRoute({ element, roles }) {
  const user = getUser()
  if (!user || !getAuthToken()) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.rol)) return <Navigate to="/" replace />
  // Defensa en profundidad: rutas GODMODE requieren además el flag es_superadmin
  // (la validación real está en el backend — esto solo evita renderizar la página)
  if (roles?.includes('GODMODE') && !user.es_superadmin) return <Navigate to="/" replace />
  return element
}
