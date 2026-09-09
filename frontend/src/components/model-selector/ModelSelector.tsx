import { useState } from 'react'
import { ChevronDown, Sparkles, Zap, Gavel } from 'lucide-react'
import { clsx } from 'clsx'

const options = [
  { id: 'auto', label: 'Auto-route', desc: 'Nexora picks the best model', icon: Sparkles },
  { id: 'fast', label: 'Fast', desc: 'Quick answers, lower cost', icon: Zap },
  { id: 'council', label: 'AI Council', desc: 'Multiple models, best of three', icon: Gavel },
]

export default function ModelSelector() {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(options[0])

  return (
    <div className="relative z-30">
      <button
        onClick={() => setOpen((o) => !o)}
        type="button"
        className="flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-text transition-colors hover:border-nova/40"
      >
        <selected.icon size={13} className="text-nova" />
        {selected.label}
        <ChevronDown size={13} className="text-text-faint" />
      </button>

      {open && (
        <div className="absolute bottom-full left-0 z-50 mb-2 w-64 rounded-xl border border-border bg-surface p-1.5 shadow-2xl">
          {options.map((o) => (
            <button
              key={o.id}
              onClick={() => {
                setSelected(o)
                setOpen(false)
              }}
              className={clsx(
                'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-white/5 transition-colors',
                selected.id === o.id && 'bg-nova-soft',
              )}
            >
              <o.icon size={15} className="mt-0.5 text-nova shrink-0" />
              <span>
                <span className="block text-sm text-text">{o.label}</span>
                <span className="block text-xs text-text-faint">{o.desc}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
