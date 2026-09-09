import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { projectsService } from '@/services/projects'
import { ApiError } from '@/services/api'
import type { ProjectSummary } from '@/types'

type ProjectDraft = {
  name: string
  description: string
  tag: string
}

const emptyDraft: ProjectDraft = {
  name: '',
  description: '',
  tag: 'General',
}

export default function Projects() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [tagFilter, setTagFilter] = useState('all')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectSummary | null>(null)
  const [draft, setDraft] = useState<ProjectDraft>(emptyDraft)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteDialog, setDeleteDialog] = useState<ProjectSummary | null>(null)

  const tags = useMemo(
    () => Array.from(new Set(projects.map((project) => project.tag).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [projects],
  )

  const filteredProjects = useMemo(() => {
    const term = search.trim().toLowerCase()

    return projects.filter((project) => {
      const matchesSearch = !term || [project.name, project.description, project.tag].join(' ').toLowerCase().includes(term)
      const matchesTag = tagFilter === 'all' || project.tag === tagFilter
      return matchesSearch && matchesTag
    })
  }, [projects, search, tagFilter])

  const projectStats = useMemo(() => {
    const totalTasks = projects.reduce((sum, project) => sum + project.tasksTotal, 0)
    const completeTasks = projects.reduce((sum, project) => sum + project.tasksDone, 0)
    const progress = totalTasks > 0 ? Math.round((completeTasks / totalTasks) * 100) : 0

    return {
      totalProjects: projects.length,
      totalTasks,
      completeTasks,
      progress,
    }
  }, [projects])

  const loadProjects = async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await projectsService.list()
      setProjects(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load projects.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadProjects()
  }, [])

  const resetDialog = () => {
    setIsDialogOpen(false)
    setEditingProject(null)
    setDraft(emptyDraft)
    setError(null)
  }

  const openCreateDialog = () => {
    setEditingProject(null)
    setDraft(emptyDraft)
    setIsDialogOpen(true)
  }

  const openEditDialog = (project: ProjectSummary) => {
    setEditingProject(project)
    setDraft({
      name: project.name,
      description: project.description,
      tag: project.tag || 'General',
    })
    setIsDialogOpen(true)
  }

  const handleSaveProject = async () => {
    const name = draft.name.trim()
    if (!name) {
      setError('Project name is required.')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const payload = {
        name,
        description: draft.description.trim(),
        tag: draft.tag.trim() || 'General',
        tasksDone: editingProject?.tasksDone ?? 0,
        tasksTotal: editingProject?.tasksTotal ?? 0,
      }

      if (editingProject) {
        const updated = await projectsService.update(editingProject.id, payload)
        setProjects((prev) => prev.map((project) => (project.id === updated.id ? updated : project)))
      } else {
        const created = await projectsService.create(payload)
        setProjects((prev) => [created, ...prev])
      }

      resetDialog()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save project.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteProject = async (project: ProjectSummary) => {
    setDeletingId(project.id)
    setDeleteDialog(null)
    setError(null)

    try {
      await projectsService.remove(project.id)
      setProjects((prev) => prev.filter((item) => item.id !== project.id))
      if (editingProject?.id === project.id) {
        resetDialog()
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete project.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        description="Organize tasks, discussions, and deliverables across your team."
        action={<Button icon={<Plus size={16} />} onClick={openCreateDialog}>New project</Button>}
      />

      {error && <div className="mb-5 rounded-xl border border-ember/40 bg-ember/10 px-3 py-2 text-sm text-ember">{error}</div>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-text-faint">Projects</p>
          <p className="mt-3 text-2xl font-display text-text">{projectStats.totalProjects}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-text-faint">Tasks</p>
          <p className="mt-3 text-2xl font-display text-text">{projectStats.totalTasks}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-text-faint">Completed</p>
          <p className="mt-3 text-2xl font-display text-text">{projectStats.completeTasks}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-text-faint">Progress</p>
          <p className="mt-3 text-2xl font-display text-text">{projectStats.progress}%</p>
        </Card>
      </div>

      <Card className="mb-6 p-3 sm:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-md">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-faint" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-xl border border-border bg-surface-2 py-2.5 pl-10 pr-3 text-sm text-text placeholder:text-text-faint focus:border-nova/60 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <label className="text-sm text-text-faint">Tag</label>
            <select
              value={tagFilter}
              onChange={(event) => setTagFilter(event.target.value)}
              className="rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm text-text focus:border-nova/60 focus:outline-none"
            >
              <option value="all">All</option>
              {tags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {loading && <p className="text-sm text-text-faint col-span-full">Loading projects…</p>}

        {!loading && filteredProjects.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-border bg-surface/50 p-8 text-center text-sm text-text-faint">
            No projects match your current filters.
          </div>
        )}

        {!loading &&
          filteredProjects.map((project) => {
            const progress = project.tasksTotal > 0 ? Math.round((project.tasksDone / project.tasksTotal) * 100) : 0

            return (
              <Card key={project.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <Badge className="max-w-[10rem] truncate">{project.tag || 'General'}</Badge>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditDialog(project)}
                      className="rounded-lg p-2 text-text-faint transition-colors hover:bg-white/5 hover:text-text"
                      aria-label={`Edit ${project.name}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteDialog(project)}
                      className="rounded-lg p-2 text-text-faint transition-colors hover:bg-white/5 hover:text-ember disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label={`Delete ${project.name}`}
                      disabled={deletingId === project.id}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <h3 className="mt-4 font-display text-lg font-semibold text-text">{project.name}</h3>
                <p className="mt-2 min-h-[3rem] text-sm leading-relaxed text-text-faint">
                  {project.description || 'No project description yet.'}
                </p>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span>
                      {project.tasksDone} of {project.tasksTotal} tasks done
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-gradient-to-r from-nova to-signal" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-4 text-xs text-text-faint">
                  <span>Updated {new Date(project.updatedAt).toLocaleDateString('en-IN')}</span>
                  <Button variant="secondary" size="sm" onClick={() => navigate(`/app/projects/${project.id}`)}>
                    Open
                  </Button>
                </div>
              </Card>
            )
          })}
      </div>

      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b16]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-5 shadow-2xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-signal">{editingProject ? 'Edit project' : 'New project'}</p>
                <h3 className="mt-1 font-display text-xl font-semibold text-text">
                  {editingProject ? editingProject.name : 'Create a new project'}
                </h3>
              </div>
              <button type="button" onClick={resetDialog} className="rounded-lg p-2 text-text-faint hover:bg-white/5 hover:text-text">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm text-text-muted">Project name</label>
                <input
                  value={draft.name}
                  onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                  className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text placeholder:text-text-faint focus:border-nova/60 focus:outline-none"
                  placeholder="Launch plan, Research sprint..."
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-text-muted">Description</label>
                <textarea
                  value={draft.description}
                  onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                  rows={4}
                  className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text placeholder:text-text-faint focus:border-nova/60 focus:outline-none"
                  placeholder="Add details about this project..."
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-text-muted">Tag</label>
                <input
                  value={draft.tag}
                  onChange={(event) => setDraft((current) => ({ ...current, tag: event.target.value }))}
                  className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text placeholder:text-text-faint focus:border-nova/60 focus:outline-none"
                  placeholder="General"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button variant="secondary" onClick={resetDialog} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSaveProject} disabled={saving}>
                {saving ? 'Saving...' : editingProject ? 'Save changes' : 'Create project'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b16]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-ember">Delete project</p>
                <h3 className="mt-1 font-display text-xl font-semibold text-text">{deleteDialog.name}</h3>
              </div>
              <button type="button" onClick={() => setDeleteDialog(null)} className="rounded-lg p-2 text-text-faint hover:bg-white/5 hover:text-text">
                <X size={18} />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-text-faint">
              This project will be permanently removed from your workspace. This action cannot be undone.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button variant="secondary" onClick={() => setDeleteDialog(null)} disabled={deletingId === deleteDialog.id}>
                Cancel
              </Button>
              <Button variant="secondary" onClick={() => handleDeleteProject(deleteDialog)} disabled={deletingId === deleteDialog.id} className="border border-ember/40 text-ember hover:bg-ember/10 hover:text-ember">
                {deletingId === deleteDialog.id ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
