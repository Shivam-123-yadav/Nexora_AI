const nodes = [
  { label: 'Research', x: 90, y: 70, delay: '0s' },
  { label: 'Coding', x: 90, y: 190, delay: '0.3s' },
  { label: 'Writing', x: 90, y: 310, delay: '0.6s' },
  { label: 'Image', x: 90, y: 430, delay: '0.9s' },
]

export default function OrchestratorGraphic() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <svg viewBox="0 0 520 500" className="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="line-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7C5CFC" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#7C5CFC" stopOpacity="0.75" />
          </linearGradient>
          <radialGradient id="core-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#33E6C8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#33E6C8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* connecting lines: agent -> core */}
        {nodes.map((n) => (
          <line
            key={n.label}
            x1={n.x + 34}
            y1={n.y}
            x2={252}
            y2={250}
            stroke="url(#line-grad)"
            strokeWidth="1.5"
            className="animate-dash"
          />
        ))}
        {/* core -> result */}
        <line x1={288} y1={250} x2={430} y2={250} stroke="#33E6C8" strokeWidth="1.5" strokeOpacity="0.6" />

        {/* agent nodes */}
        {nodes.map((n) => (
          <g key={n.label} className="animate-float" style={{ animationDelay: n.delay }}>
            <rect x={n.x - 34} y={n.y - 20} width={68} height={40} rx={12} fill="#14151f" stroke="#2a2b3a" />
            <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="11" fill="#f3f2f8" fontFamily="Inter, sans-serif">
              {n.label}
            </text>
          </g>
        ))}

        {/* core */}
        <circle cx={270} cy={250} r={60} fill="url(#core-glow)" opacity="0.5" />
        <circle cx={270} cy={250} r={36} fill="#0d0e17" stroke="#7C5CFC" strokeWidth="1.5" />
        <circle cx={270} cy={250} r={36} fill="none" stroke="#7C5CFC" strokeWidth="1.5" className="animate-pulse-ring" />
        <text x={270} y={246} textAnchor="middle" fontSize="10" fill="#c3b3ff" fontFamily="Space Grotesk, sans-serif">
          NEXORA
        </text>
        <text x={270} y={260} textAnchor="middle" fontSize="8.5" fill="#8f8dab" fontFamily="Inter, sans-serif">
          orchestrator
        </text>

        {/* result node */}
        <g>
          <rect x={432} y={222} width={78} height={56} rx={14} fill="#14151f" stroke="#33E6C8" strokeOpacity="0.5" />
          <text x={471} y={246} textAnchor="middle" fontSize="9.5" fill="#8ff2e2" fontFamily="Inter, sans-serif">
            Finished
          </text>
          <text x={471} y={260} textAnchor="middle" fontSize="9.5" fill="#8ff2e2" fontFamily="Inter, sans-serif">
            result
          </text>
        </g>
      </svg>
    </div>
  )
}
