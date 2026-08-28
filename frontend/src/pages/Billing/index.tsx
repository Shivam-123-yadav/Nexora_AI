import { useEffect, useState } from 'react'
import { Zap, CreditCard, Download } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { billingService, type Plan, type Transaction } from '@/services/billing'
import { ApiError } from '@/services/api'

export default function Billing() {
  const { user, refreshUser } = useAuth()
  const [plans, setPlans] = useState<Plan[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [changingPlan, setChangingPlan] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.allSettled([billingService.getPlans(), billingService.getTransactions()]).then(([plansRes, txRes]) => {
      if (plansRes.status === 'fulfilled') setPlans(plansRes.value)
      if (txRes.status === 'fulfilled') setTransactions(txRes.value)
      setLoading(false)
    })
  }, [])

  const handleChangePlan = async (planId: string) => {
    setError(null)
    setChangingPlan(planId)
    try {
      await billingService.changePlan(planId)
      await refreshUser()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not change plan.')
    } finally {
      setChangingPlan(null)
    }
  }

  if (!user) return null

  return (
    <div className="mx-auto max-w-6xl px-5 md:px-8 py-8">
      <PageHeader eyebrow="Account" title="Billing" description="Manage your plan, credits, and payment history." />

      {error && <p className="mb-4 text-sm text-ember">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-text-muted">Credit balance</span>
            <Zap size={16} className="text-nova" />
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-display text-3xl font-semibold text-text">{user.credits.toLocaleString('en-IN')}</span>
            <span className="text-sm text-text-faint">/ {user.creditLimit.toLocaleString('en-IN')} this cycle</span>
          </div>
          <div className="mt-4 h-2 rounded-full bg-surface-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-nova to-signal"
              style={{ width: `${Math.min(100, (user.credits / user.creditLimit) * 100)}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-text-faint">Resets on the 1st of every month.</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-1">
            <CreditCard size={16} className="text-nova" />
            <span className="text-sm text-text-muted">Current plan</span>
          </div>
          <p className="mt-1 font-display text-xl font-semibold text-text">{user.plan}</p>
        </Card>
      </div>

      <div className="grid gap-5 md:grid-cols-3 mb-8">
        {loading && <p className="text-sm text-text-faint">Loading plans…</p>}
        {plans.map((p) => (
          <Card key={p.id} className={`p-5 ${p.name === user.plan ? 'border-nova/50' : ''}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-text">{p.name}</h3>
              {p.name === user.plan && <Badge tone="nova">Current</Badge>}
            </div>
            <p className="mt-2 text-lg font-display font-semibold text-text">
              {p.price}
              <span className="text-xs text-text-faint font-body"> {p.cadence}</span>
            </p>
            <p className="mt-1.5 text-xs text-text-faint">{p.description}</p>
            <ul className="mt-3 space-y-1">
              {p.features?.map((f) => (
                <li key={f} className="text-[0.7rem] text-text-muted">• {f}</li>
              ))}
            </ul>
            {p.name !== user.plan && (
              <Button
                variant="secondary"
                size="sm"
                className="w-full mt-4"
                disabled={changingPlan === p.id}
                onClick={() => handleChangePlan(p.id)}
              >
                {changingPlan === p.id ? 'Switching…' : 'Switch to this plan'}
              </Button>
            )}
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-semibold text-text">Usage history</h3>
          <Button variant="ghost" size="sm" icon={<Download size={14} />}>Export CSV</Button>
        </div>
        <div className="space-y-1">
          {!loading && transactions.length === 0 && (
            <p className="text-sm text-text-faint text-center py-4">No transactions yet.</p>
          )}
          {transactions.map((t) => (
            <div key={t.id} className="flex items-center justify-between px-1 py-2.5 border-b border-border/60 last:border-0">
              <div>
                <p className="text-sm text-text">{t.description}</p>
                <p className="text-xs text-text-faint mt-0.5">{new Date(t.date).toLocaleString('en-IN')}</p>
              </div>
              <span className={`text-sm font-mono ${t.credits > 0 ? 'text-signal' : 'text-text-muted'}`}>
                {t.credits > 0 ? '+' : ''}
                {t.credits}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
