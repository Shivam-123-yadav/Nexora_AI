import { Eyebrow } from '@/components/ui/Card'
import { orchestratorSteps } from '@/constants/agents'

export default function OrchestratorSection() {
  return (
    <section id="orchestrator" className="border-t border-border-soft py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="max-w-2xl">
          <Eyebrow>The orchestrator</Eyebrow>
          <h2 className="mt-4 font-display text-3xl md:text-4xl font-semibold tracking-tight text-text">
            You give the goal. Nexora runs the pipeline.
          </h2>
          <p className="mt-4 text-text-muted leading-relaxed">
            Every request — simple or complex — moves through the same seven-step
            pipeline before it reaches you, so the result you get has already been checked.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4">
          {orchestratorSteps.map((step, i) => (
            <div key={step} className="bg-ink px-5 py-7 hover:bg-surface transition-colors">
              <span className="font-mono text-xs text-text-faint">{String(i + 1).padStart(2, '0')}</span>
              <p className="mt-3 font-display text-sm font-medium text-text">{step}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-nova/20 bg-nova-soft px-6 py-4 text-sm text-text-muted">
          If a provider fails mid-task, Nexora automatically falls back to the next best
          model — you never see a raw error.
        </div>
      </div>
    </section>
  )
}
