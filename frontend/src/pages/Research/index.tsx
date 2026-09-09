import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight, BookOpen, Check, CircleAlert, Download, ExternalLink, FileText, FlaskConical, History,
  Loader2, MessageSquare, Network, Search, Send, Target, X, Zap,
} from 'lucide-react'
import { Badge, Eyebrow } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { researchService } from '@/services/research'
import { projectsService } from '@/services/projects'
import { ApiError } from '@/services/api'
import type { ProjectSummary } from '@/types'

type ResearchMode = 'Quick Scan' | 'Deep Research' | 'Compare' | 'Investigate'
type HistoryItem = { id: string; query: string; mode: ResearchMode; report: string; createdAt: string; projectId?: string }
type Section = { title: string; content: string }

const modes: { id: ResearchMode; detail: string; icon: typeof Target }[] = [
  { id: 'Quick Scan', detail: 'Fast orientation', icon: Zap },
  { id: 'Deep Research', detail: 'Trace the full picture', icon: FlaskConical },
  { id: 'Compare', detail: 'Put ideas side by side', icon: Network },
  { id: 'Investigate', detail: 'Follow the signal', icon: Target },
]

const prompts = [
  'Compare Django vs FastAPI for a production platform in 2026',
  'Investigate the strongest open source vector databases for a small team',
  'Deep research: how should a startup design an AI evaluation loop?',
]

const stages = ['Discovering', 'Searching', 'Cross-checking', 'Reasoning', 'Writing']
const HISTORY_KEY = 'nexora-research-history'

function extractSources(report: string) {
  const urls = report.match(/https?:\/\/[^\s)\]}>'"]+/gi) || []
  return [...new Set(urls)]
    .map((url) => {
      try {
        return { url, domain: new URL(url).hostname.replace(/^www\./, '') }
      } catch {
        return null
      }
    })
    .filter((source): source is { url: string; domain: string } => source !== null)
}

function splitReport(report: string): Section[] {
  const headings = ['Executive Summary', 'Key Findings', 'Evidence', 'Comparison', 'Conclusion']
  const matches = headings
    .map((title) => ({ title, index: report.toLowerCase().indexOf(title.toLowerCase()) }))
    .filter((item) => item.index >= 0)
    .sort((a, b) => a.index - b.index)

  if (matches.length < 2) return [{ title: 'Executive Summary', content: report }]

  return matches
    .map((match, index) => ({
      title: match.title,
      content: report
        .slice(match.index + match.title.length, matches[index + 1]?.index ?? report.length)
        .replace(/^\s*[:\-#]+\s*/, '')
        .trim(),
    }))
    .filter((section) => section.content)
}

export default function Research() {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<ResearchMode>('Deep Research')
  const [report, setReport] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activity, setActivity] = useState(0)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [historySearch, setHistorySearch] = useState('')
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [savedProjectId, setSavedProjectId] = useState<string | null>(null)
  const [followUp, setFollowUp] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const [showProjectMenu, setShowProjectMenu] = useState(false)
  const activityTimer = useRef<number | null>(null)

  useEffect(() => {
    try {
      setHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') as HistoryItem[])
    } catch {
      setHistory([])
    }
    projectsService.list().then(setProjects).catch(() => setProjects([]))
    return () => { if (activityTimer.current) window.clearInterval(activityTimer.current) }
  }, [])

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)))
  }, [history])

  const runResearch = async (event?: React.FormEvent, submittedQuery = query) => {
    event?.preventDefault()
    const trimmed = submittedQuery.trim()
    if (!trimmed) return

    setQuery(trimmed)
    setLoading(true)
    setError(null)
    setReport(null)
    setSavedProjectId(null)
    setActivity(0)

    activityTimer.current = window.setInterval(() => setActivity((current) => (current + 1) % stages.length), 1200)

    try {
      const res = await researchService.run(`${mode}: ${trimmed}`)
      setReport(res.summary)
      setHistory((current) => [
        { id: crypto.randomUUID(), query: trimmed, mode, report: res.summary, createdAt: new Date().toISOString() },
        ...current,
      ].slice(0, 20))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not run that research task.')
    } finally {
      if (activityTimer.current) window.clearInterval(activityTimer.current)
      setLoading(false)
    }
  }

  const handleExport = () => {
    if (!report) return
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `nexora-research-${Date.now()}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const saveToProject = (id: string) => {
    if (!report) return
    setSavedProjectId(id)
    setShowProjectMenu(false)
  }

  const loadHistory = (item: HistoryItem) => {
    setQuery(item.query)
    setMode(item.mode)
    setReport(item.report)
    setSavedProjectId(item.projectId || null)
    setShowHistory(false)
  }

  const sendFollowUp = () => {
    if (!followUp.trim()) return
    void runResearch(undefined, `${query}. Follow-up: ${followUp}`)
    setFollowUp('')
  }

  const sections = report ? splitReport(report) : []
  const sources = report ? extractSources(report) : []
  const visibleHistory = useMemo(
    () => history.filter((item) => item.query.toLowerCase().includes(historySearch.toLowerCase())),
    [history, historySearch],
  )

  return (
    <div className="min-h-full bg-[radial-gradient(circle_at_14%_0%,#263d55_0%,transparent_30%),radial-gradient(circle_at_85%_20%,#2d1d4b_0%,transparent_28%),linear-gradient(135deg,#090d15_0%,#101722_55%,#0c1719_100%)] px-5 py-8 md:px-10 md:py-12">
      <div className="mx-auto max-w-[1440px]">

        {/* Header */}
        <header className="mb-9 flex flex-col gap-6 border-b border-white/10 pb-9 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Eyebrow>Autonomous research laboratory</Eyebrow>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-white md:text-5xl">
              Deep Research Lab
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-text-muted">
              Give Nexora a direction. The lab turns an open question into a clear, inspectable report.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHistory((value) => !value)}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-white/10 bg-white/[.04] px-4 py-2.5 text-sm text-text-muted transition-colors hover:border-nova/50 hover:text-white lg:self-auto"
          >
            <History size={16} />
            Research history
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-xs">{history.length}</span>
          </button>
        </header>

        {error && (
          <div className="mb-8 flex items-center gap-3 rounded-xl border border-ember/30 bg-ember/10 px-5 py-4 text-sm text-ember">
            <CircleAlert size={16} />
            {error}
            <button type="button" onClick={() => setError(null)} className="ml-auto">
              <X size={15} />
            </button>
          </div>
        )}

        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
          <main className="min-w-0 space-y-6">

            {/* Command deck */}
            <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#141923]/90 p-6 shadow-2xl md:p-8">
              <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-nova/10 blur-3xl" />
              <div className="relative">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-[0.18em] text-text-faint">Command deck / 01</p>
                    <h2 className="mt-1.5 font-display text-xl font-semibold text-white">What should the lab investigate?</h2>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-text-faint">
                    <span className="h-1.5 w-1.5 rounded-full bg-signal" /> No live telemetry
                  </div>
                </div>

                <form onSubmit={(event) => void runResearch(event)}>
                  <div className="rounded-2xl border border-white/15 bg-black/25 p-4 transition-colors focus-within:border-nova/70 md:p-5">
                    <textarea
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      rows={3}
                      placeholder="Ask a question worth investigating..."
                      className="w-full resize-none bg-transparent text-lg leading-8 text-white outline-none placeholder:text-text-faint"
                    />
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <span className="text-xs text-text-faint">{query.length}/600</span>
                      <Button
                        type="submit"
                        size="lg"
                        disabled={loading || !query.trim()}
                        icon={loading ? <Loader2 size={17} className="animate-spin" /> : <ArrowRight size={17} />}
                      >
                        {loading ? 'Lab is working…' : 'Run research'}
                      </Button>
                    </div>
                  </div>
                </form>

                <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                  {modes.map(({ id, detail, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMode(id)}
                      className={`rounded-xl border p-4 text-left transition-all ${
                        mode === id
                          ? 'border-nova/60 bg-nova/15 shadow-[0_0_24px_-14px_#7c5cfc]'
                          : 'border-white/8 bg-white/[.025] hover:border-white/20'
                      }`}
                    >
                      <Icon size={16} className={mode === id ? 'text-nova' : 'text-text-faint'} />
                      <span className="mt-2.5 block text-xs font-medium text-white">{id}</span>
                      <span className="mt-1 block text-[0.65rem] text-text-faint">{detail}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Prompt suggestions */}
            <div className="flex flex-wrap gap-2.5">
              <span className="mr-1 py-2 text-xs font-mono uppercase tracking-wider text-text-faint">Try a direction</span>
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    setQuery(prompt)
                    setMode(prompt.startsWith('Compare') ? 'Compare' : prompt.startsWith('Investigate') ? 'Investigate' : 'Deep Research')
                  }}
                  className="rounded-full border border-white/10 bg-white/[.025] px-4 py-2.5 text-left text-xs text-text-muted transition-colors hover:border-signal/40 hover:text-signal"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {loading && <Pipeline activity={activity} />}
            {!loading && !report && (
              <EmptyLab onPrompt={(prompt) => { setQuery(prompt); setMode('Deep Research') }} />
            )}
            {report && !loading && (
              <ReportView
                sections={sections}
                sources={sources}
                onExport={handleExport}
                projects={projects}
                savedProjectId={savedProjectId}
                showProjectMenu={showProjectMenu}
                onToggleProjectMenu={() => setShowProjectMenu((value) => !value)}
                onSaveProject={saveToProject}
              />
            )}

            {report && !loading && (
              <section className="rounded-2xl border border-white/10 bg-[#141923]/85 p-5 md:p-6">
                <div className="mb-4 flex items-center gap-2">
                  <MessageSquare size={16} className="text-signal" />
                  <h2 className="font-display text-lg font-semibold text-white">Ask a follow-up</h2>
                </div>
                <div className="flex gap-2.5 rounded-xl border border-white/10 bg-black/20 p-3 focus-within:border-signal/50">
                  <input
                    value={followUp}
                    onChange={(event) => setFollowUp(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter') sendFollowUp() }}
                    placeholder="Challenge a finding or narrow the question..."
                    className="min-w-0 flex-1 bg-transparent px-2 text-sm text-white outline-none placeholder:text-text-faint"
                  />
                  <button
                    type="button"
                    disabled={!followUp.trim() || loading}
                    onClick={sendFollowUp}
                    className="rounded-lg bg-signal/15 p-2.5 text-signal transition-colors hover:bg-signal/25 disabled:opacity-40"
                    aria-label="Send follow-up"
                  >
                    <Send size={16} />
                  </button>
                </div>
              </section>
            )}
          </main>

          {/* Sidebar */}
          <aside className="space-y-6">
            <ActivityPanel loading={loading} activity={activity} sources={sources} />

            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
              <div className="flex items-center gap-2">
                <BookOpen size={16} className="text-nova" />
                <h3 className="text-sm font-medium text-white">Research memory</h3>
              </div>
              <p className="mt-3 text-xs leading-6 text-text-faint">
                Reports are kept locally in this browser until persistent research storage is available.
              </p>
              <button type="button" onClick={() => setShowHistory(true)} className="mt-4 text-xs text-nova hover:text-white">
                Open previous reports <ArrowRight size={13} className="ml-1 inline" />
              </button>
            </section>
          </aside>
        </div>

        {/* History drawer */}
        {showHistory && (
          <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={() => setShowHistory(false)}>
            <aside
              className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto border-l border-white/10 bg-[#101521] p-6 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <Eyebrow>Research memory</Eyebrow>
                  <h2 className="mt-2.5 font-display text-2xl font-semibold text-white">Previous reports</h2>
                </div>
                <button type="button" onClick={() => setShowHistory(false)} className="rounded-lg p-2 text-text-faint hover:bg-white/10 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="mt-6 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3">
                <Search size={15} className="text-text-faint" />
                <input
                  value={historySearch}
                  onChange={(event) => setHistorySearch(event.target.value)}
                  placeholder="Search research memory"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-text-faint"
                />
              </div>

              <div className="mt-6 space-y-3">
                {visibleHistory.length ? (
                  visibleHistory.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => loadHistory(item)}
                      className="w-full rounded-xl border border-white/8 bg-white/[.025] p-4 text-left transition-colors hover:border-nova/50"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <Badge tone="nova">{item.mode}</Badge>
                        <span className="text-[0.65rem] text-text-faint">{new Date(item.createdAt).toLocaleDateString('en-IN')}</span>
                      </div>
                      <p className="mt-2.5 line-clamp-3 text-sm text-white">{item.query}</p>
                    </button>
                  ))
                ) : (
                  <p className="py-10 text-center text-sm text-text-faint">No saved reports match that search.</p>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}

function Pipeline({ activity }: { activity: number }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#141923]/85 p-6 md:p-7">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-text-faint">Lab request in flight</p>
          <h2 className="mt-1.5 font-display text-xl font-semibold text-white">Nexora is reasoning</h2>
        </div>
        <Loader2 size={20} className="animate-spin text-signal" />
      </div>

      <div className="mt-7 grid grid-cols-5 gap-3">
        {stages.map((stage, index) => (
          <div key={stage} className="min-w-0">
            <div className={`mb-2.5 h-1 rounded-full transition-colors duration-500 ${index === activity ? 'bg-signal shadow-[0_0_14px_#33e6c8]' : 'bg-white/10'}`} />
            <span className={`block truncate text-[0.62rem] ${index === activity ? 'text-signal' : 'text-text-faint'}`}>{stage}</span>
          </div>
        ))}
      </div>

      <p className="mt-6 text-xs leading-6 text-text-faint">
        The current API exposes request completion only. Stage labels are a visual map of the research workflow, not live provider telemetry.
      </p>
    </section>
  )
}

function ActivityPanel({
  loading,
  activity,
  sources,
}: {
  loading: boolean
  activity: number
  sources: { url: string; domain: string }[]
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#141923]/85 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${loading ? 'animate-pulse bg-signal shadow-[0_0_12px_#33e6c8]' : 'bg-text-faint'}`} />
          <h2 className="text-sm font-medium text-white">Agent activity</h2>
        </div>
        <Badge tone={loading ? 'signal' : 'default'}>{loading ? stages[activity] : 'Idle'}</Badge>
      </div>

      {loading ? (
        <div className="mt-6 space-y-3.5">
          <div className="h-3 w-4/5 animate-pulse rounded bg-white/10" />
          <div className="h-3 w-3/5 animate-pulse rounded bg-white/10" />
          <p className="pt-2 text-xs leading-5 text-text-muted">
            Request is being handled by the Research Agent. Live step metadata is not available.
          </p>
        </div>
      ) : sources.length ? (
        <div className="mt-6 space-y-2.5">
          <p className="text-xs uppercase tracking-wider text-text-faint">Signals returned in report</p>
          {sources.map((source) => (
            <a
              key={source.url}
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-lg border border-white/8 p-3 text-xs text-text-muted hover:border-signal/40 hover:text-signal"
            >
              <ExternalLink size={13} />
              {source.domain}
            </a>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-white/10 p-5 text-center">
          <Network size={20} className="mx-auto text-text-faint" />
          <p className="mt-3 text-xs leading-6 text-text-faint">No source metadata was returned with the last request.</p>
        </div>
      )}
    </section>
  )
}

function ReportView({
  sections,
  sources,
  onExport,
  projects,
  savedProjectId,
  showProjectMenu,
  onToggleProjectMenu,
  onSaveProject,
}: {
  sections: Section[]
  sources: { url: string; domain: string }[]
  onExport: () => void
  projects: ProjectSummary[]
  savedProjectId: string | null
  showProjectMenu: boolean
  onToggleProjectMenu: () => void
  onSaveProject: (id: string) => void
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#f0eee8] text-[#1d2430] shadow-2xl">
      <div className="flex flex-col gap-4 border-b border-[#1d24301a] px-6 py-6 md:flex-row md:items-center md:justify-between md:px-8">
        <div>
          <p className="text-[0.65rem] font-mono uppercase tracking-[0.18em] text-[#5b6873]">Research dossier</p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold">Findings & reasoning</h2>
          <p className="mt-1.5 text-xs text-[#65717b]">Structured from the response returned by the Research Agent.</p>
        </div>

        <div className="flex gap-2.5">
          <Button variant="secondary" size="sm" icon={<Download size={14} />} onClick={onExport}>
            Export report
          </Button>
          <div className="relative">
            <Button
              variant="secondary"
              size="sm"
              icon={savedProjectId ? <Check size={14} /> : <BookOpen size={14} />}
              onClick={onToggleProjectMenu}
            >
              {savedProjectId ? 'Saved' : 'Save to project'}
            </Button>
            {showProjectMenu && (
              <div className="absolute right-0 top-full z-10 mt-2 w-56 rounded-xl border border-border bg-surface p-2.5 shadow-2xl">
                <p className="px-2 py-1.5 text-[0.65rem] uppercase tracking-wider text-text-faint">Choose a project</p>
                {projects.length ? (
                  projects.map((project) => (
                    <button
                      type="button"
                      key={project.id}
                      onClick={() => onSaveProject(project.id)}
                      className="block w-full rounded-lg px-2.5 py-2.5 text-left text-xs text-text-muted hover:bg-white/10 hover:text-white"
                    >
                      {project.name}
                    </button>
                  ))
                ) : (
                  <p className="px-2.5 py-2.5 text-xs text-text-faint">No projects available.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 p-4 md:p-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="min-w-0 space-y-4">
          {sections.map((section, index) => (
            <div
              key={section.title}
              className={index === 0
                ? 'rounded-2xl border border-[#7c5cfc35] bg-[#f4f0ff] p-4 md:p-5'
                : 'rounded-2xl border border-[#1d24301a] bg-[#faf8f5] p-4 md:p-5'}
            >
              <div className="mb-2.5 flex items-center gap-2">
                <span className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-[#7c5cfc]">0{index + 1}</span>
                <h3 className="font-display text-lg font-semibold text-[#1d2430]">{section.title}</h3>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-6 text-[#46515c]">{section.content}</p>
            </div>
          ))}
        </article>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-[#1d24301a] bg-[#f8f7f4] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1d2430]">
              <Target size={15} className="text-[#7c5cfc]" /> Confidence
            </div>
            <p className="mt-2 text-xs leading-6 text-[#65717b]">Confidence metadata was not returned by the Research Agent.</p>
            <Badge className="mt-3" tone="default">Not provided</Badge>
          </div>

          <div className="rounded-2xl border border-[#1d24301a] bg-[#f8f7f4] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1d2430]">
              <FileText size={15} className="text-[#33a991]" /> Evidence
            </div>
            {sources.length ? (
              <div className="mt-3 space-y-2">
                {sources.map((source) => (
                  <a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-[#3a746c] hover:underline">
                    <ExternalLink size={12} />
                    {source.domain}
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs leading-6 text-[#65717b]">No source links were included in this response.</p>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}

function EmptyLab({ onPrompt }: { onPrompt: (prompt: string) => void }) {
  return (
    <section className="rounded-2xl border border-dashed border-white/15 bg-white/[.025] p-10 text-center md:p-16">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-nova/25 to-signal/15 text-signal shadow-[0_0_40px_-14px_#33e6c8]">
        <FlaskConical size={30} />
      </div>
      <h2 className="mt-6 font-display text-2xl font-semibold text-white">The lab is ready for a question</h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-text-muted">
        Start with a comparison, trace a decision, or ask Nexora to orient you in a new domain.
      </p>
      <div className="mx-auto mt-7 grid max-w-2xl gap-3 text-left sm:grid-cols-3">
        {['What changed in…?', 'Compare these approaches…', 'Investigate the risks of…'].map((prompt) => (
          <button
            type="button"
            key={prompt}
            onClick={() => onPrompt(prompt)}
            className="rounded-xl border border-white/10 bg-white/[.03] p-4 text-xs text-text-muted hover:border-nova/50 hover:text-white"
          >
            {prompt}
            <ArrowRight size={13} className="mt-4 text-nova" />
          </button>
        ))}
      </div>
    </section>
  )
}