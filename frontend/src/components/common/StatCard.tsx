import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { clsx } from 'clsx'

interface StatCardProps {
  label: string
  value: string
  delta?: string
  deltaTone?: 'up' | 'down' | 'neutral'
  icon: LucideIcon
}

export default function StatCard({ label, value, delta, deltaTone = 'neutral', icon: Icon }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-text-faint">{label}</span>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-nova">
          <Icon size={15} />
        </div>
      </div>
      <div className="mt-3 flex items-end gap-2">
        <span className="font-display text-2xl font-semibold text-text">{value}</span>
        {delta && (
          <span
            className={clsx(
              'mb-0.5 text-xs font-medium',
              deltaTone === 'up' && 'text-signal',
              deltaTone === 'down' && 'text-[#ff8a5c]',
              deltaTone === 'neutral' && 'text-text-faint',
            )}
          >
            {delta}
          </span>
        )}
      </div>
    </Card>
  )
}
