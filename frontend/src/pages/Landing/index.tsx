import MarketingHeader from '@/components/layout/MarketingHeader'
import MarketingFooter from '@/components/layout/MarketingFooter'
import Hero from './Hero'
import OrchestratorSection from './OrchestratorSection'
import AgentsSection from './AgentsSection'
import CouncilSection from './CouncilSection'
import StudioSection from './StudioSection'
import PricingSection from './PricingSection'
import CtaSection from './CtaSection'

export default function Landing() {
  return (
    <div className="bg-void">
      <MarketingHeader />
      <Hero />
      <OrchestratorSection />
      <AgentsSection />
      <CouncilSection />
      <StudioSection />
      <PricingSection />
      <CtaSection />
      <MarketingFooter />
    </div>
  )
}
