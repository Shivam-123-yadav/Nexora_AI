import { TrendingUp, Zap, Bot, Clock } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import StatCard from '@/components/common/StatCard'
import { Card } from '@/components/ui/Card'

const agentUsage = [
  { name: 'Research Agent', pct: 82 },
  { name: 'Coding Agent', pct: 67 },
  { name: 'Writing Agent', pct: 54 },
  { name: 'Document Agent', pct: 41 },
  { name: 'Creative Agent', pct: 33 },
]

const days = [40, 55, 35, 70, 60, 85, 50]

export default function Analytics() {
  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 py-8">
      <PageHeader eyebrow="Insights" title="Analytics" description="How your team is using Nexora, agent by agent." />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard label="Tasks completed" value="412" delta="+24%" deltaTone="up" icon={TrendingUp} />
        <StatCard label="Credits used" value="14,208" delta="This month" icon={Zap} />
        <StatCard label="Most used agent" value="Research" icon={Bot} />
        <StatCard label="Avg. task time" value="46s" delta="-8%" deltaTone="up" icon={Clock} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6">
          <h3 className="font-display text-base font-semibold text-text mb-6">Tasks per day</h3>
          <div className="flex items-end gap-3 h-40">
            {days.map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-nova to-signal"
                  style={{ height: `${h}%` }}
                />
                <span className="text-[0.65rem] text-text-faint">{'MTWTFSS'[i]}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-display text-base font-semibold text-text mb-5">Agent usage share</h3>
          <div className="space-y-4">
            {agentUsage.map((a) => (
              <div key={a.name}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-text-muted">{a.name}</span>
                  <span className="text-text-faint">{a.pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
                  <div className="h-full rounded-full bg-nova" style={{ width: `${a.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
