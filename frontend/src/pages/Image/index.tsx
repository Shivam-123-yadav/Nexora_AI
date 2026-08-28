import { Wand2, Download, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card } from '@/components/ui/Card'
import Button from '@/components/ui/Button'

const gallery = [
  { id: 1, gradient: 'from-nova to-signal' },
  { id: 2, gradient: 'from-[#ff8a5c] to-nova' },
  { id: 3, gradient: 'from-signal to-[#5a41c9]' },
  { id: 4, gradient: 'from-nova-dim to-[#ff8a5c]' },
  { id: 5, gradient: 'from-signal to-nova' },
  { id: 6, gradient: 'from-[#7c5cfc] to-[#33e6c8]' },
]

export default function Image() {
  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Creative studio"
        title="Image"
        description="Generate, edit, and enhance images with the Creative Agent — then keep everything in one gallery."
      />

      <Card className="p-4 mb-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <input
          defaultValue="A minimal orchestrator hub, violet and cyan glow, dark background, product hero shot"
          className="flex-1 rounded-xl bg-surface-2 px-4 py-3 text-sm text-text placeholder:text-text-faint focus:outline-none border border-border focus:border-nova/50"
        />
        <Button icon={<Wand2 size={16} />}>Generate</Button>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {gallery.map((g) => (
          <div key={g.id} className="group relative aspect-square rounded-2xl overflow-hidden border border-border">
            <div className={`h-full w-full bg-gradient-to-br ${g.gradient} opacity-70`} />
            <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-end p-3 gap-2">
              <button className="rounded-lg bg-surface/90 p-2 text-text hover:text-nova transition-colors" aria-label="Regenerate">
                <RefreshCw size={14} />
              </button>
              <button className="rounded-lg bg-surface/90 p-2 text-text hover:text-nova transition-colors" aria-label="Download">
                <Download size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
