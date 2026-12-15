// Logo oficial «Nodo-C» (2026-12-13): tile violeta con la C abierta como
// anillo/orbita y nodo central. El tile usa el token --primary (mismo sistema
// Tahoe en claro y oscuro); anillo y nodo van siempre en blanco.
// La prop `variant` se mantiene por compatibilidad con los usos existentes,
// pero el nuevo pictograma ya no cambia entre temas.
export function BrandMark({ size = 40, className = '', style = {} }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0, ...style }}
      aria-hidden="true"
    >
      <rect x="4" y="4" width="40" height="40" rx="14" style={{ fill: 'var(--primary-fill)' }} />
      <circle
        cx="24"
        cy="24"
        r="13"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="63.5 18.2"
        strokeDashoffset="-9.1"
      />
      <circle cx="24" cy="24" r="5" fill="#FFFFFF" />
    </svg>
  )
}

export default function BrandLogo({
  // Compatibilidad: el pictograma Nodo-C es único para claro/oscuro.
  variant = 'light',
  size = 40,
  wordmark = true,
  subtitle = '',
  title = 'Church System',
  textColor,
  subtitleColor,
  gap = 12,
  align = 'center',
  style = {},
  className = '',
}) {
  const isDefaultTitle = title === 'Church System'
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        gap,
        minWidth: 0,
        ...style,
      }}
    >
      <BrandMark size={size} />
      {wordmark && (
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: size >= 56 ? 26 : size >= 40 ? 18 : 16,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              whiteSpace: 'nowrap',
            }}
          >
            {isDefaultTitle ? (
              <>
                <span
                  style={{
                    fontFamily: 'var(--font-title)',
                    fontWeight: 800,
                    color: textColor || 'var(--text)',
                  }}
                >
                  Church
                </span>{' '}
                <span
                  style={{
                    fontFamily: 'var(--font)',
                    fontWeight: 400,
                    color: subtitleColor || 'var(--text-2)',
                  }}
                >
                  System
                </span>
              </>
            ) : (
              <span
                style={{
                  fontFamily: 'var(--font-title)',
                  fontWeight: 800,
                  color: textColor || 'var(--text)',
                }}
              >
                {title}
              </span>
            )}
          </div>
          {subtitle ? (
            <div
              style={{
                marginTop: 4,
                fontSize: size >= 56 ? 13 : 11,
                lineHeight: 1.25,
                color: subtitleColor || 'var(--text-muted)',
                whiteSpace: 'nowrap',
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
