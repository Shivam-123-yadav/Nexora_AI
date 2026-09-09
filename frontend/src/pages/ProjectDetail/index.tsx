import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, FileText, Save, Trash2, Upload } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Workspace from '@/pages/Workspace'
import Button from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ApiError } from '@/services/api'
import { documentsService } from '@/services/documents'
import { projectsService } from '@/services/projects'
import type { DocumentItem, ProjectSummary } from '@/types'

export default function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [project, setProject] = useState<ProjectSummary | null>(null)
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [instructions, setInstructions] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!projectId) return
    Promise.all([projectsService.get(projectId), documentsService.list(projectId)])
      .then(([loadedProject, loadedDocuments]) => {
        setProject(loadedProject)
        setInstructions(loadedProject.instructions ?? '')
        setDocuments(loadedDocuments)
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load this project.'))
      .finally(() => setLoading(false))
  }, [projectId])

  const saveInstructions = async () => {
    if (!projectId) return
    setSaving(true)
    setError(null)
    try {
      const updated = await projectsService.update(projectId, { instructions })
      setProject(updated)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save project instructions.')
    } finally {
      setSaving(false)
    }
  }

  const uploadFiles = async (files: FileList | null) => {
    if (!projectId || !files?.length) return
    setUploading(true)
    setError(null)
    try {
      const uploaded: DocumentItem[] = []
      for (const file of Array.from(files)) uploaded.push(await documentsService.upload(file, projectId))
      setDocuments((current) => [...uploaded, ...current])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not upload project files.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const removeFile = async (documentId: string) => {
    try {
      await documentsService.remove(documentId)
      setDocuments((current) => current.filter((document) => document.id !== documentId))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove that file.')
    }
  }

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

      <div className="mx-auto grid max-w-[1600px] gap-5 px-5 py-6 md:px-8 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-h-[calc(100vh-12rem)] min-w-0 overflow-hidden rounded-2xl border border-border bg-void">
          <Workspace projectId={projectId} />
        </div>

        <aside className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-text">Project context</h2>
                <p className="mt-1 text-xs text-text-faint">Nexora uses this on every project chat.</p>
              </div>
              <Button size="sm" icon={<Save size={14} />} onClick={saveInstructions} disabled={saving} aria-label="Save project context">
                {saving ? 'Saving' : 'Save'}
              </Button>
            </div>
            <textarea
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              rows={7}
              placeholder="Describe the project, preferred tone, constraints, or useful background..."
              className="mt-4 w-full resize-y rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm leading-relaxed text-text placeholder:text-text-faint focus:border-nova/60 focus:outline-none"
            />
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-text">Project files</h2>
                <p className="mt-1 text-xs text-text-faint">Only this project can access these files.</p>
              </div>
              <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className="rounded-lg p-2 text-nova hover:bg-nova-soft disabled:opacity-50" aria-label="Upload project file">
                <Upload size={16} />
              </button>
              <input ref={inputRef} type="file" multiple className="hidden" accept=".pdf,.docx,.txt,.csv,.xlsx" onChange={(event) => uploadFiles(event.target.files)} />
            </div>
            <div className="mt-4 space-y-2">
              {documents.length === 0 && <p className="text-sm text-text-faint">No files added yet.</p>}
              {documents.map((document) => (
                <div key={document.id} className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3 py-2">
                  <FileText size={15} className="shrink-0 text-nova" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-text">{document.name}</p>
                    <p className="text-[0.68rem] text-text-faint">{document.status} · {document.size}</p>
                  </div>
                  <button type="button" onClick={() => removeFile(document.id)} className="rounded p-1 text-text-faint hover:text-ember" aria-label={`Remove ${document.name}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}
