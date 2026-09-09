import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Workspace from '@/pages/Workspace'
import Button from '@/components/ui/Button'
import { ApiError } from '@/services/api'
import { projectsService } from '@/services/projects'
import type { ProjectSummary } from '@/types'

export default function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const [project, setProject] = useState<ProjectSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!projectId) return

    projectsService.get(projectId)
      .then(setProject)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load this project.'))
      .finally(() => setLoading(false))
  }, [projectId])

  if (loading) return <div className="p-8 text-sm text-text-faint">Loading project...</div>
  if (!project || !projectId) return <div className="p-8 text-sm text-ember">Project not found.</div>

  return (
    <div className="min-w-0">
      <div className="border-b border-border bg-surface/80 px-5 py-5 md:px-8">
        <div className="mx-auto max-w-[1600px]">
          <Link to="/app/projects" className="mb-4 inline-flex items-center gap-2 text-sm text-text-faint hover:text-text">
            <ArrowLeft size={15} /> Projects
          </Link>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-signal">Project workspace</p>
              <h1 className="mt-1 font-display text-2xl font-semibold text-text">{project.name}</h1>
              <p className="mt-1 max-w-2xl text-sm text-text-faint">{project.description || 'A private space for focused work.'}</p>
            </div>
            <Button variant="secondary" onClick={() => navigate('/app/projects')}>All projects</Button>
          </div>
        </div>
      </div>

      {error && <div className="mx-auto mt-5 max-w-[1600px] px-5 text-sm text-ember md:px-8">{error}</div>}

      <div className="mx-auto max-w-[1600px] px-5 py-6 md:px-8">
        <div className="min-h-[calc(100vh-12rem)] min-w-0 overflow-hidden rounded-2xl border border-border bg-void">
          <Workspace projectId={projectId} />
        </div>
      </div>
    </div>
  )
}
