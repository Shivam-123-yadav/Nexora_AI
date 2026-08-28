import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Logo from '@/components/common/Logo'
import { Eyebrow } from '@/components/ui/Card'
import OrchestratorGraphic from '@/components/common/OrchestratorGraphic'

export default function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-void">
      <div className="relative hidden lg:flex flex-col justify-between border-r border-border-soft bg-ink px-12 py-10 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-nova/20 blur-[120px]" />
        <Link to="/" className="relative z-10"><Logo /></Link>
        <div className="relative z-10">
          <OrchestratorGraphic />
        </div>
        <div className="relative z-10">
          <Eyebrow>AI operating system for work</Eyebrow>
          <p className="mt-3 max-w-sm text-text-muted text-sm leading-relaxed">
            "One goal. Every AI. One finished result." Nexora plans the task, routes to
            the right models, and verifies the output before you ever see it.
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-16">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" className="lg:hidden inline-block mb-10"><Logo /></Link>
          <h1 className="font-display text-2xl font-semibold text-text">{title}</h1>
          <p className="mt-2 text-sm text-text-faint">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  )
}
