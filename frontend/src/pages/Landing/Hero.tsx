import { Link } from 'react-router-dom'
import { ArrowRight, PlayCircle } from 'lucide-react'
import Button from '@/components/ui/Button'
import { Eyebrow } from '@/components/ui/Card'
import OrchestratorGraphic from '@/components/common/OrchestratorGraphic'

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-grid">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-nova/20 blur-[140px]" />
      <div className="mx-auto max-w-7xl px-5 md:px-8 pt-16 pb-20 md:pt-24 md:pb-28 relative">
        <div className="grid items-center gap-14 md:grid-cols-2">
          <div>
            <Eyebrow>AI operating system for work</Eyebrow>
            <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold leading-[1.08] tracking-tight text-text">
              One goal.<br />
              Every AI. <span className="text-gradient-nova">One finished result.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base sm:text-lg text-text-muted leading-relaxed">
              Stop choosing models and tools by hand. Tell Nexora what you need done —
              research, code, a document, an image — and its orchestrator plans the task,
              picks the right agents, and hands back a verified, finished result.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-3.5">
              <Link to="/register">
                <Button size="lg" iconRight={<ArrowRight size={18} />}>Start building free</Button>
              </Link>
              <Button variant="outline" size="lg" icon={<PlayCircle size={18} />}>
                See it plan a task
              </Button>
            </div>
            <div className="mt-10 flex items-center gap-6 text-xs text-text-faint">
              <span>No credit card required</span>
              <span className="h-1 w-1 rounded-full bg-border" />
              <span>200 free credits every month</span>
            </div>
          </div>

          <OrchestratorGraphic />
        </div>
      </div>
    </section>
  )
}
