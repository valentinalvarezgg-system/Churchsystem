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

// Chrome nativa sincronizada con el tema de la app (barra de estado del
// sistema: iconos claros sobre fondo oscuro y viceversa). No-op en web.
export async function syncNativeChrome(dark) {
  if (!isNativeApp()) return
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar')
    await StatusBar.setStyle({ style: dark ? Style.Light : Style.Dark })
    await StatusBar.setBackgroundColor({ color: dark ? '#08090D' : '#E9EAEF' })
  } catch {}
}

export async function hideNativeSplash() {
  if (!isNativeApp()) return
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen')
    await SplashScreen.hide({ fadeOutDuration: 250 })
  } catch {}
}

// Vibración táctil suave para acciones clave (tabs, cambio de tema). No-op en web.
export async function hapticTap() {
  if (!isNativeApp()) return
  try {
    const { Haptics, ImpactStyle } = await import('@capacitor/haptics')
    await Haptics.impact({ style: ImpactStyle.Light })
  } catch {}
}
