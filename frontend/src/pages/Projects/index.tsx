import { useEffect, useState } from 'react'
import { Plus, MoreHorizontal } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { projectsService } from '@/services/projects'
import { ApiError } from '@/services/api'
import type { ProjectSummary } from '@/types'

export default function Projects() {
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    projectsService
      .list()
      .then(setProjects)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load projects.'))
      .finally(() => setLoading(false))
  }, [])

  const handleNewProject = async () => {
    const name = window.prompt('Project name')
    if (!name) return
    setCreating(true)
    setError(null)
    try {
      const project = await projectsService.create({ name, description: '', tag: 'General', tasksDone: 0, tasksTotal: 0 })
      setProjects((prev) => [project, ...prev])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create that project.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        description="Group tasks, chats, and documents that belong together."
        action={<Button icon={<Plus size={16} />} onClick={handleNewProject} disabled={creating}>New project</Button>}
      />

      {error && <p className="mb-4 text-sm text-ember">{error}</p>}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading && <p className="text-sm text-text-faint">Loading projects…</p>}
        {!loading && projects.length === 0 && (
          <p className="text-sm text-text-faint">No projects yet — create your first one.</p>
        )}
        {projects.map((p) => {
          const progress = p.tasksTotal > 0 ? (p.tasksDone / p.tasksTotal) * 100 : 0
          return (
            <Card key={p.id} className="p-5">
              <div className="flex items-start justify-between">
                <Badge>{p.tag}</Badge>
                <button className="text-text-faint hover:text-text transition-colors" aria-label={`More options for ${p.name}`}>
                  <MoreHorizontal size={16} />
                </button>
              </div>
              <h3 className="mt-3.5 font-display text-base font-semibold text-text">{p.name}</h3>
              <p className="mt-1.5 text-sm text-text-faint leading-relaxed">{p.description}</p>
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-text-muted">{p.tasksDone} of {p.tasksTotal} tasks</span>
                  <span className="text-text-faint">{new Date(p.updatedAt).toLocaleDateString('en-IN')}</span>
                </div>
                <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-nova to-signal" style={{ width: `${progress}%` }} />
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
