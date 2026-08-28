import type { HTMLAttributes } from 'react'
import { clsx } from 'clsx'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        'rounded-2xl border border-border bg-surface/80 backdrop-blur-sm',
        className,
      )}
      {...props}
    />
  )
}

export function Badge({
  className,
  tone = 'default',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: 'default' | 'nova' | 'signal' | 'ember' }) {
  const tones: Record<string, string> = {
    default: 'bg-surface-2 text-text-muted border-border',
    nova: 'bg-nova-soft text-[#c3b3ff] border-nova/30',
    signal: 'bg-signal-soft text-[#8ff2e2] border-signal/30',
    ember: 'bg-[#ff8a5c1a] text-[#ffb28e] border-[#ff8a5c4d]',
  }
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
      {...props}
    />
  )
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-signal">
      <span className="h-1.5 w-1.5 rounded-full bg-signal shadow-[0_0_8px_2px_#33e6c880]" />
      {children}
    </div>
  )
}
