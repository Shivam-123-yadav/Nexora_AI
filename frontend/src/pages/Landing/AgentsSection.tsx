import { Eyebrow, Badge } from '@/components/ui/Card'
import { agents } from '@/constants/agents'

const toneMap = { nova: 'nova', signal: 'signal', ember: 'ember' } as const

export default function AgentsSection() {
  return (
    <section id="agents" className="border-t border-border-soft py-20 md:py-28 bg-ink">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="max-w-2xl">
          <Eyebrow>The agent bench</Eyebrow>
          <h2 className="mt-4 font-display text-3xl md:text-4xl font-semibold tracking-tight text-text">
            Eight specialists, one interface.
          </h2>
          <p className="mt-4 text-text-muted leading-relaxed">
            Each agent is tuned for one kind of work. The orchestrator decides who gets
            called — you just ask.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {agents.map((agent) => (
            <div
              key={agent.id}
              className="group rounded-2xl border border-border bg-surface/60 p-5 hover:border-nova/40 hover:-translate-y-0.5 transition-all duration-200"
            >
              <Badge tone={toneMap[agent.color]}>{agent.role}</Badge>
              <h3 className="mt-3.5 font-display text-base font-semibold text-text">{agent.name}</h3>
              <p className="mt-2 text-sm text-text-faint leading-relaxed">{agent.description}</p>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {agent.skills.slice(0, 3).map((s) => (
                  <li key={s} className="rounded-md bg-surface-2 px-2 py-1 text-[0.68rem] text-text-muted">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
