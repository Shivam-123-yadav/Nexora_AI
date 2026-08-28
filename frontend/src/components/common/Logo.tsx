interface LogoProps {
  size?: number
  showWordmark?: boolean
  className?: string
}

export default function Logo({ size = 28, showWordmark = true, className = '' }: LogoProps) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="nexoraMark" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7C5CFC" />
            <stop offset="1" stopColor="#33E6C8" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="4.2" fill="url(#nexoraMark)" />
        <g stroke="url(#nexoraMark)" strokeWidth="1.6" strokeLinecap="round">
          <line x1="20" y1="20" x2="20" y2="5" opacity="0.9" />
          <line x1="20" y1="20" x2="32" y2="13" opacity="0.7" />
          <line x1="20" y1="20" x2="32" y2="27" opacity="0.5" />
          <line x1="20" y1="20" x2="20" y2="35" opacity="0.7" />
          <line x1="20" y1="20" x2="8" y2="27" opacity="0.9" />
          <line x1="20" y1="20" x2="8" y2="13" opacity="0.6" />
        </g>
        <circle cx="20" cy="5" r="2.2" fill="#F3F2F8" />
        <circle cx="32" cy="13" r="2.2" fill="#F3F2F8" opacity="0.85" />
        <circle cx="32" cy="27" r="2.2" fill="#F3F2F8" opacity="0.7" />
        <circle cx="20" cy="35" r="2.2" fill="#33E6C8" />
        <circle cx="8" cy="27" r="2.2" fill="#F3F2F8" opacity="0.85" />
        <circle cx="8" cy="13" r="2.2" fill="#F3F2F8" opacity="0.7" />
      </svg>
      {showWordmark && (
        <span className="font-display font-semibold text-[1.15rem] tracking-tight text-text">
          Nexora <span className="text-nova">AI</span>
        </span>
      )}
    </div>
  )
}
