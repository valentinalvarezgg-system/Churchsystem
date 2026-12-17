import BrandLogo from '../components/BrandLogo.jsx'

export default function NotFound() {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', color: 'var(--text)', padding: 24, position: 'relative', overflow: 'hidden',
    }}>
      <div aria-hidden="true" style={{
        position: 'absolute', width: 560, height: 560, borderRadius: '50%', filter: 'blur(120px)',
        opacity: 0.12, background: "color-mix(in srgb, var(--primary) 35%, transparent)", top: -200, right: -100, pointerEvents: 'none',
      }} />
      <div aria-hidden="true" style={{
        position: 'absolute', width: 560, height: 560, borderRadius: '50%', filter: 'blur(120px)',
        opacity: 0.12, background: "color-mix(in srgb, var(--primary) 35%, transparent)", bottom: -220, left: -180, pointerEvents: 'none',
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
          lineHeight: 1, background: 'var(--gradient)',
          WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent',
          marginBottom: 14,
        }}>404</div>
        <h1 style={{ fontFamily: 'var(--font-title)', fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 10px' }}>
          Página no encontrada
        </h1>
        <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--text-2)', margin: '0 0 28px' }}>
          La dirección que buscaste no existe o fue movida. Revisá el enlace o volvé al inicio.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/app/" style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48,
            padding: '12px 22px', borderRadius: 12, fontSize: 15, fontWeight: 700, textDecoration: 'none',
            background: 'var(--gradient)', color: '#fff',
          }}>Abrir la plataforma</a>
          <a href="/" style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 48,
            padding: '12px 22px', borderRadius: 12, fontSize: 15, fontWeight: 700, textDecoration: 'none',
            background: 'rgba(255,255,255,0.06)', color: 'var(--text)', border: '1px solid var(--border)',
          }}>Ir al inicio</a>
        </div>
      </main>
    </div>
  )
}
