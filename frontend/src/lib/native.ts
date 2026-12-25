// Detección de webview Capacitor (Android/iOS).
// shortcut: el fallback por origen cubre el arranque antes de que el bridge
// inyecte window.Capacitor — androidScheme=https://localhost, iOS=capacitor://
// En web real el hostname nunca es localhost+https, así que no hay falsos positivos.
export function isNativeApp() {
  if (typeof window === 'undefined') return false
  if ((window as any).Capacitor?.isNativePlatform?.() === true) return true
  const { protocol, hostname } = window.location
  return protocol === 'capacitor:' || (protocol === 'https:' && hostname === 'localhost')
}

// Chrome nativa sincronizada con el tema de la app (barra de estado del
// sistema: iconos claros sobre fondo oscuro y viceversa). No-op en web.
export async function syncNativeChrome(dark: boolean) {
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

// Push nativa (Android vía FCM; iOS requiere APNs de pago, queda fuera).
// Registra el token en el backend y devuelve si el permiso quedó concedido.
export async function registerNativePush(): Promise<boolean> {
  if (!isNativeApp()) return false
  try {
    const { Capacitor } = await import('@capacitor/core')
    if ((Capacitor as any).getPlatform() !== 'android') return false
    const { PushNotifications } = await import('@capacitor/push-notifications')
    let perm = await PushNotifications.checkPermissions()
    if (perm.receive !== 'granted') perm = await PushNotifications.requestPermissions()
    if (perm.receive !== 'granted') return false
    await PushNotifications.addListener('registration', async (token: { value: string }) => {
      try {
        const { apiFetch } = await import('../services/api.js')
        await apiFetch('/notificaciones/device-token', { method: 'POST', body: JSON.stringify({ token: token.value, platform: 'android' }) })
      } catch {}
    })
    await PushNotifications.addListener('pushNotificationReceived', async (n: { body?: string; title?: string }) => {
      try {
        const { toast } = await import('../components/Toast.jsx')
        const msg = n.body || n.title
        if (msg) toast.info(msg)
      } catch {}
    })
    await PushNotifications.addListener('pushNotificationActionPerformed', (a: { notification?: { data?: { url?: string } } }) => {
      const url = a.notification?.data?.url
      if (url && url.startsWith('/')) window.location.href = url
    })
    await PushNotifications.register()
    return true
  } catch { return false }
}
