import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Button from '@/components/ui/Button'

export default function CtaSection() {
  return (
    <section className="border-t border-border-soft py-20 md:py-28">
      <div className="mx-auto max-w-4xl px-5 md:px-8 text-center">
        <h2 className="font-display text-3xl md:text-[2.6rem] font-semibold tracking-tight text-text leading-tight">
          Say what you need done.<br />
          <span className="text-gradient-nova">Let Nexora run the rest.</span>
        </h2>
        <p className="mt-5 text-text-muted max-w-lg mx-auto">
          Join the early access cohort ahead of the India launch — 200 free credits
          land in your account the moment you sign up.
        </p>
        <Link to="/register" className="inline-block mt-9">
          <Button size="lg" iconRight={<ArrowRight size={18} />}>Create your workspace</Button>
        </Link>
      </div>
    </section>
  )
}
