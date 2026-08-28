import { Gavel, Router, ShieldCheck } from 'lucide-react'
import { Eyebrow } from '@/components/ui/Card'

const items = [
  {
    icon: Gavel,
    title: 'AI Council',
    text: 'For the hard tasks, several models solve the problem independently. An AI judge scores each on accuracy, quality, cost and speed, then hands you the best one.',
  },
  {
    icon: Router,
    title: 'Smart model router',
    text: 'A quick fix and a hard research report don\u2019t need the same model. Nexora reads the task and routes it to the fastest model that can do it well.',
  },
  {
    icon: ShieldCheck,
    title: 'Automatic fallback',
    text: 'If a provider is down or rate-limited, Nexora quietly retries on the next best model. You get a finished result, not an error message.',
  },
]

export default function CouncilSection() {
  return (
    <section className="border-t border-border-soft py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="max-w-2xl">
          <Eyebrow>Built for reliability</Eyebrow>
          <h2 className="mt-4 font-display text-3xl md:text-4xl font-semibold tracking-tight text-text">
            When one model isn't enough, Nexora asks a few.
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {items.map((item) => (
            <div key={item.title} className="rounded-2xl border border-border p-6 bg-surface/40">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-nova-soft border border-nova/30 text-nova">
                <item.icon size={19} />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-text">{item.title}</h3>
              <p className="mt-2 text-sm text-text-faint leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
