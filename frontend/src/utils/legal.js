export const CONTACT_ADMIN_EMAIL = 'admin@churchsystem.com.ar'
export const CONTACT_ALIAS_EMAILS = {
  contacto: 'contacto@churchsystem.com.ar',
  ventas: 'ventas@churchsystem.com.ar',
  soporte: 'soporte@churchsystem.com.ar',
  legal: 'legal@churchsystem.com.ar',
  seguridad: 'seguridad@churchsystem.com.ar',
}
export const EMAILS = {
  ...CONTACT_ALIAS_EMAILS,
  admin: CONTACT_ADMIN_EMAIL,
  privacidad: CONTACT_ALIAS_EMAILS.legal,
  noreply: 'no-reply@send.churchsystem.com.ar',
}
export const CONTACT_CHANNELS = [
  { key: 'soporte', label: 'Soporte general', email: EMAILS.soporte, desc: 'Problemas y consultas técnicas' },
  { key: 'ventas', label: 'Ventas', email: EMAILS.ventas, desc: 'Planes, precios y demos' },
  { key: 'contacto', label: 'Contacto', email: EMAILS.contacto, desc: 'Consultas generales' },
  { key: 'legal', label: 'Legal / Privacidad', email: EMAILS.legal, desc: 'Contratos, datos y baja' },
  { key: 'seguridad', label: 'Seguridad', email: EMAILS.seguridad, desc: 'Vulnerabilidades e incidentes' },
]
export const SITIO = 'https://churchsystem.com.ar'
export const VERSION_LEGAL = '0.2-beta'
export const FECHA_LEGAL = '22 de diciembre de 2026'
export const TEXTOS = {
  checkboxRegistro: 'Acepto los Términos y Condiciones, la Política de Privacidad y la Política de Cookies de Church System.',
  aviso: 'Church System es una herramienta tecnológica de gestión. La organización usuaria es responsable por los datos que carga, los permisos que asigna y las comunicaciones que envía.',
  beta: 'Esta cuenta está en etapa beta. Algunas funciones pueden cambiar o fallar. No uses Church System como único respaldo de información crítica.',
  login: 'Ingresá solo desde dispositivos confiables. Cerrá sesión al terminar en computadoras compartidas.',
}
export default { EMAILS, CONTACT_ALIAS_EMAILS, CONTACT_ADMIN_EMAIL, CONTACT_CHANNELS, SITIO, VERSION_LEGAL, TEXTOS }
