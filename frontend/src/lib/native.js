// Detección de webview Capacitor (Android/iOS).
// shortcut: el fallback por origen cubre el arranque antes de que el bridge
// inyecte window.Capacitor — androidScheme=https://localhost, iOS=capacitor://
// En web real el hostname nunca es localhost+https, así que no hay falsos positivos.
export function isNativeApp() {
  if (typeof window === 'undefined') return false
  if (window.Capacitor?.isNativePlatform?.() === true) return true
  const { protocol, hostname } = window.location
  return protocol === 'capacitor:' || (protocol === 'https:' && hostname === 'localhost')
}
