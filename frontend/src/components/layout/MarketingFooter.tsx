import { Link } from 'react-router-dom'
import Logo from '@/components/common/Logo'
import { AtSign, Link2, Code2 } from 'lucide-react'

const columns = [
  {
    title: 'Product',
    links: ['Orchestrator', 'AI Council', 'Agents', 'Workflows', 'Pricing'],
  },
  {
    title: 'Studio',
    links: ['Documents', 'Research', 'Coding', 'Image', 'Audio & Video'],
  },
  {
    title: 'Company',
    links: ['About', 'Careers', 'Blog', 'Contact'],
  },
  {
    title: 'Legal',
    links: ['Privacy policy', 'Terms of service', 'Security'],
  },
]

export default function MarketingFooter() {
  return (
    <footer className="border-t border-border-soft bg-ink">
      <div className="mx-auto max-w-7xl px-5 md:px-8 py-14">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-6">
          <div className="col-span-2">
            <Logo />
            <p className="mt-4 text-sm text-text-faint max-w-xs">
              One goal. Every AI. One finished result. Built in India, for the way people actually work.
            </p>
            <div className="mt-5 flex gap-3">
              {[AtSign, Link2, Code2].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-faint hover:text-text hover:border-nova/50 transition-colors"
                >
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="font-display text-sm font-medium text-text mb-3">{col.title}</h4>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l}>
                    <a href="#" className="text-sm text-text-faint hover:text-text transition-colors">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-border-soft pt-6">
          <p className="text-xs text-text-faint">© 2026 Nexora AI. All rights reserved.</p>
          <Link to="/register" className="text-xs text-signal hover:underline">
            Launching in India — join the early access →
          </Link>
        </div>
      </div>
    </footer>
  )
}
