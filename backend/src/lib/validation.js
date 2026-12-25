export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const CODIGO_REGEX = /^\d{6}$/

export function isValidEmail(value) {
  return EMAIL_REGEX.test(String(value || '').trim())
}

export function isValidCodigoVerificacion(value) {
  return CODIGO_REGEX.test(String(value || '').trim())
}

export function cleanEmail(value) {
  return String(value || '').trim().toLowerCase()
}
