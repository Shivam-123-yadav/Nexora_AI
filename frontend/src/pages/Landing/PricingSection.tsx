import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { clsx } from 'clsx'
import { Eyebrow } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { plans } from '@/constants/agents'

export default function PricingSection() {
  return (
    <section id="pricing" className="border-t border-border-soft py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="max-w-2xl mx-auto text-center">
          <Eyebrow>Pricing</Eyebrow>
          <h2 className="mt-4 font-display text-3xl md:text-4xl font-semibold tracking-tight text-text">
            Simple credits. No per-model math.
          </h2>
          <p className="mt-4 text-text-muted leading-relaxed">
            One credit balance across every agent, model and studio. Upgrade when you need more headroom.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3 items-start">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={clsx(
                'rounded-2xl border p-7 relative',
                plan.highlighted
                  ? 'border-nova bg-gradient-to-b from-nova-soft to-surface shadow-[0_0_0_1px_#7c5cfc4d,0_20px_60px_-20px_#7c5cfc4d] md:-translate-y-3'
                  : 'border-border bg-surface/50',
              )}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-7 rounded-full bg-nova px-3 py-1 text-[0.68rem] font-medium text-white">
                  Most popular
                </span>
              )}
              <h3 className="font-display text-lg font-semibold text-text">{plan.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-display text-3xl font-semibold text-text">{plan.price}</span>
                <span className="text-sm text-text-faint">{plan.cadence}</span>
              </div>
              <p className="mt-3 text-sm text-text-faint leading-relaxed">{plan.description}</p>
              <ul className="mt-6 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-text-muted">
                    <Check size={15} className="mt-0.5 shrink-0 text-signal" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link to="/register" className="block mt-7">
                <Button variant={plan.highlighted ? 'primary' : 'secondary'} className="w-full">
                  {plan.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
