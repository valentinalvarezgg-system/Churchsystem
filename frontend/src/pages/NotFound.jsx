import BrandLogo from '../components/BrandLogo.jsx'
import { makeI18n } from '../lib/i18n.js'

const NF_I18N = {
  es: {
    title404:'Página no encontrada',
    msg:'La dirección que buscaste no existe o fue movida. Revisá el enlace o volvé al inicio.',
    openPlatform:'Abrir la plataforma',
    goHome:'Ir al inicio',
  },
  pt: {
    title404:'Página não encontrada',
    msg:'O endereço que você buscou não existe ou foi movido. Verifique o link ou volte ao início.',
    openPlatform:'Abrir a plataforma',
    goHome:'Ir ao início',
  },
  en: {
    title404:'Page not found',
    msg:'The address you looked for does not exist or has been moved. Check the link or return to the start.',
    openPlatform:'Open the platform',
    goHome:'Go home',
  },
}

export default function NotFound() {
  const t = makeI18n(NF_I18N)
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', color: 'var(--text)', padding: 24, position: 'relative', overflow: 'hidden',
    }}>
      <div aria-hidden="true" style={{
        position: 'absolute', width: 560, height: 560, borderRadius: '50%', filter: 'blur(120px)',
        opacity: 0.12, background: '#6B5CFF', top: -200, right: -100, pointerEvents: 'none',
      }} />
      <div aria-hidden="true" style={{
        position: 'absolute', width: 560, height: 560, borderRadius: '50%', filter: 'blur(120px)',
        opacity: 0.12, background: '#06B6D4', bottom: -220, left: -180, pointerEvents: 'none',
      }} />
      <main style={{
        position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 480, width: '100%',
        background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, padding: '48px 36px',
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <BrandLogo size={56} />
        </div>
        <div style={{
          fontFamily: 'var(--font-title)', fontSize: 88, fontWeight: 800, letterSpacing: '-0.04em',
          lineHeight: 1, background: 'linear-gradient(135deg,#8C72FF,#4C66FF)',
          WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent',
          marginBottom: 14,
        }}>404</div>
        <h1 style={{ fontFamily: 'var(--font-title)', fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 10px' }}>
          {t('title404')}
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--text-2)', margin: '0 0 28px' }}>
          {t('msg')}
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/app/" style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48,
            padding: '12px 22px', borderRadius: 12, fontSize: 15, fontWeight: 700, textDecoration: 'none',
            background: 'linear-gradient(135deg,#6B5CFF,#4845D2)', color: '#fff',
          }}>{t('openPlatform')}</a>
          <a href="/" style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48,
            padding: '12px 22px', borderRadius: 12, fontSize: 15, fontWeight: 700, textDecoration: 'none',
            background: 'rgba(255,255,255,0.06)', color: 'var(--text)', border: '1px solid var(--border)',
          }}>{t('goHome')}</a>
        </div>
      </main>
    </div>
  )
}
