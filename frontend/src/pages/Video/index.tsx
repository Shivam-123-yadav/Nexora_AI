import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import {
  Aperture, Clapperboard, Clock3, Film, FolderKanban, ImagePlus, Layers3, Loader2, MonitorPlay, Play, Plus,
  Search, Sparkles, Subtitles, Upload, Wand2, X, Zap,
} from 'lucide-react'
import { Badge, Eyebrow } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { ApiError, apiRequest } from '@/services/api'
import { billingService } from '@/services/billing'
import { projectsService } from '@/services/projects'
import type { ProjectSummary } from '@/types'

type Mode = 'Text → Video' | 'Image → Video' | 'Script → Video' | 'Social Short'
type Ratio = '16:9' | '9:16' | '1:1'
const modes: { id: Mode; icon: typeof Wand2; detail: string }[] = [
  { id: 'Text → Video', icon: Wand2, detail: 'Start from an idea' },
  { id: 'Image → Video', icon: ImagePlus, detail: 'Give a frame motion' },
  { id: 'Script → Video', icon: Clapperboard, detail: 'Shape every beat' },
  { id: 'Social Short', icon: MonitorPlay, detail: 'Make it scroll-stopping' },
]
const pipeline = ['Concept', 'Storyboard', 'Scenes', 'Rendering', 'Final Video']

export default function Video() {
  const [mode, setMode] = useState<Mode>('Text → Video')
  const [ratio, setRatio] = useState<Ratio>('16:9')
  const [prompt, setPrompt] = useState('')
  const [reference, setReference] = useState<File | null>(null)
  const [referenceUrl, setReferenceUrl] = useState<string | null>(null)
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [projectId, setProjectId] = useState('')
  const [credits, setCredits] = useState<number | null>(null)
  const [historySearch, setHistorySearch] = useState('')
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [videoResult, setVideoResult] = useState<{ job_id: string; status: string; provider: string; video_url?: string | null } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    projectsService.list().then(setProjects).catch(() => setProjects([]))
    billingService.getBalance().then((balance) => setCredits(balance.credits)).catch(() => setCredits(null))
  }, [])
  useEffect(() => () => { if (referenceUrl) URL.revokeObjectURL(referenceUrl) }, [referenceUrl])

  const selectReference = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Choose an image reference for Image → Video mode.'); return }
    if (referenceUrl) URL.revokeObjectURL(referenceUrl)
    setReference(file); setReferenceUrl(URL.createObjectURL(file)); setError(null)
  }
  const handleFile = (event: ChangeEvent<HTMLInputElement>) => selectReference(event.target.files?.[0])
  const handleDrop = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); setDragging(false); selectReference(event.dataTransfer.files[0]) }
  const estimatedCredits = mode === 'Social Short' ? 80 : mode === 'Script → Video' ? 120 : 100
  const canGenerate = Boolean(prompt.trim()) && (mode !== 'Image → Video' || reference)
  const history = useMemo(() => [], [])

  const handleGenerate = async () => {
    const trimmed = prompt.trim()
    if (!trimmed) {
      setError('Add a concept prompt to start the video generation.')
      return
    }

    setIsGenerating(true)
    setError(null)
    setProgress(18)
    setVideoResult(null)

    try {
      setProgress(45)
      const response = await apiRequest<{ job_id: string; status: string; provider: string; video_url?: string | null }>(
        '/video/generate',
        {
          method: 'POST',
          body: JSON.stringify({
            prompt: trimmed,
            duration_seconds: 5,
            ratio,
          }),
        },
      )

      setVideoResult(response)
      setProgress(100)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Failed to generate the film. Please try again.'
      setError(message)
    } finally {
      window.setTimeout(() => setIsGenerating(false), 450)
    }
  }

  return (
    <div className="min-h-full bg-[radial-gradient(circle_at_15%_0%,#263d55_0%,transparent_30%),radial-gradient(circle_at_90%_18%,#32204d_0%,transparent_28%),linear-gradient(135deg,#090d15_0%,#111722_55%,#0b1719_100%)] px-4 py-5 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1500px]">
        <header className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between"><div><Eyebrow>Video creation</Eyebrow><h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white md:text-5xl">Video Studio</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">Turn an idea into a storyboard and a visual concept. Keep the creative direction simple and easy to iterate.</p></div><div className="flex items-center gap-3 self-start rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-text-muted lg:self-auto"><Zap size={14} className="text-ember" /> Credits <strong className="font-mono text-white">{credits === null ? '—' : credits.toLocaleString('en-IN')}</strong></div></header>

        {error && <div className="mb-5 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember">{error}<button type="button" onClick={() => setError(null)} className="float-right"><X size={15} /></button></div>}
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <main className="min-w-0 space-y-6">
            <section className="relative min-h-[440px] overflow-hidden rounded-2xl border border-white/10 bg-[#121722] shadow-2xl"><div className="absolute inset-0 bg-[radial-gradient(circle_at_52%_38%,#7c5cfc1c,transparent_25%),linear-gradient(135deg,#141a2a,#0b111b)]" /><div className="relative flex min-h-[440px] flex-col items-center justify-center p-6 text-center">{videoResult ? <><div className="mb-5 rounded-2xl border border-white/10 bg-white/[.04] p-4 text-nova shadow-[0_0_60px_-20px_#7c5cfc]"><Film size={34} /></div><p className="text-xs font-mono uppercase tracking-[0.2em] text-signal">Preview monitor</p><h2 className="mt-3 font-display text-2xl font-semibold text-white">{videoResult.status === 'processing' ? 'Video render started' : 'Video render complete'}</h2><p className="mt-2 max-w-md text-sm leading-6 text-text-faint">Provider: {videoResult.provider} · Job ID: {videoResult.job_id}</p>{videoResult.video_url ? <a href={videoResult.video_url} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1.5 text-xs text-signal">Open generated video</a> : <div className="mt-6 flex items-center gap-2 rounded-full border border-ember/20 bg-ember/10 px-3 py-1.5 text-xs text-ember"><Clock3 size={13} /> Waiting for Runway to finish rendering</div>}</> : <><div className="mb-5 rounded-2xl border border-white/10 bg-white/[.04] p-4 text-nova shadow-[0_0_60px_-20px_#7c5cfc]"><Film size={34} /></div><p className="text-xs font-mono uppercase tracking-[0.2em] text-signal">Preview monitor</p><h2 className="mt-3 font-display text-2xl font-semibold text-white">Your film has not started rolling</h2><p className="mt-2 max-w-md text-sm leading-6 text-text-faint">Generated video, scene previews, and highlights will appear here when a video provider is connected.</p><div className="mt-6 flex items-center gap-2 rounded-full border border-ember/20 bg-ember/10 px-3 py-1.5 text-xs text-ember"><Clock3 size={13} /> Provider integration pending</div></>}</div><div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-xl border border-white/10 bg-black/35 px-3 py-2 backdrop-blur-md"><div className="flex items-center gap-2 text-xs text-text-faint"><button type="button" disabled className="rounded-lg p-2 text-text-faint"><Play size={15} /></button><span>00:00</span><span>/</span><span>--:--</span></div><div className="flex items-center gap-2 text-xs text-text-faint"><Subtitles size={14} /> {videoResult ? videoResult.status : 'Captions unavailable'}</div></div></section>

            <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-6"><div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-mono uppercase tracking-[0.18em] text-text-faint">Sequence / 01</p><h2 className="mt-1 font-display text-xl font-semibold text-white">Storyboard rail</h2></div><Badge tone="default"><Layers3 size={12} /> No scenes yet</Badge></div><div className="grid gap-3 sm:grid-cols-3"><div className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[.02] text-center"><div><Plus size={20} className="mx-auto text-text-faint" /><p className="mt-2 text-xs text-text-faint">Scene 01</p></div></div><div className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[.02] text-center"><div><Aperture size={20} className="mx-auto text-text-faint" /><p className="mt-2 text-xs text-text-faint">Scene 02</p></div></div><div className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[.02] text-center"><div><Sparkles size={20} className="mx-auto text-text-faint" /><p className="mt-2 text-xs text-text-faint">Scene 03</p></div></div></div><p className="mt-4 text-xs text-text-faint">Storyboard generation is unavailable until a video provider is configured. Each scene will support its own prompt and regeneration control.</p></section>

            <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-6"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-mono uppercase tracking-[0.18em] text-text-faint">Edit surface / 02</p><h2 className="mt-1 font-display text-xl font-semibold text-white">Timeline</h2></div><Badge tone="default">Waiting for scenes</Badge></div><div className="relative h-20 overflow-hidden rounded-xl border border-white/10 bg-black/20"><div className="absolute inset-x-0 top-1/2 h-px bg-white/10" /><div className="absolute inset-x-4 top-3 flex justify-between text-[0.6rem] font-mono text-text-faint"><span>00:00</span><span>00:10</span><span>00:20</span><span>00:30</span></div><div className="absolute inset-x-4 bottom-3 h-6 rounded border border-dashed border-white/10" /></div><p className="mt-3 text-xs text-text-faint">Scene clips, voiceover, subtitle tracks, and transitions will be editable here.</p></section>
          </main>

          <aside className="space-y-6"><section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-5"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-mono uppercase tracking-[0.18em] text-text-faint">Director's desk</p><h2 className="mt-1 font-display text-lg font-semibold text-white">Set the direction</h2></div><Badge tone="nova">Draft</Badge></div><div className="grid grid-cols-2 gap-2">{modes.map(({ id, icon: Icon, detail }) => <button key={id} type="button" onClick={() => setMode(id)} className={`rounded-xl border p-3 text-left transition-all ${mode === id ? 'border-nova/60 bg-nova/15' : 'border-white/8 bg-white/[.025] hover:border-white/20'}`}><Icon size={16} className={mode === id ? 'text-nova' : 'text-text-faint'} /><span className="mt-2 block text-xs font-medium text-white">{id}</span><span className="mt-1 block text-[0.63rem] text-text-faint">{detail}</span></button>)}</div><label className="mt-5 block text-xs text-text-faint">Concept prompt</label><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} placeholder="Describe the film, feeling, camera language, and subject..." className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-black/20 p-3 text-sm leading-6 text-white outline-none placeholder:text-text-faint focus:border-nova/60" /><label className="mt-4 block text-xs text-text-faint">Frame</label><div className="mt-2 grid grid-cols-3 gap-2">{(['16:9', '9:16', '1:1'] as Ratio[]).map((item) => <button key={item} type="button" onClick={() => setRatio(item)} className={`rounded-lg border py-2 text-xs ${ratio === item ? 'border-signal bg-signal/10 text-signal' : 'border-white/10 text-text-muted hover:border-white/25'}`}>{item}</button>)}</div><div onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={handleDrop} className={`mt-4 rounded-xl border border-dashed p-3 ${dragging ? 'border-signal bg-signal/10' : 'border-white/10 bg-white/[.025]'}`}>{referenceUrl ? <div className="flex items-center gap-3"><img src={referenceUrl} alt="Reference" className="h-12 w-16 rounded-lg object-cover" /><span className="min-w-0 flex-1 truncate text-xs text-text-muted">{reference?.name}</span><button type="button" onClick={() => { setReference(null); setReferenceUrl(null) }} className="text-text-faint hover:text-white"><X size={15} /></button></div> : <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full py-2 text-xs text-text-faint hover:text-white"><Upload size={14} className="mr-2 inline" /> Add image reference</button>}</div><div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[.03] px-3 py-3"><div><p className="text-xs text-text-faint">Estimated generation</p><p className="mt-1 text-sm font-medium text-white">{estimatedCredits} credits</p></div><Badge tone="default">{ratio}</Badge></div><Button className="mt-4 w-full" disabled={!canGenerate || isGenerating} onClick={handleGenerate} icon={isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}>{isGenerating ? `Generating ${progress}%` : 'Generate film'}</Button>{!canGenerate && <p className="mt-2 text-center text-[0.65rem] text-text-faint">Add a concept prompt to prepare generation.</p>}{isGenerating && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-nova via-signal to-ember transition-all duration-500" style={{ width: `${progress}%` }} /></div>}{videoResult && <p className="mt-3 text-center text-[0.65rem] leading-4 text-text-faint">{videoResult.video_url ? 'Your film is ready to watch.' : 'The render has been queued and is processing in the background.'}</p>}</section>

            <section className="rounded-2xl border border-white/10 bg-white/[.03] p-4"><div className="mb-4 flex items-center gap-2"><Zap size={15} className="text-signal" /><h2 className="text-sm font-medium text-white">Render pipeline</h2></div><div className="space-y-2">{pipeline.map((stage, index) => <div key={stage} className="flex items-center gap-3 rounded-lg border border-white/8 px-3 py-2"><span className="font-mono text-[0.62rem] text-text-faint">0{index + 1}</span><span className="text-xs text-text-muted">{stage}</span><span className="ml-auto text-[0.6rem] uppercase tracking-wider text-text-faint">Not started</span></div>)}</div></section>
          </aside>
        </div>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]"><div className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-5"><div className="mb-4 flex items-center gap-2"><FolderKanban size={16} className="text-signal" /><h2 className="text-sm font-medium text-white">Project shelf</h2></div><div className="flex flex-col gap-3 sm:flex-row sm:items-center"><select value={projectId} onChange={(event) => setProjectId(event.target.value)} className="flex-1 rounded-lg border border-white/10 bg-surface-2 px-3 py-2.5 text-xs text-text-muted outline-none"><option value="">{projects.length ? 'Choose a project for the final video' : 'No projects available'}</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select><span className="text-xs text-text-faint">Saving activates with video persistence.</span></div></div><div className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-5"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><Search size={15} className="text-text-faint" /><h2 className="text-sm font-medium text-white">Generation history</h2></div><span className="text-[0.65rem] text-text-faint">{history.length} films</span></div><input value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} placeholder="Search saved films" className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none placeholder:text-text-faint" /><p className="mt-3 text-xs text-text-faint">No generated videos yet. Completed generations will appear here.</p></div></section>
      </div>
    </div>
  )
}
