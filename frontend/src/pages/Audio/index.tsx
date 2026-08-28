import { Mic, Upload, FileText } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'

const transcript = [
  { speaker: 'Aditya', time: '00:02', text: "Let's finalise the India launch timeline before Friday." },
  { speaker: 'Priya', time: '00:14', text: 'Marketing assets are ready. We just need billing to confirm the ₹ pricing.' },
  { speaker: 'Rohit', time: '00:31', text: "I'll have the pricing table locked by tomorrow morning." },
]

export default function Audio() {
  return (
    <div className="mx-auto max-w-6xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Audio workspace"
        title="Audio"
        description="Transcribe meetings, generate speech, and get summaries with timestamps and speaker labels."
        action={<Button icon={<Upload size={16} />}>Upload audio</Button>}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-text">Transcript</h3>
            <Badge tone="signal">Auto-labeled speakers</Badge>
          </div>
          <div className="space-y-4">
            {transcript.map((t, i) => (
              <div key={i} className="flex gap-3">
                <span className="w-12 shrink-0 text-xs font-mono text-text-faint pt-0.5">{t.time}</span>
                <div>
                  <span className="text-xs font-medium text-nova">{t.speaker}</span>
                  <p className="text-sm text-text-muted mt-0.5 leading-relaxed">{t.text}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-nova-soft text-nova">
              <Mic size={22} />
            </div>
            <p className="mt-3 text-sm text-text">Launch Planning Call.mp3</p>
            <p className="text-xs text-text-faint mt-1">18 min · 3 speakers</p>
          </Card>
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <FileText size={14} className="text-nova" />
              <h3 className="font-display text-sm font-semibold text-text">Meeting summary</h3>
            </div>
            <p className="text-xs text-text-muted leading-relaxed">
              Team aligned on the India launch timeline. Marketing assets are complete;
              billing to confirm rupee pricing by tomorrow.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
