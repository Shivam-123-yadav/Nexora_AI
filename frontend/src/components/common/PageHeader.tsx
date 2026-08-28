import type { ReactNode } from 'react'

export default function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
      <div>
        {eyebrow && <span className="text-xs font-mono uppercase tracking-[0.14em] text-signal">{eyebrow}</span>}
        <h2 className="font-display text-xl font-semibold text-text mt-1.5">{title}</h2>
        {description && <p className="text-sm text-text-faint mt-1 max-w-xl">{description}</p>}
      </div>
      {action}
    </div>
  )
}
