import { Plus, Play } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'

const steps = ['Research', 'AI Analysis', 'Generate Content', 'Review', 'Export']

const workflows = [
  { name: 'Weekly competitor digest', runs: '32 runs', status: 'Active' },
  { name: 'Blog draft → social snippets', runs: '18 runs', status: 'Active' },
  { name: 'Invoice data extraction', runs: '104 runs', status: 'Paused' },
]

export default function Workflows() {
  return (
    <div className="mx-auto max-w-6xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Automation"
        title="Workflows"
        description="Chain agents into a repeatable pipeline — trigger it manually, on a schedule, or from an event."
        action={<Button icon={<Plus size={16} />}>New workflow</Button>}
      />

      <Card className="p-6 mb-8">
        <h3 className="font-display text-sm font-semibold text-text mb-5">Example: content pipeline</h3>
        <div className="flex flex-wrap items-center gap-2">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className="rounded-xl border border-border bg-surface-2 px-4 py-2.5 text-sm text-text">{s}</div>
              {i < steps.length - 1 && <div className="h-px w-6 bg-border" />}
            </div>
          ))}
        </div>
      </Card>

      <div className="space-y-3">
        {workflows.map((w) => (
          <Card key={w.name} className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-text">{w.name}</p>
              <p className="text-xs text-text-faint mt-0.5">{w.runs}</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={w.status === 'Active' ? 'signal' : 'default'}>{w.status}</Badge>
              <button className="rounded-lg p-2 text-text-faint hover:text-nova hover:bg-white/5 transition-colors" aria-label={`Run ${w.name}`}>
                <Play size={15} />
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
