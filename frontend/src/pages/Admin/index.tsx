import { useEffect, useState } from 'react'
import {
  Activity, AlertCircle, BarChart3, Bell, CheckCircle2, Clock, CreditCard, FolderKanban, Gauge,
  History, Lightbulb, ListChecks, LogOut, Mail, MessageCircle, RefreshCw, Server, Shield, ShieldCheck,
  Sparkles, TriangleAlert, Users, Wallet, Workflow, X, LifeBuoy, XCircle, Inbox, CircleDollarSign, FileWarning,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { adminService, type AdminAnalyticsOverview, type AdminCreditLedger, type AdminOverview, type AdminTransaction, type AdminUsage, type AdminUser } from '@/services/admin'
import Button from '@/components/ui/Button'
import { Card, Eyebrow } from '@/components/ui/Card'
import AdminConsole from './AdminConsole'

// Flat lookup used for routing/page-title logic — grouping below is purely presentational.
const nav = [
  ['Overview', '/admin', Gauge],
  ['Users', '/admin/users', Users], ['Billing', '/admin/billing', CreditCard], ['Credits', '/admin/credits', Wallet],
  ['Analytics', '/admin/analytics', BarChart3], ['Insights', '/admin/insights', Lightbulb], ['Power Users', '/admin/analytics/power-users', Users],
  ['Notifications', '/admin/notifications', Bell], ['Support', '/admin/support', LifeBuoy], ['Security', '/admin/security', ShieldCheck], ['Audit Logs', '/admin/audit-logs', ListChecks],
  ['AI Usage', '/admin/ai-usage', Activity], ['AI Costs', '/admin/ai-costs', BarChart3], ['Credit Economics', '/admin/credit-economics', Wallet], ['AI Requests', '/admin/ai-requests', ListChecks], ['Provider Errors', '/admin/provider-errors', TriangleAlert], ['AI Jobs', '/admin/ai-jobs', Workflow], ['Providers', '/admin/providers', Sparkles],
  ['Projects & Documents', '/admin/projects', FolderKanban], ['System Health', '/admin/system', Server], ['Settings', '/admin/settings', ShieldCheck],
] as const

const navGroups = [
  { label: 'General', items: ['Overview'] },
  { label: 'Accounts', items: ['Users', 'Billing', 'Credits'] },
  { label: 'Analytics', items: ['Analytics', 'Insights', 'Power Users'] },
  { label: 'Operations', items: ['Notifications', 'Support', 'Security', 'Audit Logs'] },
  { label: 'AI Platform', items: ['AI Usage', 'AI Costs', 'Credit Economics', 'AI Requests', 'Provider Errors', 'AI Jobs', 'Providers'] },
  { label: 'Workspace', items: ['Projects & Documents', 'System Health', 'Settings'] },
] as const

export function LegacyAdminDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [analytics, setAnalytics] = useState<AdminAnalyticsOverview | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [creditLedger, setCreditLedger] = useState<AdminCreditLedger[]>([])
  const [usage, setUsage] = useState<AdminUsage[]>([])
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const page = location.pathname === '/admin/analytics/power-users' ? 'power-users' : location.pathname.split('/')[2] || 'overview'
  const activeLabel = nav.find((item) => item[1] === location.pathname)?.[0] || 'Overview'

  const load = async () => {
    setLoading(true); setError(null)
    try {
      if (page === 'overview') setOverview(await adminService.overview())
      else if (page === 'analytics') setAnalytics(await adminService.analyticsOverview())
      else if (page === 'insights') setPayload(await adminService.analyticsInsights() as unknown as Record<string, unknown>)
      else if (page === 'power-users') setPayload(await adminService.analyticsPowerUsers() as unknown as Record<string, unknown>)
      else if (page === 'notifications') setPayload(await adminService.notifications() as unknown as Record<string, unknown>)
      else if (page === 'support') setPayload(await adminService.support() as unknown as Record<string, unknown>)
      else if (page === 'security') setPayload(await adminService.security() as unknown as Record<string, unknown>)
      else if (page === 'audit-logs') setPayload(await adminService.audit() as unknown as Record<string, unknown>)
      else if (page === 'users') setUsers((await adminService.users()).results)
      else if (page === 'billing') setPayload(await adminService.billing() as unknown as Record<string, unknown>)
      else if (page === 'credits') setCreditLedger((await adminService.credits()).results)
      else if (page === 'ai-usage') setUsage((await adminService.usage()).results)
      else if (page === 'ai-costs') setPayload(await adminService.aiCosts())
      else if (page === 'credit-economics') setPayload(await adminService.creditEconomics() as unknown as Record<string, unknown>)
      else if (page === 'ai-requests') setUsage((await adminService.aiRequests()).results)
      else if (page === 'provider-errors') setPayload(await adminService.providerErrors() as unknown as Record<string, unknown>)
      else if (page === 'ai-jobs') setPayload(await adminService.jobs() as unknown as Record<string, unknown>)
      else if (page === 'providers') setPayload(await adminService.providers() as unknown as Record<string, unknown>)
      else if (page === 'projects') setPayload(await adminService.projects() as unknown as Record<string, unknown>)
      else if (page === 'system') setPayload(await adminService.system() as unknown as Record<string, unknown>)
      else if (page === 'settings') setPayload(await adminService.settings() as unknown as Record<string, unknown>)
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load admin data.') }
    finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [page])

  return <div className="min-h-screen bg-void text-text md:flex">
    <aside className="hidden w-64 shrink-0 border-r border-border-soft bg-surface/80 p-4 md:flex md:flex-col">
      <div className="mb-6 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-nova to-nova/70 text-white shadow-[0_4px_14px_-2px_rgba(124,92,255,0.5)]"><ShieldCheck size={19} /></div>
        <div><p className="font-display font-semibold leading-tight text-white">Nexora Admin</p><p className="text-[0.65rem] text-text-faint">Control center</p></div>
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto pr-1">
        {navGroups.map((group) => <div key={group.label}>
          <p className="px-3 pb-1.5 text-[0.68rem] font-medium text-text-faint">{group.label}</p>
          <div className="space-y-0.5">
            {group.items.map((label) => {
              const entry = nav.find((n) => n[0] === label)
              if (!entry) return null
              const [, to, Icon] = entry
              const isActive = location.pathname === to
              return <button key={to} type="button" onClick={() => navigate(to)}
                className={`group relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-all ${isActive ? 'bg-nova/15 text-white shadow-[inset_0_0_0_1px_rgba(124,92,255,0.25)]' : 'text-text-muted hover:bg-white/5 hover:text-white'}`}>
                {isActive && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-nova" />}
                <Icon size={15} className={isActive ? 'text-nova' : 'text-text-faint group-hover:text-text-muted'} />
                <span className="truncate">{label}</span>
              </button>
            })}
          </div>
        </div>)}
      </nav>
      <div className="mt-4 border-t border-border-soft pt-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-lg px-3 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-medium text-white">{(user?.email || '?').slice(0, 1).toUpperCase()}</div>
          <span className="truncate text-xs text-text-muted">{user?.email}</span>
        </div>
        <button type="button" onClick={() => void logout()} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-muted transition-colors hover:bg-white/5 hover:text-white"><LogOut size={15} />Log out</button>
      </div>
    </aside>
    <main className="min-w-0 flex-1 bg-grid">
      <header className="relative flex items-center justify-between border-b border-border-soft bg-surface/70 px-5 py-4 backdrop-blur md:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-nova/50 to-transparent" />
        <div><p className="text-xs font-medium tracking-wide text-nova">Admin account</p><h1 className="mt-1 font-display text-xl font-semibold text-white">{activeLabel}</h1></div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-text-muted sm:block">{user?.email}</span>
          <Button variant="ghost" size="sm" icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />} onClick={() => void load()} disabled={loading}>Refresh</Button>
        </div>
      </header>
      <div className="p-5 md:p-8">
        <div className="mb-6 flex gap-2 overflow-x-auto md:hidden">
          {nav.map(([label, to, Icon]) => <button key={to} type="button" onClick={() => navigate(to)} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs transition-colors ${location.pathname === to ? 'bg-nova text-white' : 'bg-surface text-text-muted'}`}><Icon size={13} />{label}</button>)}
        </div>
        {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember">
          <AlertCircle size={15} className="shrink-0" /><span className="flex-1">{error}</span>
          <button type="button" className="shrink-0 rounded-md px-2 py-1 text-xs font-medium underline-offset-2 hover:underline" onClick={() => void load()}>Retry</button>
          <button type="button" className="shrink-0 text-ember/70 hover:text-ember" onClick={() => setError(null)}><X size={14} /></button>
        </div>}
        {loading
          ? <div className="grid gap-4 md:grid-cols-3"><Skeleton /><Skeleton /><Skeleton /></div>
          : page === 'overview' && overview ? <Overview data={overview} />
          : page === 'analytics' && analytics ? <AnalyticsPanel data={analytics} />
          : page === 'insights' ? <InsightsPanel payload={payload} />
          : page === 'power-users' ? <PowerUsersPanel payload={payload} />
          : page === 'users' ? <UsersPanel users={users} onAction={async (id, active) => { if (active) await adminService.suspend(id); else await adminService.activate(id); await load() }} />
          : page === 'billing' ? <BillingPanel payload={payload} />
          : page === 'credits' ? <CreditLedgerPanel rows={creditLedger} />
          : page === 'ai-usage' ? <UsagePanel title="AI usage" rows={usage} />
          : page === 'ai-requests' ? <UsagePanel title="AI requests" rows={usage} />
          : page === 'providers' ? <ProviderPanel payload={payload} />
          : page === 'ai-costs' ? <CostPanel payload={payload} />
          : page === 'credit-economics' ? <EconomicsPanel payload={payload} />
          : page === 'notifications' ? <NotificationsPanel payload={payload} />
          : page === 'support' ? <SupportPanel payload={payload} />
          : page === 'security' ? <SecurityPanel payload={payload} />
          : page === 'audit-logs' ? <AuditPanel payload={payload} />
          : page === 'ai-jobs' ? <AiJobsPanel payload={payload} />
          : page === 'provider-errors' ? <ProviderErrorsPanel payload={payload} />
          : page === 'projects' ? <ProjectsPanel payload={payload} />
          : page === 'system' ? <SystemPanel payload={payload} />
          : page === 'settings' ? <SettingsPanel payload={payload} />
          : <GenericPanel page={page} payload={payload} />}
      </div>
    </main>
  </div>
}

// ---- Shared building blocks -------------------------------------------------

type Tone = 'positive' | 'negative' | 'neutral' | 'accent'
const toneClasses: Record<Tone, string> = {
  positive: 'bg-signal/10 text-signal',
  negative: 'bg-ember/10 text-ember',
  neutral: 'bg-white/8 text-text-muted',
  accent: 'bg-nova/12 text-nova',
}
const toneIconBg: Record<Tone, string> = {
  positive: 'bg-gradient-to-br from-signal/25 to-signal/5 text-signal ring-1 ring-signal/20',
  negative: 'bg-gradient-to-br from-ember/25 to-ember/5 text-ember ring-1 ring-ember/20',
  neutral: 'bg-gradient-to-br from-white/12 to-white/[0.02] text-text-muted ring-1 ring-white/10',
  accent: 'bg-gradient-to-br from-nova/30 to-nova/5 text-nova ring-1 ring-nova/25',
}

function Badge({ tone, children, dot = true }: { tone: Tone; children: React.ReactNode; dot?: boolean }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${toneClasses[tone]}`}>
    {dot && <span className={`h-1.5 w-1.5 rounded-full ${tone === 'positive' ? 'bg-signal' : tone === 'negative' ? 'bg-ember' : tone === 'accent' ? 'bg-nova' : 'bg-text-faint'}`} />}
    {children}
  </span>
}

function StatCard({ icon: Icon, tone, label, value }: { icon: React.ComponentType<{ size?: number }>; tone: Tone; label: string; value: React.ReactNode }) {
  return <Card className="group relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.4)]">
    <div className={`pointer-events-none absolute -right-6 -top-10 h-28 w-28 rounded-full blur-2xl transition-opacity duration-200 group-hover:opacity-100 opacity-60 ${tone === 'positive' ? 'bg-signal/20' : tone === 'negative' ? 'bg-ember/20' : tone === 'accent' ? 'bg-nova/25' : 'bg-white/10'}`} />
    <div className="relative flex items-start justify-between">
      <p className="text-xs font-medium text-text-faint">{label}</p>
      <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneIconBg[tone]}`}><Icon size={16} /></div>
    </div>
    <p className="relative mt-4 font-display text-[1.75rem] font-semibold leading-none tracking-tight text-white">{value}</p>
  </Card>
}

// Reusable stat-grid for any Record<string, number> summary payload (billing, support, projects, audit…)
function SummaryGrid({ items, icon = Gauge, tone = 'neutral' }: { items: Record<string, number> | undefined; icon?: React.ComponentType<{ size?: number }>; tone?: Tone }) {
  const entries = Object.entries(items || {})
  if (!entries.length) return null
  return <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {entries.map(([label, value]) => <StatCard key={label} label={toTitle(label)} value={typeof value === 'number' ? value.toLocaleString() : String(value)} icon={icon} tone={tone} />)}
  </div>
}

function toTitle(key: string) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function pickTone(value: string): Tone {
  const v = value.toLowerCase()
  if (/(fail|error|critical|high|down|suspended|blocked|open|overdue)/.test(v)) return 'negative'
  if (/(success|healthy|resolved|closed|low|active|ok|good|pass)/.test(v)) return 'positive'
  return 'neutral'
}

function formatValue(key: string, value: unknown): React.ReactNode {
  if (value === null || value === undefined || value === '') return <span className="text-text-faint">—</span>
  if (typeof value === 'boolean') return value ? <Badge tone="positive" dot={false}>Yes</Badge> : <Badge tone="neutral" dot={false}>No</Badge>
  if (typeof value === 'number') return value.toLocaleString()
  if (Array.isArray(value)) return value.length ? value.map(String).join(', ') : <span className="text-text-faint">—</span>
  if (typeof value === 'object') return <span className="text-text-faint">{JSON.stringify(value)}</span>
  const str = String(value)
  const lowerKey = key.toLowerCase()
  if (/(date|_at$|created|updated|timestamp)/.test(lowerKey) && !Number.isNaN(Date.parse(str))) return new Date(str).toLocaleString()
  if (/(status|severity|priority|level|outcome)/.test(lowerKey)) return <Badge tone={pickTone(str)} dot={false}>{str}</Badge>
  return str
}

// Generic table for arrays of loosely-typed backend records — used by panels whose exact
// field shape isn't strongly typed (notifications, audit logs, jobs, provider errors, etc.)
function RecordsTable({ rows, exclude = ['id'], maxColumns = 7 }: { rows: Array<Record<string, unknown>>; exclude?: string[]; maxColumns?: number }) {
  if (!rows.length) return <Empty />
  const keys = Array.from(new Set(rows.flatMap((r) => Object.keys(r)))).filter((k) => !exclude.includes(k)).slice(0, maxColumns)
  return <div className="overflow-x-auto">
    <table className="w-full min-w-[700px] text-left text-sm">
      <thead><tr className="border-b border-border-soft text-xs font-medium text-text-faint">{keys.map((k) => <th key={k} className="px-3 py-3">{toTitle(k)}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={String(row.id ?? i)} className="border-b border-border-soft/60 transition-colors last:border-0 hover:bg-white/[0.03]">
        {keys.map((k) => <td key={k} className="px-3 py-3 text-text-muted">{formatValue(k, row[k])}</td>)}
      </tr>)}</tbody>
    </table>
  </div>
}

// ---- Panels ------------------------------------------------------------------

function Overview({ data }: { data: AdminOverview }) {
  const stats: Array<[string, React.ReactNode, React.ComponentType<{ size?: number }>, Tone]> = [
    ['Total users', data.users.total, Users, 'accent'],
    ['Active users', data.users.active, CheckCircle2, 'positive'],
    ['AI requests', data.ai.requests, Activity, 'accent'],
    ['Revenue', `₹${data.revenue.inr.toLocaleString('en-IN')}`, CircleDollarSign, 'positive'],
    ['Credits consumed', data.credits.consumed, Wallet, 'neutral'],
    ['Outstanding credits', data.credits.outstanding, Wallet, 'negative'],
    ['Projects', data.resources.projects, FolderKanban, 'neutral'],
    ['Failed documents', data.resources.failed_documents, FileWarning, 'negative'],
  ]
  return <>
    <div className="relative mb-6 overflow-hidden rounded-2xl border border-border-soft bg-gradient-to-br from-nova/10 via-surface/60 to-surface/60 p-6">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-nova/20 blur-3xl" />
      <div className="relative"><Eyebrow>Backend-driven operations</Eyebrow><h2 className="mt-2 font-display text-3xl font-semibold text-white">Nexora at a glance</h2><p className="mt-2 max-w-md text-sm text-text-muted">Real records from users, billing, credits, usage, and projects.</p></div>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([label, value, Icon, tone]) => <StatCard key={String(label)} label={String(label)} value={value} icon={Icon} tone={tone} />)}</div>
    <div className="mt-6 grid gap-4 lg:grid-cols-3">
      <Card className="p-5 transition-shadow hover:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.4)]">
        <p className="flex items-center gap-2 text-sm font-medium text-white"><Users size={14} className="text-nova" />Plans</p>
        <div className="mt-4 space-y-3">{[['Free', data.users.free], ['Pro', data.users.pro], ['Power', data.users.power]].map(([label, value]) => <div key={String(label)} className="flex items-center justify-between text-sm"><span className="text-text-muted">{label}</span><span className="font-medium text-white">{value}</span></div>)}</div>
      </Card>
      <Card className="p-5 transition-shadow hover:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.4)]">
        <p className="flex items-center gap-2 text-sm font-medium text-white"><Activity size={14} className="text-nova" />AI outcome</p>
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between text-sm"><span className="text-text-muted">Successful</span><Badge tone="positive">{data.ai.successful}</Badge></div>
          <div className="flex items-center justify-between text-sm"><span className="text-text-muted">Failed</span><Badge tone="negative">{data.ai.failed}</Badge></div>
        </div>
      </Card>
      <Card className="p-5 transition-shadow hover:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.4)]">
        <p className="flex items-center gap-2 text-sm font-medium text-white"><FolderKanban size={14} className="text-nova" />Resources</p>
        <div className="mt-4 space-y-3">{Object.entries(data.resources).map(([label, value]) => <div key={label} className="flex items-center justify-between text-sm"><span className="capitalize text-text-muted">{label.replace('_', ' ')}</span><span className="font-medium text-white">{value}</span></div>)}</div>
      </Card>
    </div>
  </>
}

function UsersPanel({ users, onAction }: { users: AdminUser[]; onAction: (id: string, active: boolean) => Promise<void> }) {
  return <Panel title="Users" subtitle="Search and manage authenticated accounts.">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead><tr className="border-b border-border-soft text-xs font-medium text-text-faint">{['Name', 'Email', 'Plan', 'Credits', 'AI usage', 'Status', 'Joined', ''].map((item) => <th key={item} className="px-3 py-3">{item}</th>)}</tr></thead>
        <tbody>{users.map((item) => <tr key={item.id} className="border-b border-border-soft/60 transition-colors last:border-0 hover:bg-white/[0.03]">
          <td className="px-3 py-3 font-medium text-white">{item.name}</td>
          <td className="px-3 py-3 text-text-muted">{item.email}</td>
          <td className="px-3 py-3"><Badge tone="accent" dot={false}>{item.plan}</Badge></td>
          <td className="px-3 py-3 text-text-muted">{item.credits}</td>
          <td className="px-3 py-3 text-text-muted">{item.ai_usage}</td>
          <td className="px-3 py-3">{item.is_active ? <Badge tone="positive">Active</Badge> : <Badge tone="negative">Suspended</Badge>}</td>
          <td className="px-3 py-3 text-text-faint">{new Date(item.date_joined).toLocaleDateString()}</td>
          <td className="px-3 py-3 text-right"><Button size="sm" variant="ghost" onClick={() => void onAction(item.id, item.is_active)}>{item.is_active ? 'Suspend' : 'Activate'}</Button></td>
        </tr>)}</tbody>
      </table>
      {!users.length && <Empty />}
    </div>
  </Panel>
}

function TransactionsTable({ rows }: { rows: AdminTransaction[] }) {
  if (!rows.length) return <Empty />
  return <div className="overflow-x-auto">
    <table className="w-full min-w-[850px] text-left text-sm">
      <thead><tr className="border-b border-border-soft text-xs font-medium text-text-faint">{['User', 'Type', 'Description', 'Credits', 'Status', 'Provider', 'Date'].map((item) => <th key={item} className="px-3 py-3">{item}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id} className="border-b border-border-soft/60 transition-colors last:border-0 hover:bg-white/[0.03]">
        <td className="px-3 py-3 text-text-muted">{row.user}</td>
        <td className="px-3 py-3 text-text-muted">{row.transaction_type}</td>
        <td className="px-3 py-3 font-medium text-white">{row.description}</td>
        <td className="px-3 py-3 text-text-muted">{row.credits}</td>
        <td className="px-3 py-3"><Badge tone={row.status === 'success' || row.status === 'completed' ? 'positive' : row.status === 'failed' ? 'negative' : 'neutral'} dot={false}>{row.status}</Badge></td>
        <td className="px-3 py-3 text-text-muted">{row.provider || '—'}</td>
        <td className="px-3 py-3 text-text-faint">{new Date(row.created_at).toLocaleString()}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

function CreditLedgerPanel({ rows }: { rows: AdminCreditLedger[] }) {
  return <Panel title="Credit activity" subtitle="Actual credit movements from the append-only ledger.">
    {!rows.length ? <Empty /> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-border-soft text-xs font-medium text-text-faint">{['User', 'Movement', 'Reason', 'Balance after', 'Date'].map((item) => <th key={item} className="px-3 py-3">{item}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.id} className="border-b border-border-soft/60 transition-colors last:border-0 hover:bg-white/[0.03]"><td className="px-3 py-3 text-text-muted">{row.user}</td><td className={`px-3 py-3 font-mono ${row.amount < 0 ? 'text-ember' : 'text-signal'}`}>{row.amount > 0 ? '+' : ''}{row.amount}</td><td className="px-3 py-3 font-medium text-white">{row.reason}</td><td className="px-3 py-3 text-text-muted">{row.balance_after}</td><td className="px-3 py-3 text-text-faint">{new Date(row.created_at).toLocaleString()}</td></tr>)}</tbody></table></div>}
  </Panel>
}

function BillingPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const summary = payload?.summary as Record<string, number> | undefined
  const rows = (payload?.results as { results?: AdminTransaction[] } | undefined)?.results || []
  return <Panel title="Billing transactions" subtitle="Backend ledger records only.">
    <SummaryGrid items={summary} icon={CircleDollarSign} tone="accent" />
    <TransactionsTable rows={rows} />
  </Panel>
}

function UsagePanel({ title, rows }: { title: string; rows: AdminUsage[] }) {
  return <Panel title={title} subtitle="Actual recorded usage logs by feature and provider.">
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{rows.map((row) => <Card key={row.id} className="p-4">
      <div className="flex items-center justify-between"><span className="text-sm font-medium text-white">{row.feature}</span><Badge tone="accent" dot={false}>{row.provider}</Badge></div>
      <p className="mt-3 text-xs text-text-muted">{row.user}</p>
      <p className="mt-2 text-xs text-text-faint">{row.cost_credits} credits · {row.tokens_used} tokens</p>
    </Card>)}</div>
    {!rows.length && <Empty />}
  </Panel>
}

function AnalyticsPanel({ data }: { data: AdminAnalyticsOverview }) {
  const metrics: Array<[string, React.ReactNode, React.ComponentType<{ size?: number }>, Tone]> = [
    ['Total users', data.users.total, Users, 'accent'],
    ['New users', data.users.new, Sparkles, 'accent'],
    ['Active users', data.users.active, CheckCircle2, 'positive'],
    ['DAU', data.users.dau, Activity, 'neutral'],
    ['MAU', data.users.mau, Activity, 'neutral'],
    ['AI requests', data.ai.requests, Activity, 'accent'],
    ['Credits consumed', data.ai.credits_consumed, Wallet, 'neutral'],
    ['Revenue', `₹${data.revenue.inr.toLocaleString('en-IN')}`, CircleDollarSign, 'positive'],
    ['Estimated AI cost', data.ai.estimated_cost == null ? 'N/A' : data.ai.estimated_cost, CreditCard, 'neutral'],
    ['Estimated gross margin', data.estimated_gross_margin == null ? 'N/A' : `₹${data.estimated_gross_margin}`, BarChart3, 'positive'],
  ]
  return <Panel title="Product analytics" subtitle="Aggregated from recorded users, AI usage, billing, and priced provider calls.">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{metrics.map(([label, value, Icon, tone]) => <StatCard key={String(label)} label={String(label)} value={value} icon={Icon} tone={tone} />)}</div>
    <p className="mt-5 flex items-center gap-1.5 text-xs text-text-faint"><Gauge size={13} />Success rate: {data.ai.success_rate == null ? 'N/A' : `${data.ai.success_rate}%`} · Cost and margin are estimated only where provider pricing exists.</p>
  </Panel>
}

function InsightsPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const insights = (payload?.insights as Array<{ text: string; basis: string }> | undefined) || []
  return <Panel title="Product insights" subtitle="Deterministic observations based on current backend records.">
    <div className="space-y-3">{insights.map((insight) => <Card key={insight.text} className="flex gap-3 p-4 transition-shadow hover:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.4)]">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-nova/30 to-nova/5 text-nova ring-1 ring-nova/25"><Lightbulb size={15} /></div>
      <div><p className="text-sm text-white">{insight.text}</p><p className="mt-1.5 text-xs text-text-faint">Basis: {insight.basis}</p></div>
    </Card>)}{!insights.length && <Empty />}</div>
  </Panel>
}

function PowerUsersPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const users = (payload?.users as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="Power users" subtitle="Highest recorded usage in the selected period.">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[700px] text-left text-sm">
        <thead><tr className="border-b border-border-soft text-xs font-medium text-text-faint">{['User', 'Plan', 'Requests', 'Credits', 'Active days', 'Features'].map((label) => <th key={label} className="px-3 py-3">{label}</th>)}</tr></thead>
        <tbody>{users.map((row) => <tr key={String(row.user)} className="border-b border-border-soft/60 transition-colors last:border-0 hover:bg-white/[0.03]">
          <td className="px-3 py-3 font-medium text-white">{String(row.user)}</td>
          <td className="px-3 py-3"><Badge tone="accent" dot={false}>{String(row.plan)}</Badge></td>
          <td className="px-3 py-3 text-text-muted">{String(row.requests)}</td>
          <td className="px-3 py-3 text-text-muted">{String(row.credits_consumed)}</td>
          <td className="px-3 py-3 text-text-muted">{String(row.active_days)}</td>
          <td className="px-3 py-3 text-text-faint">{(row.features_used as string[] | undefined)?.join(', ') || 'N/A'}</td>
        </tr>)}</tbody>
      </table>
      {!users.length && <Empty />}
    </div>
  </Panel>
}

function ProviderPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const rows = (payload?.results as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="Providers" subtitle="Configuration and health derived from backend settings and recorded requests.">
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{rows.map((row) => <Card key={String(row.provider)} className="p-4 transition-shadow hover:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.4)]">
      <div className="flex items-center justify-between">
        <span className="font-medium text-white">{String(row.provider)}</span>
        <Badge tone={row.status === 'healthy' ? 'positive' : 'neutral'}>{String(row.status)}</Badge>
      </div>
      <p className="mt-2 text-xs text-text-muted">{String(row.category)}</p>
      <div className="mt-3 flex items-center gap-1.5 text-xs text-text-faint">{row.configured ? <CheckCircle2 size={13} className="text-signal" /> : <XCircle size={13} className="text-ember" />}Configured: {row.configured ? 'Yes' : 'No'} · Requests: {String(row.request_count)}</div>
      <p className="mt-1 text-xs text-text-faint">Cost: {row.estimated_cost ? String(row.estimated_cost) : 'N/A'}</p>
    </Card>)}</div>
    {!rows.length && <Empty />}
  </Panel>
}

function CostPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const providers = (payload?.by_provider as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="AI costs" subtitle="Estimated provider cost only where pricing and usage data are available.">
    <div className="grid gap-4 sm:grid-cols-3">
      <StatCard label="Total provider cost" value={payload?.total_cost == null ? 'N/A' : String(payload.total_cost)} icon={CircleDollarSign} tone="neutral" />
      <StatCard label="Cost today" value={payload?.cost_today == null ? 'N/A' : String(payload.cost_today)} icon={Activity} tone="neutral" />
      <StatCard label="This month" value={payload?.cost_this_month == null ? 'N/A' : String(payload.cost_this_month)} icon={BarChart3} tone="neutral" />
    </div>
    <div className="mt-5 divide-y divide-border-soft">{providers.map((row) => <div key={String(row.provider)} className="flex justify-between py-3 text-sm">
      <span className="text-text-muted">{String(row.provider)} · {String(row.requests)} requests</span>
      <span className="font-medium text-white">{row.cost == null ? 'N/A' : String(row.cost)}</span>
    </div>)}</div>
    {!providers.length && <Empty />}
  </Panel>
}

function EconomicsPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const rows = (payload?.features as Array<{ feature: string; credits: number | null; configured: boolean }> | undefined) || []
  return <Panel title="Credit economics" subtitle="Configured user credit costs; provider margin remains estimated until usage pricing is available.">
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{rows.map((row) => <Card key={row.feature} className="p-4">
      <p className="font-medium capitalize text-white">{row.feature}</p>
      {row.configured ? <p className="mt-2 text-sm font-medium text-signal">{row.credits} credits</p> : <p className="mt-2 text-sm text-text-faint">Not configured</p>}
      <p className="mt-1 text-xs text-text-faint">Provider cost: N/A unless priced usage exists</p>
    </Card>)}</div>
    {!rows.length && <Empty />}
  </Panel>
}

function NotificationsPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const rows = (payload?.results as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="Notifications" subtitle="Announcements and alerts sent to users.">
    <div className="space-y-3">{rows.map((row, i) => {
      const title = String(row.title ?? row.subject ?? row.name ?? 'Notification')
      const message = row.message ?? row.body ?? row.description
      return <Card key={String(row.id ?? i)} className="flex gap-3 p-4 transition-shadow hover:shadow-[0_8px_24px_-10px_rgba(0,0,0,0.4)]">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-nova/30 to-nova/5 text-nova ring-1 ring-nova/25"><Mail size={15} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium text-white">{title}</p>
            {row.type != null && <Badge tone="accent" dot={false}>{String(row.type)}</Badge>}
            {row.audience != null && <Badge tone="neutral" dot={false}>{String(row.audience)}</Badge>}
          </div>
          {message != null && <p className="mt-1.5 text-sm text-text-muted">{String(message)}</p>}
          {(row.created_at != null) && <p className="mt-2 flex items-center gap-1.5 text-xs text-text-faint"><Clock size={12} />{new Date(String(row.created_at)).toLocaleString()}</p>}
        </div>
      </Card>
    })}</div>
    {!rows.length && <Empty />}
  </Panel>
}

function SupportPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const summary = payload?.summary as Record<string, number> | undefined
  const rows = (payload?.results as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="Support" subtitle="Ticket volume and recent conversations.">
    <SummaryGrid items={summary} icon={MessageCircle} tone="neutral" />
    <RecordsTable rows={rows} />
  </Panel>
}

function SecurityPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const alerts = (payload?.rule_based_alerts as string[] | undefined) || []
  const rows = (payload?.results as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="Security" subtitle="Rule-based alerts and recorded security events.">
    {alerts.length > 0 && <div className="mb-5 space-y-2">
      {alerts.map((alert, i) => <div key={i} className="flex items-center gap-2.5 rounded-xl border border-ember/25 bg-ember/8 px-4 py-3 text-sm text-ember">
        <TriangleAlert size={15} className="shrink-0" />{alert}
      </div>)}
    </div>}
    <div className="mb-3 flex items-center gap-2 text-sm font-medium text-white"><Shield size={14} className="text-nova" />Recent events</div>
    <RecordsTable rows={rows} />
  </Panel>
}

function AuditPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const count = payload?.count as number | undefined
  const rows = (payload?.results as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="Audit logs" subtitle="Chronological record of administrative actions.">
    {count != null && <div className="mb-5"><StatCard label="Total events" value={count.toLocaleString()} icon={History} tone="neutral" /></div>}
    <RecordsTable rows={rows} />
  </Panel>
}

function AiJobsPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const rows = (payload?.results as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="AI jobs" subtitle="Background and queued AI workflow runs."><RecordsTable rows={rows} /></Panel>
}

function ProviderErrorsPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const rows = (payload?.results as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="Provider errors" subtitle="Recent failures returned by upstream AI providers.">
    <div className="space-y-3">{rows.map((row, i) => {
      const provider = String(row.provider ?? row.name ?? 'Provider')
      const message = row.message ?? row.error ?? row.detail
      return <Card key={String(row.id ?? i)} className="flex gap-3 p-4">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-ember/25 to-ember/5 text-ember ring-1 ring-ember/20"><TriangleAlert size={15} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><p className="font-medium text-white">{provider}</p>{row.status_code != null && <Badge tone="negative" dot={false}>{String(row.status_code)}</Badge>}</div>
          {message != null && <p className="mt-1.5 text-sm text-text-muted">{String(message)}</p>}
          {row.created_at != null && <p className="mt-2 flex items-center gap-1.5 text-xs text-text-faint"><Clock size={12} />{new Date(String(row.created_at)).toLocaleString()}</p>}
        </div>
      </Card>
    })}</div>
    {!rows.length && <Empty />}
  </Panel>
}

function ProjectsPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const summary = payload?.summary as Record<string, number> | undefined
  const rows = (payload?.results as Array<Record<string, unknown>> | undefined) || []
  return <Panel title="Projects & documents" subtitle="Workspace resources created across all accounts.">
    <SummaryGrid items={summary} icon={FolderKanban} tone="accent" />
    <RecordsTable rows={rows} />
  </Panel>
}

function SystemPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const checkedAt = payload?.checked_at as string | undefined
  const services = (payload?.services as Record<string, string> | undefined) || {}
  const entries = Object.entries(services)
  return <Panel title="System health" subtitle={checkedAt ? `Last checked ${new Date(checkedAt).toLocaleString()}` : 'Live status of connected services.'}>
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{entries.map(([name, status]) => {
      const healthy = /^(healthy|ok|up|pass|operational)/i.test(status)
      return <Card key={name} className="flex items-center justify-between p-4">
        <div className="flex items-center gap-2.5">
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${healthy ? 'bg-signal/12 text-signal' : 'bg-ember/12 text-ember'}`}>{healthy ? <CheckCircle2 size={15} /> : <XCircle size={15} />}</div>
          <span className="font-medium capitalize text-white">{toTitle(name)}</span>
        </div>
        <Badge tone={healthy ? 'positive' : 'negative'}>{status}</Badge>
      </Card>
    })}</div>
    {!entries.length && <Empty />}
  </Panel>
}

function SettingsPanel({ payload }: { payload: Record<string, unknown> | null }) {
  const plans = (payload?.plans as Array<Record<string, unknown>> | undefined) || []
  const creditCosts = (payload?.credit_costs as Record<string, number> | undefined) || {}
  return <>
    <Panel title="Plans" subtitle="Configured subscription tiers.">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{plans.map((plan, i) => {
        const name = String(plan.name ?? plan.plan ?? `Plan ${i + 1}`)
        return <Card key={String(plan.id ?? name)} className="p-4">
          <p className="font-medium text-white">{name}</p>
          <div className="mt-3 space-y-1.5">{Object.entries(plan).filter(([k]) => !['id', 'name', 'plan'].includes(k)).map(([k, v]) => <div key={k} className="flex justify-between text-xs"><span className="text-text-faint">{toTitle(k)}</span><span className="text-text-muted">{formatValue(k, v)}</span></div>)}</div>
        </Card>
      })}</div>
      {!plans.length && <Empty />}
    </Panel>
    <div className="mt-6"><Panel title="Credit costs" subtitle="Credits charged per feature.">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Object.entries(creditCosts).map(([feature, cost]) => <StatCard key={feature} label={toTitle(feature)} value={`${cost} credits`} icon={Wallet} tone="neutral" />)}</div>
      {!Object.keys(creditCosts).length && <Empty />}
    </Panel></div>
  </>
}

function GenericPanel({ page, payload }: { page: string; payload: Record<string, unknown> | null }) {
  return <Panel title={page.replace('-', ' ')} subtitle="Live backend status and records.">
    <pre className="overflow-auto rounded-xl bg-black/25 p-4 text-xs leading-relaxed text-text-muted">{JSON.stringify(payload, null, 2)}</pre>
  </Panel>
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return <section>
    <div className="mb-5 flex items-start gap-3">
      <span className="mt-1.5 h-5 w-1 shrink-0 rounded-full bg-gradient-to-b from-nova to-nova/30" />
      <div><h2 className="font-display text-2xl font-semibold capitalize text-white">{title}</h2><p className="mt-1 text-sm text-text-muted">{subtitle}</p></div>
    </div>
    <Card className="p-4 md:p-6">{children}</Card>
  </section>
}

function Empty() {
  return <div className="flex flex-col items-center gap-2 py-14 text-center">
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-text-faint"><Inbox size={17} /></div>
    <p className="text-sm text-text-faint">No records available.</p>
  </div>
}

function Skeleton() {
  return <div className="h-28 animate-pulse rounded-2xl bg-white/8" />
}

export default AdminConsole