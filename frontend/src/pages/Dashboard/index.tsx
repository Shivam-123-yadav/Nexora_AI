import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity, ArrowRight, ArrowUpRight, Bot, CheckCircle2, CircleAlert, FileText,
  FolderKanban, ImageIcon, MessageSquare, MessagesSquare, Search, Sparkles, TrendingUp,
  Upload, Workflow, X, Zap,
} from 'lucide-react'
import StatCard from '@/components/common/StatCard'
import { Badge, Eyebrow } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { projectsService } from '@/services/projects'
import { chatService } from '@/services/chat'
import { agentsService } from '@/services/agents'
import { aiUsageService, type AIUsageSummaryRow } from '@/services/aiUsage'
import { documentsService } from '@/services/documents'
import { workflowsService, type WorkflowItem, type WorkflowRun } from '@/services/workflows'
import type { ChatThread, DocumentItem, ProjectSummary } from '@/types'
import type { AgentDef } from '@/constants/agents'

const quickActions = [
  { label: 'Chat', detail: 'Start a conversation', icon: MessageSquare, to: '/app/workspace', tone: 'nova' },
  { label: 'Research', detail: 'Investigate a question', icon: Search, to: '/app/research', tone: 'signal' },
  { label: 'Upload document', detail: 'Add knowledge', icon: Upload, to: '/app/documents', tone: 'ember' },
  { label: 'Build agent', detail: 'Add a specialist', icon: Bot, to: '/app/agents', tone: 'nova' },
  { label: 'Create workflow', detail: 'Automate a sequence', icon: Workflow, to: '/app/workflows', tone: 'signal' },
  { label: 'Generate media', detail: 'Open creative studio', icon: ImageIcon, to: '/app/image', tone: 'ember' },
] as const

function dateLabel(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'
  return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
}

function runLabel(run: WorkflowRun) {
  if (run.status === 'succeeded') return 'Completed'
  if (run.status === 'failed') return 'Failed'
  if (run.status === 'running') return 'Running'
  return 'Queued'
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [agents, setAgents] = useState<AgentDef[]>([])
  const [usage, setUsage] = useState<AIUsageSummaryRow[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [workflowRuns, setWorkflowRuns] = useState<Array<{ workflow: WorkflowItem; run: WorkflowRun }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [task, setTask] = useState('')

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)

      const results = await Promise.allSettled([
        projectsService.list(),
        chatService.listThreads(),
        agentsService.list(),
        aiUsageService.summary(),
        documentsService.list(),
        workflowsService.list(),
      ])
      if (cancelled) return

      const [projectsResult, threadsResult, agentsResult, usageResult, documentsResult, workflowsResult] = results

      if (projectsResult.status === 'fulfilled') setProjects(projectsResult.value)
      if (threadsResult.status === 'fulfilled') setThreads(threadsResult.value)
      if (agentsResult.status === 'fulfilled') setAgents(agentsResult.value)
      if (usageResult.status === 'fulfilled') setUsage(usageResult.value)
      if (documentsResult.status === 'fulfilled') setDocuments(documentsResult.value)

      if (workflowsResult.status === 'fulfilled') {
        const runResults = await Promise.allSettled(
          workflowsResult.value.slice(0, 5).map(async (workflow) => ({
            workflow,
            runs: await workflowsService.runs(workflow.id),
          })),
        )
        if (!cancelled) {
          setWorkflowRuns(
            runResults.flatMap((result) =>
              result.status === 'fulfilled'
                ? result.value.runs.slice(0, 2).map((run) => ({ workflow: result.value.workflow, run }))
                : [],
            ),
          )
        }
      }

      if (results.every((result) => result.status === 'rejected')) {
        setError('Nexora could not reach some workspace services.')
      }
      setLoading(false)
    }

    void load()
    return () => { cancelled = true }
  }, [])

  const recentThreads = useMemo(
    () => [...threads].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 5),
    [threads],
  )
  const recentDocuments = useMemo(
    () => [...documents].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()).slice(0, 4),
    [documents],
  )

  const totalTasks = usage.reduce((sum, row) => sum + row.call_count, 0)
  const usedCredits = usage.reduce((sum, row) => sum + row.total_cost_credits, 0)
  const readyDocuments = documents.filter((document) => document.status === 'Ready').length
  const recentRuns = workflowRuns
    .sort((a, b) => new Date(b.run.started_at).getTime() - new Date(a.run.started_at).getTime())
    .slice(0, 5)

  if (!user) return null

  const firstName = user.name.split(' ')[0]
  const usagePercent = user.creditLimit > 0
    ? Math.min(100, Math.round(((user.creditLimit - user.credits) / user.creditLimit) * 100))
    : 0

  const submitTask = (event: React.FormEvent) => {
    event.preventDefault()
    if (task.trim()) navigate(`/app/workspace?prompt=${encodeURIComponent(task.trim())}`)
  }

  return (
    <div className="min-h-full w-full overflow-x-hidden bg-[radial-gradient(circle_at_15%_0%,#263d55_0%,transparent_28%),radial-gradient(circle_at_90%_12%,#30204d_0%,transparent_25%),linear-gradient(135deg,#090d15_0%,#111722_55%,#0b1719_100%)] px-4 py-6 sm:px-6 sm:py-8 md:px-10 md:py-12">
      <div className="mx-auto w-full max-w-[1440px]">

        {/* Header */}
        <header className="mb-8 flex flex-col gap-4 border-b border-white/10 pb-8 sm:mb-10 sm:gap-6 sm:pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <Eyebrow>Your workspace</Eyebrow>
            <h1 className="mt-3 break-words font-display text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl md:text-5xl">
              Good morning, {firstName}.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-text-muted sm:leading-7">
              See your recent activity, open your work, and jump into the next task.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-xl border border-signal/20 bg-signal/5 px-4 py-2.5 text-xs text-signal lg:self-auto">
            <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-signal" />
            Authenticated workspace
          </div>
        </header>

        {error && (
          <div className="mb-8 flex items-start gap-3 rounded-xl border border-ember/30 bg-ember/10 px-4 py-4 text-sm text-ember sm:items-center sm:px-5">
            <CircleAlert size={16} className="mt-0.5 shrink-0 sm:mt-0" />
            <span className="min-w-0 flex-1 break-words">{error}</span>
            <button type="button" onClick={() => setError(null)} className="shrink-0">
              <X size={15} />
            </button>
          </div>
        )}

        {/* Task input area */}
        <section className="relative mb-8 overflow-hidden rounded-2xl border border-white/10 bg-[#141923]/90 p-5 shadow-2xl sm:mb-10 sm:p-6 md:p-8">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-nova/15 blur-3xl" />
          <div className="relative">
            <div className="mb-5 flex items-center gap-2">
              <Zap size={17} className="shrink-0 text-signal" />
              <p className="text-xs font-mono uppercase tracking-[0.18em] text-text-faint">Start with a task</p>
            </div>

            <form onSubmit={submitTask} className="flex flex-col gap-3 sm:gap-4 md:flex-row">
              <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/15 bg-black/25 px-4 py-3.5 focus-within:border-nova/70">
                <Sparkles size={18} className="shrink-0 text-nova" />
                <input
                  value={task}
                  onChange={(event) => setTask(event.target.value)}
                  placeholder="Start a task for Nexora…"
                  className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-text-faint"
                />
              </div>
              <Button type="submit" disabled={!task.trim()} icon={<ArrowRight size={16} />} className="w-full md:w-auto">
                Start task
              </Button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-text-faint">
              <span className="shrink-0">Try:</span>
              <button type="button" onClick={() => setTask('Summarize my latest documents')} className="text-left hover:text-signal">
                Summarize my latest documents
              </button>
              <span className="hidden sm:inline">·</span>
              <button type="button" onClick={() => setTask('Research the strongest next move for this project')} className="text-left hover:text-signal">
                Research a next move
              </button>
              <span className="hidden sm:inline">·</span>
              <button type="button" onClick={() => setTask('Draft a launch plan')} className="text-left hover:text-signal">
                Draft a launch plan
              </button>
            </div>
          </div>
        </section>

        {/* Stat cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:mb-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          <StatCard
            label="Credits remaining"
            value={user.credits.toLocaleString('en-IN')}
            delta={`${usagePercent}% used`}
            icon={Zap}
          />
          <StatCard
            label="AI tasks"
            value={loading ? '—' : totalTasks.toLocaleString('en-IN')}
            delta={usage.length ? `${usage.length} active surfaces` : 'No usage data'}
            icon={TrendingUp}
          />
          <StatCard
            label="Active projects"
            value={loading ? '—' : String(projects.length)}
            delta="Workspace projects"
            icon={FolderKanban}
          />
          <StatCard
            label="Ready documents"
            value={loading ? '—' : String(readyDocuments)}
            delta={`${documents.length} total sources`}
            icon={FileText}
          />
        </div>

        <div className="grid gap-6 sm:gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
          <main className="min-w-0 space-y-6 sm:space-y-8">

            {/* Activity feed */}
            <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-5 sm:p-6 md:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-mono uppercase tracking-wider text-text-faint">Recent activity / 01</p>
                  <h2 className="mt-1.5 font-display text-xl font-semibold text-white">Recent activity</h2>
                </div>
                <Badge tone={loading ? 'default' : 'signal'}>{loading ? 'Syncing' : 'Live data'}</Badge>
              </div>

              {loading ? (
                <FeedSkeleton />
              ) : (
                <div className="space-y-3">
                  <ActivityRow
                    icon={<MessagesSquare size={15} />}
                    label={recentThreads[0] ? `Conversation: ${recentThreads[0].title}` : 'No recent conversations'}
                    detail={recentThreads[0]?.preview || 'Start a task to create workspace activity.'}
                    time={recentThreads[0] ? dateLabel(recentThreads[0].updatedAt) : undefined}
                    tone="nova"
                  />
                  <ActivityRow
                    icon={<Bot size={15} />}
                    label={agents.length ? `${agents.length} agents ready to help` : 'No agents available yet'}
                    detail={agents.length ? agents.slice(0, 2).map((agent) => agent.name).join(' · ') : 'Build your first specialist.'}
                    tone="signal"
                  />
                  <ActivityRow
                    icon={<Workflow size={15} />}
                    label={recentRuns[0] ? `${recentRuns[0].workflow.name} run ${runLabel(recentRuns[0].run).toLowerCase()}` : 'No workflow runs yet'}
                    detail={recentRuns[0] ? `${recentRuns[0].workflow.steps.length} persisted agent steps` : 'Create a workflow to automate repeated work.'}
                    time={recentRuns[0] ? dateLabel(recentRuns[0].run.started_at) : undefined}
                    tone="ember"
                  />
                  <ActivityRow
                    icon={<FileText size={15} />}
                    label={recentDocuments[0] ? `Document added: ${recentDocuments[0].name}` : 'No document activity'}
                    detail={recentDocuments[0] ? `${recentDocuments[0].type} · ${recentDocuments[0].status}` : 'Upload a source to build your knowledge base.'}
                    time={recentDocuments[0] ? dateLabel(recentDocuments[0].uploadedAt) : undefined}
                    tone="signal"
                  />
                </div>
              )}
            </section>

            {/* Threads + projects */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-5 sm:p-6 md:p-8">
                <SectionHeader title="Continue where you left off" to="/app/workspace" action="Open workspace" />
                {recentThreads.length ? (
                  <div className="space-y-3">
                    {recentThreads.slice(0, 3).map((thread) => (
                      <Link
                        key={thread.id}
                        to="/app/workspace"
                        className="flex items-center gap-3 rounded-xl border border-white/8 p-4 transition-colors hover:border-nova/40 hover:bg-white/[.03] sm:gap-4"
                      >
                        <div className="shrink-0 rounded-lg bg-nova/10 p-2.5 text-nova">
                          <MessageSquare size={15} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-white">{thread.title}</p>
                          <p className="mt-1.5 truncate text-xs text-text-faint">{thread.preview || 'No messages yet'}</p>
                        </div>
                        <ArrowRight size={14} className="shrink-0 text-text-faint" />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <EmptyState text="Your next conversation will appear here." to="/app/workspace" action="Open workspace" />
                )}
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-5 sm:p-6 md:p-8">
                <SectionHeader title="Active projects" to="/app/projects" action="View all" />
                {projects.length ? (
                  <div className="space-y-4">
                    {projects.slice(0, 3).map((project) => {
                      const progress = project.tasksTotal ? Math.round((project.tasksDone / project.tasksTotal) * 100) : 0
                      return (
                        <Link
                          key={project.id}
                          to={`/app/projects/${project.id}`}
                          className="block rounded-xl border border-white/8 p-4 hover:border-signal/40"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="min-w-0 truncate text-sm text-white">{project.name}</span>
                            <span className="shrink-0 text-xs text-signal">{progress}%</span>
                          </div>
                          <div className="mt-3 h-1.5 rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-nova to-signal"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <p className="mt-3 truncate text-[0.65rem] text-text-faint">
                            {project.tag} · {dateLabel(project.updatedAt)}
                          </p>
                        </Link>
                      )
                    })}
                  </div>
                ) : (
                  <EmptyState text="Create a project to give your work a home." to="/app/projects" action="Create project" />
                )}
              </section>
            </div>

            {/* Workflow runs */}
            <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-5 sm:p-6 md:p-8">
              <SectionHeader title="Recent workflow runs" to="/app/workflows" action="Open workflows" />
              {recentRuns.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {recentRuns.map(({ workflow, run }) => (
                    <Link
                      key={run.id}
                      to="/app/workflows"
                      className="rounded-xl border border-white/8 p-4 hover:border-nova/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-sm text-white">{workflow.name}</span>
                        <Badge tone={run.status === 'succeeded' ? 'signal' : run.status === 'failed' ? 'ember' : 'default'}>
                          {runLabel(run)}
                        </Badge>
                      </div>
                      <p className="mt-3 text-xs text-text-faint">
                        {workflow.steps.length} agent steps · {dateLabel(run.started_at)}
                      </p>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState text="No workflow runs have been recorded yet." to="/app/workflows" action="Build workflow" />
              )}
            </section>
          </main>

          {/* Sidebar */}
          <aside className="space-y-6 xl:w-[380px]">
            <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-5 md:p-6">
              <div className="mb-5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-mono uppercase tracking-wider text-text-faint">Usage / 02</p>
                  <h2 className="mt-1.5 font-display text-lg font-semibold text-white">Credits</h2>
                </div>
                <Activity size={17} className="shrink-0 text-signal" />
              </div>

              <div className="flex flex-wrap items-end justify-between gap-2">
                <span className="font-display text-3xl text-white">{user.credits.toLocaleString('en-IN')}</span>
                <span className="pb-1 text-xs text-text-faint">of {user.creditLimit.toLocaleString('en-IN')} credits</span>
              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-signal to-nova" style={{ width: `${usagePercent}%` }} />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-white/[.04] p-3 sm:p-4">
                  <p className="text-[0.65rem] text-text-faint">Recorded usage</p>
                  <p className="mt-1.5 truncate text-sm text-white">{usedCredits.toLocaleString('en-IN')} credits</p>
                </div>
                <div className="rounded-lg bg-white/[.04] p-3 sm:p-4">
                  <p className="text-[0.65rem] text-text-faint">Usage surfaces</p>
                  <p className="mt-1.5 text-sm text-white">{usage.length}</p>
                </div>
              </div>

              <Link to="/app/billing" className="mt-5 block text-xs text-nova hover:text-white">
                Manage credits <ArrowRight size={13} className="ml-1 inline" />
              </Link>
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5 md:p-6">
              <SectionHeader title="Agents" to="/app/agents" action="Manage" />
              {agents.length ? (
                <div className="space-y-3">
                  {agents.slice(0, 5).map((agent) => (
                    <div key={agent.id} className="flex items-center gap-3 rounded-lg border border-white/8 px-4 py-3">
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                          agent.color === 'signal'
                            ? 'bg-signal/15 text-signal'
                            : agent.color === 'ember'
                              ? 'bg-ember/15 text-ember'
                              : 'bg-nova/15 text-nova'
                        }`}
                      >
                        {agent.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs text-white">{agent.name}</p>
                        <p className="mt-1 truncate text-[0.65rem] text-text-faint">{agent.role}</p>
                      </div>
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-text-faint" title="Live status unavailable" />
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState text="No agents in your workspace yet." to="/app/agents" action="Build agent" />
              )}
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5 md:p-6">
              <SectionHeader title="Documents" to="/app/documents" action="Open library" />
              {recentDocuments.length ? (
                <div className="space-y-3">
                  {recentDocuments.map((document) => (
                    <Link
                      key={document.id}
                      to="/app/documents"
                      className="flex items-center gap-3 rounded-lg border border-white/8 p-3 hover:border-signal/40"
                    >
                      <FileText size={15} className="shrink-0 text-signal" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs text-white">{document.name}</p>
                        <p className="mt-1.5 truncate text-[0.65rem] text-text-faint">{document.status} · {document.size}</p>
                      </div>
                      <CheckCircle2 size={14} className={`shrink-0 ${document.status === 'Ready' ? 'text-signal' : 'text-text-faint'}`} />
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState text="No documents processed yet." to="/app/documents" action="Add source" />
              )}
            </section>
          </aside>
        </div>

        {/* Launchpad */}
        <section className="mt-8 sm:mt-10">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-text-faint">Quick actions / 03</p>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-white">Choose your next step</h2>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {quickActions.map(({ label, detail, icon: Icon, to, tone }) => (
              <Link
                key={label}
                to={to}
                className="group min-w-0 rounded-xl border border-white/10 bg-white/[.03] p-3 transition-all hover:-translate-y-0.5 hover:border-white/25 sm:p-4"
              >
                <div
                  className={`mb-4 flex h-8 w-8 items-center justify-center rounded-lg sm:mb-5 ${
                    tone === 'signal' ? 'bg-signal/10 text-signal' : tone === 'ember' ? 'bg-ember/10 text-ember' : 'bg-nova/10 text-nova'
                  }`}
                >
                  <Icon size={15} />
                </div>
                <p className="truncate text-xs font-medium text-white">{label}</p>
                <p className="mt-1.5 line-clamp-2 text-[0.65rem] leading-5 text-text-faint">{detail}</p>
              </Link>
            ))}
          </div>
        </section>

      </div>
    </div>
  )
}

function SectionHeader({ title, to, action }: { title: string; to: string; action: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2 className="min-w-0 font-display text-base font-semibold text-white">{title}</h2>
      <Link to={to} className="flex shrink-0 items-center gap-1 text-xs text-nova hover:text-white">
        {action}
        <ArrowUpRight size={12} />
      </Link>
    </div>
  )
}

function ActivityRow({
  icon,
  label,
  detail,
  time,
  tone,
}: {
  icon: React.ReactNode
  label: string
  detail: string
  time?: string
  tone: 'nova' | 'signal' | 'ember'
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/8 p-4 sm:gap-4">
      <div className={`mt-0.5 shrink-0 rounded-lg p-2.5 ${tone === 'signal' ? 'bg-signal/10 text-signal' : tone === 'ember' ? 'bg-ember/10 text-ember' : 'bg-nova/10 text-nova'}`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-white">{label}</p>
        <p className="mt-1.5 truncate text-xs text-text-faint">{detail}</p>
      </div>
      {time && <span className="shrink-0 pt-0.5 text-[0.65rem] text-text-faint">{time}</span>}
    </div>
  )
}

function EmptyState({ text, to, action }: { text: string; to: string; action: string }) {
  return (
    <div className="rounded-xl border border-dashed border-white/10 p-5 text-center sm:p-6">
      <p className="break-words text-xs text-text-faint">{text}</p>
      <Link to={to} className="mt-3 inline-block text-xs text-nova hover:text-white">
        {action} <ArrowRight size={12} className="ml-1 inline" />
      </Link>
    </div>
  )
}

function FeedSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4].map((item) => (
        <div key={item} className="flex animate-pulse gap-3 rounded-xl border border-white/8 p-4 sm:gap-4">
          <div className="h-8 w-8 shrink-0 rounded-lg bg-white/10" />
          <div className="min-w-0 flex-1">
            <div className="h-3 w-1/2 rounded bg-white/10" />
            <div className="mt-2.5 h-3 w-3/4 rounded bg-white/8" />
          </div>
        </div>
      ))}
    </div>
  )
}