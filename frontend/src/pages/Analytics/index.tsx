import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, CheckCircle2, CircleAlert, Clock3, FileText, Gauge, MessageSquare, Mic2, Search, Sparkles, TrendingUp, Video, Workflow, X, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import StatCard from '@/components/common/StatCard'
import { Badge, Eyebrow } from '@/components/ui/Card'
import { useAuth } from '@/contexts/AuthContext'
import { aiUsageService, type AIUsageLog, type AIUsageSummaryRow } from '@/services/aiUsage'
import { chatService } from '@/services/chat'
import { documentsService } from '@/services/documents'
import { projectsService } from '@/services/projects'
import { workflowsService, type WorkflowItem, type WorkflowRun } from '@/services/workflows'
import { agentsService } from '@/services/agents'
import type { ChatThread, DocumentItem, ProjectSummary } from '@/types'
import type { AgentDef } from '@/constants/agents'

type Range = 7 | 30 | 90
type Breakdown = 'Agents' | 'Projects' | 'Features'

function dateKey(value: string) { return new Date(value).toISOString().slice(0, 10) }
function dateLabel(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) }
function Empty({ children }: { children: React.ReactNode }) { return <div className="rounded-xl border border-dashed border-white/10 p-5 text-center text-xs leading-5 text-text-faint">{children}</div> }
function SectionHeader({ title, to, action }: { title: string; to?: string; action?: string }) { return <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display text-base font-semibold text-white">{title}</h2>{to && <Link to={to} className="flex items-center gap-1 text-xs text-nova hover:text-white">{action}<ArrowUpRight size={12} /></Link>}</div> }
function Skeleton({ className = '' }: { className?: string }) { return <div className={`animate-pulse rounded-xl bg-white/8 ${className}`} /> }

export default function Analytics() {
  const { user } = useAuth()
  const [range, setRange] = useState<Range>(30)
  const [tab, setTab] = useState<Breakdown>('Features')
  const [usage, setUsage] = useState<AIUsageLog[]>([])
  const [summary, setSummary] = useState<AIUsageSummaryRow[]>([])
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [agents, setAgents] = useState<AgentDef[]>([])
  const [runs, setRuns] = useState<Array<{ workflow: WorkflowItem; run: WorkflowRun }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true); setError(null)
      const results = await Promise.allSettled([aiUsageService.list(90), aiUsageService.summary(), projectsService.list(), chatService.listThreads(), documentsService.list(), agentsService.list(), workflowsService.list()])
      if (cancelled) return
      const [usageResult, summaryResult, projectsResult, threadsResult, documentsResult, agentsResult, workflowsResult] = results
      if (usageResult.status === 'fulfilled') setUsage(usageResult.value)
      if (summaryResult.status === 'fulfilled') setSummary(summaryResult.value)
      if (projectsResult.status === 'fulfilled') setProjects(projectsResult.value)
      if (threadsResult.status === 'fulfilled') setThreads(threadsResult.value)
      if (documentsResult.status === 'fulfilled') setDocuments(documentsResult.value)
      if (agentsResult.status === 'fulfilled') setAgents(agentsResult.value)
      if (workflowsResult.status === 'fulfilled') {
        const runResults = await Promise.allSettled(workflowsResult.value.slice(0, 6).map(async (workflow) => ({ workflow, runs: await workflowsService.runs(workflow.id) })))
        if (!cancelled) setRuns(runResults.flatMap((result) => result.status === 'fulfilled' ? result.value.runs.map((run) => ({ workflow: result.value.workflow, run })) : []))
      }
      if (results.every((result) => result.status === 'rejected')) setError('Analytics services are unavailable right now.')
      setLoading(false)
    }
    void load()
    return () => { cancelled = true }
  }, [])

  const periodStart = Date.now() - range * 24 * 60 * 60 * 1000
  const periodUsage = useMemo(() => usage.filter((item) => new Date(item.created_at).getTime() >= periodStart), [usage, periodStart])
  const tasks = periodUsage.length
  const creditsUsed = periodUsage.reduce((total, item) => total + item.cost_credits, 0)
  const requestTokens = periodUsage.reduce((total, item) => total + item.tokens_used, 0)
  const featureUsage = useMemo(() => Object.entries(periodUsage.reduce<Record<string, { calls: number; credits: number }>>((result, item) => { const current = result[item.feature] || { calls: 0, credits: 0 }; result[item.feature] = { calls: current.calls + 1, credits: current.credits + item.cost_credits }; return result }, {})).sort((a, b) => b[1].calls - a[1].calls), [periodUsage])
  const maxDay = useMemo(() => Object.entries(periodUsage.reduce<Record<string, number>>((result, item) => { const key = dateKey(item.created_at); result[key] = (result[key] || 0) + 1; return result }, {})).sort((a, b) => b[1] - a[1])[0], [periodUsage])
  const mostActiveProject = useMemo(() => [...projects].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0], [projects])
  const chartDays = useMemo(() => Array.from({ length: Math.min(range, 30) }, (_, index) => { const date = new Date(Date.now() - (Math.min(range, 30) - 1 - index) * 24 * 60 * 60 * 1000); const key = date.toISOString().slice(0, 10); return { key, label: date.toLocaleDateString('en-IN', { weekday: 'short' }), count: periodUsage.filter((item) => dateKey(item.created_at) === key).length, credits: periodUsage.filter((item) => dateKey(item.created_at) === key).reduce((sum, item) => sum + item.cost_credits, 0) } }), [periodUsage, range])
  const maxCount = Math.max(1, ...chartDays.map((day) => day.count))
  const recentActivity = useMemo(() => [
    ...threads.map((thread) => ({ type: 'Conversation', label: thread.title, detail: thread.preview || 'Conversation created', date: thread.updatedAt, icon: MessageSquare, tone: 'nova' })),
    ...documents.map((document) => ({ type: 'Document', label: document.name, detail: `${document.type} · ${document.status}`, date: document.uploadedAt, icon: FileText, tone: 'signal' })),
    ...runs.map(({ workflow, run }) => ({ type: 'Workflow', label: workflow.name, detail: `Run ${run.status}`, date: run.started_at, icon: Workflow, tone: run.status === 'failed' ? 'ember' : 'signal' })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 8), [threads, documents, runs])
  const featureRows = tab === 'Features' ? featureUsage : tab === 'Agents' ? [] : []
  const periodCreditsPercent = user && user.creditLimit > 0 ? Math.min(100, Math.round((creditsUsed / user.creditLimit) * 100)) : 0

  if (!user) return null

  return <div className="min-h-full bg-[radial-gradient(circle_at_15%_0%,#263d55_0%,transparent_28%),radial-gradient(circle_at_90%_12%,#30204d_0%,transparent_25%),linear-gradient(135deg,#090d15_0%,#111722_55%,#0b1719_100%)] px-4 py-5 md:px-8 md:py-8"><div className="mx-auto max-w-[1500px]">
    <header className="mb-7 flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between"><div><Eyebrow>Private user telemetry / {user.email}</Eyebrow><h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white md:text-5xl">My AI Performance</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">A personal view of how you use Nexora: patterns, focus, and the work your AI is helping move forward.</p></div><div className="flex items-center gap-2 self-start rounded-xl border border-signal/20 bg-signal/5 px-3 py-2 text-xs text-signal lg:self-auto"><span className="h-1.5 w-1.5 rounded-full bg-signal" /> Only your workspace data</div></header>
    {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember"><CircleAlert size={16} />{error}<button type="button" onClick={() => setError(null)} className="ml-auto"><X size={15} /></button></div>}
    <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><StatCard label="Tasks completed" value={loading ? '—' : tasks.toLocaleString('en-IN')} delta={`${range} day window`} icon={CheckCircle2} /><StatCard label="Credits used" value={loading ? '—' : creditsUsed.toLocaleString('en-IN')} delta={summary.length ? `${summary.length} features` : 'No usage data'} icon={Zap} /><StatCard label="Credits remaining" value={user.credits.toLocaleString('en-IN')} delta={`of ${user.creditLimit.toLocaleString('en-IN')}`} icon={Gauge} /><StatCard label="Conversations" value={loading ? '—' : threads.length.toLocaleString('en-IN')} delta="Your workspace" icon={MessageSquare} /></div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_350px]"><main className="min-w-0 space-y-6">
      <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 shadow-2xl md:p-6"><div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-mono uppercase tracking-wider text-text-faint">Personal signal / 01</p><h2 className="mt-1 font-display text-xl font-semibold text-white">AI Activity Timeline</h2><p className="mt-1 text-xs text-text-faint">Requests and credits recorded for your account</p></div><div className="flex rounded-lg border border-white/10 bg-white/[.03] p-1">{([7, 30, 90] as Range[]).map((value) => <button type="button" key={value} onClick={() => setRange(value)} className={`rounded-md px-3 py-1.5 text-xs ${range === value ? 'bg-nova/20 text-white' : 'text-text-faint hover:text-white'}`}>{value}d</button>)}</div></div>{loading ? <Skeleton className="h-56" /> : periodUsage.length ? <><div className="flex h-56 items-end gap-1 overflow-x-auto rounded-xl border border-white/8 bg-black/15 p-4">{chartDays.map((day) => <div key={day.key} className="group flex min-w-[14px] flex-1 flex-col items-center justify-end gap-2" title={`${day.key}: ${day.count} requests, ${day.credits} credits`}><div className="relative w-full rounded-t-md bg-gradient-to-t from-nova to-signal opacity-80 transition-all group-hover:opacity-100" style={{ height: `${Math.max(4, day.count / maxCount * 82)}%` }}><span className="absolute -top-5 left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[0.6rem] text-signal group-hover:block">{day.count}</span></div><span className="text-[0.58rem] text-text-faint">{day.label}</span></div>)}</div><div className="mt-4 flex flex-wrap gap-4 text-xs text-text-faint"><span><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-signal" />{tasks} requests</span><span><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-nova" />{creditsUsed} credits</span><span>{requestTokens.toLocaleString('en-IN')} tokens</span></div></> : <Empty>No activity recorded in this period. Start a task, research question, or agent run to create personal telemetry.</Empty>}</section>

      <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-6"><SectionHeader title="Usage breakdown" /><div className="mb-5 flex gap-1 rounded-lg border border-white/10 bg-white/[.03] p-1">{(['Agents', 'Projects', 'Features'] as Breakdown[]).map((item) => <button type="button" key={item} onClick={() => setTab(item)} className={`flex-1 rounded-md py-2 text-xs ${tab === item ? 'bg-nova/20 text-white' : 'text-text-faint hover:text-white'}`}>{item}</button>)}</div>{featureRows.length ? <div className="space-y-3">{featureRows.map(([feature, values]) => { const percent = tasks ? Math.round(values.calls / tasks * 100) : 0; return <div key={feature}><div className="mb-1.5 flex items-center justify-between text-xs"><span className="capitalize text-text-muted">{feature}</span><span className="text-text-faint">{values.calls} requests · {values.credits} credits</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-nova to-signal" style={{ width: `${percent}%` }} /></div></div> })}</div> : <Empty>{tab === 'Agents' ? 'Agent identity is not included in current usage logs. An agent-level analytics endpoint is ready to be added.' : tab === 'Projects' ? 'Project attribution is not included in current usage logs. Project usage integration is ready for a backend field.' : 'No feature usage has been recorded yet.'}</Empty>}</section>

      <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-6"><SectionHeader title="Recent activity" /><div className="space-y-2">{loading ? <><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></> : recentActivity.length ? recentActivity.map((item) => { const Icon = item.icon; return <div key={`${item.type}-${item.date}-${item.label}`} className="flex items-center gap-3 rounded-xl border border-white/8 p-3"><div className="rounded-lg bg-white/[.05] p-2 text-signal"><Icon size={15} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm text-white">{item.label}</p><p className="mt-1 truncate text-xs text-text-faint">{item.type} · {item.detail}</p></div><span className="shrink-0 text-[0.65rem] text-text-faint">{dateLabel(item.date)}</span></div> }) : <Empty>No recent workspace activity is available.</Empty>}</div></section>
    </main>

    <aside className="space-y-6"><section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-5"><SectionHeader title="Credit Intelligence" to="/app/billing" action="Billing" /><div className="flex items-end justify-between"><span className="font-display text-3xl text-white">{creditsUsed.toLocaleString('en-IN')}</span><span className="pb-1 text-xs text-text-faint">used in period</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-signal to-nova" style={{ width: `${periodCreditsPercent}%` }} /></div><div className="mt-2 flex justify-between text-xs text-text-faint"><span>{periodCreditsPercent}% of limit</span><span>{user.credits.toLocaleString('en-IN')} remaining</span></div><div className="mt-5 rounded-xl border border-white/8 bg-white/[.03] p-3"><p className="text-xs text-text-faint">Estimated remaining usage</p><p className="mt-1 text-sm text-white">Not enough historical data</p><p className="mt-1 text-[0.65rem] leading-4 text-text-faint">A forecast will appear after enough dated usage is recorded.</p></div></section><section className="rounded-2xl border border-white/10 bg-white/[.03] p-4 md:p-5"><SectionHeader title={mostActiveProject ? `Productivity insights � ${mostActiveProject.name}` : "Productivity insights"} /><div className="space-y-3">{maxDay ? <Insight icon={<TrendingUp size={15} />} label="Most productive day" value={`${dateLabel(maxDay[0])} · ${maxDay[1]} requests`} /> : <Insight icon={<TrendingUp size={15} />} label="Most productive day" value="Not available yet" />}{featureUsage[0] ? <Insight icon={<Sparkles size={15} />} label="Most used feature" value={`${featureUsage[0][0]} · ${featureUsage[0][1].calls} requests`} /> : <Insight icon={<Sparkles size={15} />} label="Most used feature" value="Not available yet" />}<Insight icon={<Clock3 size={15} />} label="Average task time" value="Not tracked by current API" /><Insight icon={<Zap size={15} />} label="Time saved" value="Not tracked by current API" /></div></section><section className="rounded-2xl border border-white/10 bg-white/[.03] p-4 md:p-5"><SectionHeader title="Agent intelligence" to="/app/agents" action="Open bench" />{agents.length ? <div className="space-y-2"><div className="rounded-lg border border-dashed border-white/10 p-3 text-xs leading-5 text-text-faint">Agent identity, execution duration, and success metrics are not included in current usage records.</div>{agents.slice(0, 4).map((agent) => <div key={agent.id} className="flex items-center gap-2 rounded-lg border border-white/8 px-3 py-2"><div className="flex h-6 w-6 items-center justify-center rounded-md bg-nova/10 text-xs text-nova">{agent.name.slice(0, 1)}</div><span className="truncate text-xs text-text-muted">{agent.name}</span><Badge className="ml-auto" tone="default">No metrics</Badge></div>)}</div> : <Empty>No agents found.</Empty>}</section><section className="rounded-2xl border border-white/10 bg-white/[.03] p-4 md:p-5"><SectionHeader title="Unavailable surfaces" /><div className="space-y-2"><Unavailable icon={<Search size={14} />} label="Research reports" to="/app/research" /><Unavailable icon={<Mic2 size={14} />} label="Audio activity" to="/app/audio" /><Unavailable icon={<Video size={14} />} label="Video activity" to="/app/video" /></div></section></aside></div>
  </div></div>
}

function Insight({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="flex items-center gap-3 rounded-lg border border-white/8 p-3"><div className="text-signal">{icon}</div><div className="min-w-0"><p className="text-[0.65rem] text-text-faint">{label}</p><p className="mt-1 truncate text-xs text-white">{value}</p></div></div> }
function Unavailable({ icon, label, to }: { icon: React.ReactNode; label: string; to: string }) { return <Link to={to} className="flex items-center gap-3 rounded-lg border border-white/8 p-3 hover:border-nova/40"><span className="text-text-faint">{icon}</span><span className="flex-1 text-xs text-text-muted">{label}</span><span className="text-[0.6rem] text-text-faint">No API</span></Link> }

