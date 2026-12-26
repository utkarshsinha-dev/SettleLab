interface SettleLabLogoProps {
  size?: number
  variant?: 'light' | 'dark'
  showWordmark?: boolean
  subtitle?: string
}

/**
 * Original SettleLab SVG mark: cross-section of a rectangular sedimentation tank
 * depicting horizontal flow, discrete particle settling, and sludge collection.
 */
export function SettleLabLogo({
  size = 24,
  variant = 'light',
  showWordmark = true,
  subtitle,
}: SettleLabLogoProps) {
  const frameStroke = variant === 'dark' ? '#E5EBEF' : '#17242A'
  const flowStroke = variant === 'dark' ? '#93A2AD' : '#58656A'
  const textColor = variant === 'dark' ? '#E5EBEF' : '#17242A'
  const subColor = variant === 'dark' ? '#93A2AD' : '#58656A'

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        lineHeight: 1,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <path
          d="M3 8H6.5V20.5L12.5 26.5H19.5L25.5 20.5V8H29"
          stroke={frameStroke}
          strokeWidth="2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M6.5 12H23.75M25.5 12H28.5"
          stroke="#28758B"
          strokeWidth="1.75"
          strokeLinecap="square"
        />
        <path
          d="M9 15.25H21.5"
          stroke={flowStroke}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M11 15.5L16 21.75"
          stroke="#A3824D"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="2 2"
        />
        <circle cx="16" cy="23" r="1.5" fill="#A3824D" />
      </svg>
      {showWordmark && (
        <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span
            style={{
              fontWeight: 600,
              fontSize: '0.95rem',
              letterSpacing: '-0.015em',
              color: textColor,
            }}
          >
            SettleLab
          </span>
          {subtitle && (
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.65rem',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: subColor,
              }}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  )
}
