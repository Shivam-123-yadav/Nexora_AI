import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Zap, FolderKanban, MessagesSquare, TrendingUp, ArrowUpRight, Bot } from 'lucide-react'
import StatCard from '@/components/common/StatCard'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { projectsService } from '@/services/projects'
import { chatService } from '@/services/chat'
import { agentsService } from '@/services/agents'
import { aiUsageService } from '@/services/aiUsage'
import type { ChatThread, ProjectSummary } from '@/types'
import type { AgentDef } from '@/constants/agents'

export default function Dashboard() {
  const { user } = useAuth()

  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [agents, setAgents] = useState<AgentDef[]>([])
  const [totalTasks, setTotalTasks] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    Promise.allSettled([
      projectsService.list(),
      chatService.listThreads(),
      agentsService.list(),
      aiUsageService.summary(),
    ]).then(([projectsRes, threadsRes, agentsRes, usageRes]) => {
      if (cancelled) return
      if (projectsRes.status === 'fulfilled') setProjects(projectsRes.value)
      if (threadsRes.status === 'fulfilled') setThreads(threadsRes.value)
      if (agentsRes.status === 'fulfilled') setAgents(agentsRes.value)
      if (usageRes.status === 'fulfilled') {
        setTotalTasks(usageRes.value.reduce((sum, row) => sum + row.call_count, 0))
      }
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [])

  if (!user) return null

  const recentThreads = [...threads]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4)

  return (
    <div className="w-full max-w-none px-4 py-6 sm:px-5 md:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-text">Good to see you, {user.name.split(' ')[0]}</h2>
          <p className="text-sm text-text-faint mt-1">Here's what your agents have been working on.</p>
        </div>
        <Link to="/app/workspace">
          <Button icon={<Zap size={16} />}>Start a new task</Button>
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Credits remaining" value={user.credits.toLocaleString('en-IN')} delta={`of ${user.creditLimit.toLocaleString('en-IN')}`} icon={Zap} />
        <StatCard label="Active projects" value={loading ? '—' : String(projects.length)} icon={FolderKanban} />
        <StatCard label="Total AI tasks" value={loading ? '—' : String(totalTasks ?? 0)} icon={TrendingUp} />
        <StatCard label="Open conversations" value={loading ? '—' : String(threads.length)} icon={MessagesSquare} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-4 sm:p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2 sm:mb-5">
            <h3 className="font-display text-base font-semibold text-text">Recent chats</h3>
            <Link to="/app/workspace" className="text-xs text-nova hover:underline flex items-center gap-1">
              View all <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="space-y-2">
            {recentThreads.length === 0 && !loading && (
              <p className="text-sm text-text-faint px-3 py-6 text-center">No conversations yet — start one from the workspace.</p>
            )}
            {recentThreads.map((t) => (
              <Link
                to="/app/workspace"
                key={t.id}
                className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 hover:bg-white/5 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-text truncate">{t.title}</p>
                  <p className="text-xs text-text-faint mt-1 truncate">{t.preview || 'No messages yet'}</p>
                </div>
                <Badge tone={t.pinned ? 'signal' : 'default'} className="shrink-0">{t.pinned ? 'Pinned' : 'Chat'}</Badge>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2 sm:mb-5">
            <h3 className="font-display text-base font-semibold text-text">Active projects</h3>
            <Link to="/app/projects" className="text-xs text-nova hover:underline flex items-center gap-1">
              View all <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="space-y-4 sm:space-y-5">
            {projects.length === 0 && !loading && (
              <p className="text-sm text-text-faint text-center py-4">No projects yet.</p>
            )}
            {projects.slice(0, 4).map((p) => {
              const progress = p.tasksTotal > 0 ? Math.round((p.tasksDone / p.tasksTotal) * 100) : 0
              return (
                <div key={p.id} className="rounded-xl border border-border/60 bg-surface/40 p-2.5 sm:p-3">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                    <span className="text-text truncate">{p.name}</span>
                    <span className="text-text-faint text-xs shrink-0">{progress}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-gradient-to-r from-nova to-signal" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="mt-2 block text-[0.65rem] text-text-faint">{p.tag}</span>
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display text-base font-semibold text-text">Your agent bench</h3>
          <Link to="/app/agents" className="text-xs text-nova hover:underline flex items-center gap-1">
            Manage agents <ArrowUpRight size={12} />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {agents.slice(0, 4).map((a) => (
            <div key={a.id} className="rounded-xl border border-border p-4 hover:border-nova/40 transition-colors">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-nova">
                <Bot size={15} />
              </div>
              <p className="mt-3 text-sm font-medium text-text">{a.name}</p>
              <p className="text-xs text-text-faint mt-0.5">{a.role}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
