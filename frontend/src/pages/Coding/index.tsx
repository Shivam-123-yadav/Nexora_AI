import { Play, GitBranch, Sparkles } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'

const code = `def calculate_credits(task_type: str, tokens: int) -> int:
    """Estimate credit cost for a Nexora task."""
    base = {
        "chat": 1,
        "research": 5,
        "image": 5,
        "coding": 3,
    }.get(task_type, 2)

    scale = max(1, tokens // 1000)
    return base * scale`

const suggestions = [
  'Add type hints for the return of unknown task types',
  'Write a pytest covering the edge case tokens = 0',
  'Extract the base-cost map into a constants module',
]

export default function Coding() {
  return (
    <div className="mx-auto max-w-6xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Coding workspace"
        title="Coding"
        description="Generate, debug, refactor and test code with an agent that explains every change."
        action={<Button variant="secondary" icon={<GitBranch size={16} />}>Connect repository</Button>}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="font-mono text-xs text-text-faint">billing/credits.py</span>
            <Button size="sm" variant="secondary" icon={<Play size={13} />}>Run</Button>
          </div>
          <pre className="p-5 overflow-x-auto text-[0.8rem] leading-relaxed font-mono text-[#c9c8d9]">
            <code>{code}</code>
          </pre>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={14} className="text-nova" />
              <h3 className="font-display text-sm font-semibold text-text">Coding Agent suggests</h3>
            </div>
            <div className="space-y-2.5">
              {suggestions.map((s) => (
                <div key={s} className="rounded-lg border border-border px-3 py-2.5 text-xs text-text-muted hover:border-nova/40 transition-colors cursor-pointer">
                  {s}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-display text-sm font-semibold text-text mb-3">Test results</h3>
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-muted">3 passed</span>
              <Badge tone="signal">100% coverage</Badge>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
