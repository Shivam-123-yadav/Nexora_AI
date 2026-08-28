import { Clapperboard, Sparkles } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'

const features = [
  'Text to video',
  'Image to video',
  'Automatic subtitle generation',
  'Video summarisation',
]

export default function Video() {
  return (
    <div className="mx-auto max-w-4xl px-5 md:px-8 py-16 text-center">
      <PageHeader
        eyebrow="Early access"
        title="Video"
        description=""
      />
      <Card className="p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-nova-soft text-nova">
          <Clapperboard size={24} />
        </div>
        <h2 className="mt-5 font-display text-2xl font-semibold text-text">Video generation is in early access</h2>
        <p className="mt-3 text-sm text-text-faint max-w-md mx-auto">
          Video workflows use more compute than other studios, so they're credit-metered
          and rolling out gradually. Join the waitlist to get early access.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {features.map((f) => (
            <Badge key={f} tone="nova">{f}</Badge>
          ))}
        </div>
        <Button className="mt-8" icon={<Sparkles size={16} />}>Join the waitlist</Button>
      </Card>
    </div>
  )
}
