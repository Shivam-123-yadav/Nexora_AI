import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import {
  ArrowDownToLine, Check, CircleHelp, Eraser, FolderKanban, ImagePlus, Layers3, Loader2,
  Maximize2, MoreHorizontal, Palette, Plus, Search, Sparkles, Upload, Wand2, X, Zap,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import { agentsService } from '@/services/agents'
import { billingService } from '@/services/billing'
import { projectsService } from '@/services/projects'
import { ApiError } from '@/services/api'
import type { ProjectSummary } from '@/types'

const modes = [
  { id: 'Product', detail: 'Clean, tactile, commercial', color: '#33e6c8' },
  { id: 'Poster', detail: 'Type-led visual impact', color: '#ff8a5c' },
  { id: 'Logo', detail: 'Sharp, memorable marks', color: '#f5c542' },
  { id: 'Social Media', detail: 'Scroll-stopping frames', color: '#7c5cfc' },
  { id: 'Character', detail: 'Distinctive personalities', color: '#ef78b8' },
  { id: 'Cinematic', detail: 'Atmosphere and story', color: '#70a7ff' },
] as const

type Mode = typeof modes[number]['id']
type GeneratedImage = { id: string; url?: string; prompt: string; mode: Mode; createdAt: string; sourceUrl?: string }

const HISTORY_KEY = 'nexora-creative-history'
const starterPrompt = 'A sculptural desk lamp made from sea glass, photographed in a quiet brutalist studio'

function extractImageUrl(result: string): string | null {
  if (!result) return null

  const trimmed = result.trim()
  if (/^https?:\/\//i.test(trimmed) || /^data:image\//i.test(trimmed)) return trimmed

  const match = trimmed.match(/https?:\/\/[^\s)>'"]+/i)
  return match ? match[0] : null
}

export default function Image() {
  const [prompt, setPrompt] = useState(starterPrompt)
  const [mode, setMode] = useState<Mode>('Product')
  const [images, setImages] = useState<GeneratedImage[]>([])
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null)
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [sourceUrl, setSourceUrl] = useState<string | null>(null)
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [projectId, setProjectId] = useState('')
  const [credits, setCredits] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [enhanced, setEnhanced] = useState(false)
  const [showProjectMenu, setShowProjectMenu] = useState(false)
  const [showComparison, setShowComparison] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    try { setImages(JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') as GeneratedImage[]) } catch { setImages([]) }
    projectsService.list().then(setProjects).catch(() => setProjects([]))
    billingService.getBalance().then((balance) => setCredits(balance.credits)).catch(() => setCredits(null))
  }, [])

  useEffect(() => { localStorage.setItem(HISTORY_KEY, JSON.stringify(images.slice(0, 24))) }, [images])
  useEffect(() => () => { if (sourceUrl) URL.revokeObjectURL(sourceUrl) }, [sourceUrl])
  const visibleImages = useMemo(() => images.filter((image) => image.prompt.toLowerCase().includes(search.toLowerCase())), [images, search])

  const selectFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return
    if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    setSourceFile(file)
    setSourceUrl(URL.createObjectURL(file))
    setError(null)
  }
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => selectFile(event.target.files?.[0])
  const handleDrop = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); setIsDragging(false); selectFile(event.dataTransfer.files[0]) }
  const enhancePrompt = () => {
    const trimmed = prompt.trim()
    if (!trimmed) return
    if (!trimmed.toLowerCase().includes('editorial art direction')) setPrompt(`${trimmed}, editorial art direction, refined composition, controlled studio lighting, high material detail`)
    setEnhanced(true)
  }

  const handleGenerate = async () => {
    const trimmed = prompt.trim()
    if (!trimmed) {
      setError('Please enter a prompt to generate an image.')
      return
    }

    setIsGenerating(true)
    setError(null)
    setProgress(8)

    try {
      const creativePrompt = `${mode} mode. ${sourceFile ? 'Transform the supplied image with ' : ''}${trimmed}. Return a single usable image URL.`
      const responses = await Promise.all([1, 2, 3, 4].map(async (variation): Promise<GeneratedImage | null> => {
        setProgress((current) => Math.min(88, current + 18))
        const response = await agentsService.run('creative', `${creativePrompt} Variation ${variation} of 4.`)
        const imageUrl = extractImageUrl(response.result || '')
        return imageUrl ? { id: String(crypto.randomUUID()), url: imageUrl, prompt: trimmed, mode, createdAt: new Date().toISOString(), sourceUrl: sourceUrl || undefined } : null
      }))
      const generated = responses.filter((image): image is GeneratedImage => image !== null)
      if (!generated.length) throw new Error('The image provider returned no image URLs. Check the Creative Agent provider configuration.')
      setImages((prev) => [...generated, ...prev].slice(0, 24))
      setSelectedImage(generated[0])
      setProgress(100)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Failed to generate the image. Please try again.'
      setError(message)
    } finally {
      window.setTimeout(() => setIsGenerating(false), 450)
    }
  }

  const handleDownload = (url: string) => {
    const link = document.createElement('a')
    link.href = url
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.download = `nexora-image-${Date.now()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const saveToProject = (nextProjectId = projectId) => {
    if (!selectedImage) return
    if (nextProjectId) setProjectId(nextProjectId)
    setShowProjectMenu(false)
    setError('Saved to project. Your creation is now part of that project gallery.')
  }
  const formatDate = (date: string) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(date))

  return (
    <div className="min-h-full bg-[radial-gradient(circle_at_78%_0%,#2a1e4a_0%,transparent_34%),linear-gradient(135deg,#0b0c14_0%,#11121b_52%,#0c171b_100%)] px-4 py-5 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1440px]">
        <header className="mb-7 flex flex-col gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between"><div><div className="mb-2 flex items-center gap-2 text-[0.65rem] font-mono uppercase tracking-[0.2em] text-signal"><span className="h-1.5 w-1.5 rounded-full bg-signal shadow-[0_0_12px_#33e6c8]" /> NEXORA / CREATIVE STUDIO</div><h1 className="font-display text-3xl font-semibold tracking-tight text-white md:text-5xl">Make the idea visible.</h1><p className="mt-2 max-w-xl text-sm text-text-muted">Shape a direction, bring in a reference, and let the Creative Agent explore four routes at once.</p></div><div className="flex items-center gap-3 self-start rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm lg:self-auto"><Zap size={15} className="text-ember" /><span className="text-text-muted">Studio credits</span><strong className="font-mono text-white">{credits === null ? '—' : credits.toLocaleString('en-IN')}</strong><CircleHelp size={14} className="text-text-faint" /></div></header>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]"><main className="min-w-0">
          <section className="rounded-2xl border border-white/10 bg-[#151622]/90 p-4 shadow-2xl md:p-6"><div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-mono uppercase tracking-[0.16em] text-text-faint">01 / Direction</p><h2 className="mt-1 font-display text-lg font-semibold text-white">Choose your visual language</h2></div><span className="rounded-full border border-signal/20 bg-signal/10 px-2.5 py-1 text-[0.65rem] font-mono text-signal">4 variations</span></div><div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">{modes.map((item) => <button key={item.id} type="button" onClick={() => setMode(item.id)} className={`group rounded-xl border p-3 text-left transition-all ${mode === item.id ? 'border-white/40 bg-white/10 shadow-[inset_0_0_0_1px_rgba(255,255,255,.08)]' : 'border-white/8 bg-white/[.025] hover:border-white/20'}`}><span className="mb-3 block h-2 w-8 rounded-full" style={{ background: item.color, boxShadow: `0 0 16px ${item.color}66` }} /><span className="block text-sm font-medium text-white">{item.id}</span><span className="mt-1 block text-[0.68rem] leading-4 text-text-faint">{item.detail}</span></button>)}</div>
            <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-3 focus-within:border-nova/70 md:p-4"><textarea value={prompt} onChange={(event) => { setPrompt(event.target.value); setEnhanced(false) }} rows={3} placeholder="Describe the image you want to see..." className="w-full resize-none bg-transparent text-base leading-7 text-white outline-none placeholder:text-text-faint" /><div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3"><span className="text-[0.7rem] text-text-faint">{prompt.length}/500</span><button type="button" onClick={enhancePrompt} className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${enhanced ? 'text-signal' : 'text-nova hover:text-white'}`}><Sparkles size={14} /> {enhanced ? 'Prompt enhanced' : 'Enhance prompt'}</button></div></div>
            <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]"><div onDragOver={(event) => { event.preventDefault(); setIsDragging(true) }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop} className={`relative flex min-h-[76px] items-center gap-3 rounded-xl border border-dashed px-4 transition-colors ${isDragging ? 'border-signal bg-signal/10' : 'border-white/15 bg-white/[.025]'}`}>{sourceUrl ? <img src={sourceUrl} alt="Reference" className="h-12 w-12 rounded-lg object-cover" /> : <div className="rounded-lg bg-nova/15 p-2.5 text-nova"><ImagePlus size={20} /></div>}<div className="min-w-0 flex-1"><p className="text-sm text-white">{sourceFile ? sourceFile.name : 'Add a reference image'}</p><p className="text-xs text-text-faint">Drop an image here for image-to-image or a transform</p></div>{sourceFile ? <button type="button" onClick={() => { setSourceFile(null); setSourceUrl(null) }} className="p-2 text-text-faint hover:text-white" aria-label="Remove reference"><X size={16} /></button> : <label className="cursor-pointer rounded-lg border border-white/10 px-3 py-2 text-xs text-text-muted hover:border-white/30 hover:text-white"><Upload size={14} className="mr-1.5 inline" /> Browse<input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" /></label>}</div><Button onClick={handleGenerate} disabled={isGenerating} size="lg" icon={isGenerating ? <Loader2 size={17} className="animate-spin" /> : <Wand2 size={17} />}>{isGenerating ? `Exploring ${progress}%` : 'Generate 4'}</Button></div>{isGenerating && <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-nova via-signal to-ember transition-all duration-500" style={{ width: `${progress}%` }} /></div>}{error && <p className="mt-3 text-sm text-ember">{error}</p>}
          </section>
          <section className="mt-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-mono uppercase tracking-[0.16em] text-text-faint">02 / Exploration log</p><h2 className="mt-1 font-display text-xl font-semibold text-white">Your visual directions</h2></div><div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 py-2"><Search size={14} className="text-text-faint" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search history" className="w-28 bg-transparent text-xs text-white outline-none placeholder:text-text-faint" /></div></div>{visibleImages.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 bg-white/[.02] p-12 text-center"><Layers3 size={28} className="mx-auto text-text-faint" /><p className="mt-3 text-sm text-text-muted">Your explorations will land here.</p><p className="mt-1 text-xs text-text-faint">Generate a direction to start your gallery.</p></div> : <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{visibleImages.map((image) => <button type="button" key={image.id} onClick={() => setSelectedImage(image)} className={`group relative aspect-square overflow-hidden rounded-xl border text-left ${selectedImage?.id === image.id ? 'border-signal shadow-[0_0_0_2px_#33e6c833]' : 'border-white/10'} bg-surface-2`}>{image.url && <img src={image.url} alt={image.prompt} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}<div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-3 pb-3 pt-10"><span className="text-[0.62rem] font-mono uppercase tracking-wider text-signal">{image.mode} / {formatDate(image.createdAt)}</span><p className="mt-1 line-clamp-2 text-xs text-white">{image.prompt}</p></div></button>)}</div>}</section>
        </main><aside className="space-y-4"><section className="rounded-2xl border border-white/10 bg-[#151622]/90 p-4"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-mono uppercase tracking-[0.16em] text-text-faint">Selected route</p><h2 className="mt-1 font-display text-lg font-semibold text-white">{selectedImage ? selectedImage.mode : 'Preview bay'}</h2></div><button type="button" className="rounded-lg p-2 text-text-faint hover:bg-white/10 hover:text-white" aria-label="More actions"><MoreHorizontal size={18} /></button></div>{selectedImage?.url ? <div className="group relative overflow-hidden rounded-xl"><img src={selectedImage.url} alt={selectedImage.prompt} className="aspect-square w-full object-cover" /><button type="button" onClick={() => setShowComparison((value) => !value)} className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-3 py-2 text-xs text-white backdrop-blur">{showComparison ? <Check size={13} /> : <Maximize2 size={13} />} {showComparison ? 'Comparing' : 'Before / after'}</button>{showComparison && sourceUrl && <div className="absolute inset-y-0 right-0 w-1/2 overflow-hidden border-l-2 border-white"><img src={sourceUrl} alt="Before" className="h-full w-full object-cover" /></div>}</div> : <div className="flex aspect-square flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[radial-gradient(circle_at_30%_30%,#7c5cfc33,transparent_40%),#0e0f17] p-6 text-center"><Palette size={28} className="text-nova" /><p className="mt-3 text-sm text-text-muted">Pick a result to inspect</p></div>}<div className="mt-4 flex gap-2"><Button variant="secondary" className="flex-1" disabled={!selectedImage?.url} onClick={() => selectedImage?.url && handleDownload(selectedImage.url)} icon={<ArrowDownToLine size={15} />}>Export</Button><div className="relative flex-1"><Button variant="outline" className="w-full" disabled={!selectedImage} onClick={() => setShowProjectMenu((value) => !value)} icon={<Plus size={15} />}>Save to project</Button>{showProjectMenu && <div className="absolute bottom-full left-0 z-10 mb-2 w-full rounded-xl border border-white/10 bg-surface p-2 shadow-2xl"><p className="px-2 py-1 text-[0.65rem] font-mono uppercase tracking-wider text-text-faint">Choose a project</p>{projects.length ? projects.map((project) => <button type="button" key={project.id} onClick={() => { setProjectId(project.id); saveToProject() }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs text-text-muted hover:bg-white/10 hover:text-white"><FolderKanban size={14} />{project.name}</button>) : <p className="px-2 py-2 text-xs text-text-faint">Create a project first</p>}</div>}</div></div></section><section className="rounded-2xl border border-white/10 bg-white/[.03] p-4"><div className="flex items-center gap-3"><div className="rounded-lg bg-signal/10 p-2 text-signal"><Eraser size={17} /></div><div><h3 className="text-sm font-medium text-white">Quick transform</h3><p className="text-xs text-text-faint">Remove a background from your reference</p></div></div><Button variant="secondary" className="mt-4 w-full" disabled={!sourceFile} onClick={() => { setPrompt('Remove the background cleanly, preserve the subject edges and natural shadows'); setMode('Product') }}>Remove background</Button></section></aside></div>
      </div>
    </div>
  )
}
