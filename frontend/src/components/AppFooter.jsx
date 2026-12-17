import { useNavigate } from 'react-router-dom'
import Icons from './Icons.jsx'
import { EMAILS } from '../utils/legal.js'
import { APP_VERSION_LABEL } from '../version.js'

const SOCIALS = [
  { label: 'Soporte', Icon: Icons.Mail, href: `mailto:${EMAILS.soporte}` },
  { label: 'Sitio web', Icon: Icons.Globe, href: 'https://churchsystem.com.ar' },
  { label: 'Seguridad', Icon: Icons.Shield, href: `mailto:${EMAILS.seguridad}` },
  { label: 'Contacto', Icon: Icons.MessageSquare, href: `mailto:${EMAILS.contacto}` },
]

const LINKS = [
  { label: 'Dashboard', to: '/' },
  { label: 'Personas', to: '/personas' },
  { label: 'Grupos', to: '/grupos' },
  { label: 'Calendario', to: '/calendario' },
  { label: 'Configuración', to: '/configuracion' },
]

export default function AppFooter() {
  const navigate = useNavigate()
  const go = (to) => (e) => { e.preventDefault(); navigate(to) }
  return (
    <footer className="app-footer">
      <div className="app-footer-wave" aria-hidden="true">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
          <path fill="color-mix(in srgb, var(--primary) 14%, transparent)" d="M0,224L48,208C96,192,192,160,288,160C384,160,480,192,576,208C672,224,768,224,864,208C960,192,1056,160,1152,160C1248,160,1344,192,1392,208L1440,224L1440,320L0,320Z" />
          <path fill="color-mix(in srgb, var(--primary) 22%, transparent)" d="M0,288L48,272C96,256,192,224,288,224C384,224,480,256,576,272C672,288,768,288,864,272C960,256,1056,224,1152,224C1248,224,1344,256,1392,272L1440,288L1440,320L0,320Z" />
        </svg>
      </div>
      <div className="app-footer-section">
        <ul className="app-footer-socials">
          {SOCIALS.map(({ label, Icon, href }) => (
            <li key={label}>
              <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" data-tooltip={label} aria-label={label}>
                <Icon size={19} />
              </a>
            </li>
          ))}
        </ul>
        <ul className="app-footer-links">
          {LINKS.map(l => (
            <li key={l.to}><a href={l.to} onClick={go(l.to)}>{l.label}</a></li>
          ))}
          <li><a href="/terminos" onClick={go('/terminos')}>Términos</a></li>
          <li><a href="/privacidad" onClick={go('/privacidad')}>Privacidad</a></li>
        </ul>
        <p className="app-footer-legal">© {new Date().getFullYear()} Church System {APP_VERSION_LABEL} · Gestión Pastoral Inteligente</p>
      </div>
    </footer>
  )
}
