import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import {
  Activity, AudioLines, Check, CircleAlert, Download, FileAudio, FileText,
  FolderKanban, Gauge, Headphones, Loader2, MessageSquare, Pause, Play, Search, Send,
  Sparkles, Upload, Users, X, Zap,
} from 'lucide-react'
import { Badge, Eyebrow } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { projectsService } from '@/services/projects'
import { audioService, type AudioRecord } from '@/services/audio'
import { ApiError } from '@/services/api'
import type { ProjectSummary } from '@/types'

type PipelineStage = 'Uploading' | 'Transcribing' | 'Identifying Speakers' | 'Analyzing' | 'Ready'
const pipeline: PipelineStage[] = ['Uploading', 'Transcribing', 'Identifying Speakers', 'Analyzing', 'Ready']

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return '00:00'
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`
}

async function buildWaveform(file: File) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return []
  const context = new AudioContextClass()
  try {
    const buffer = await context.decodeAudioData(await file.arrayBuffer())
    const channel = buffer.getChannelData(0)
    const bars = 96
    const samplesPerBar = Math.max(1, Math.floor(channel.length / bars))
    return Array.from({ length: bars }, (_, index) => {
      let peak = 0
      for (let offset = 0; offset < samplesPerBar; offset += 1) peak = Math.max(peak, Math.abs(channel[index * samplesPerBar + offset] || 0))
      return Math.max(10, Math.round(peak * 46))
    })
  } finally { await context.close() }
}

export default function Audio() {
  const [file, setFile] = useState<File | null>(null)
  const [mediaUrl, setMediaUrl] = useState<string | null>(null)
  const [waveform, setWaveform] = useState<number[]>([])
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [loadingMedia, setLoadingMedia] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [followUp, setFollowUp] = useState('')
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [projectId, setProjectId] = useState('')
  const [projectSelected, setProjectSelected] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [history, setHistory] = useState<AudioRecord[]>([])
  const [ttsText, setTtsText] = useState('')
  const [ttsUrl, setTtsUrl] = useState<string | null>(null)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [isSynthesizing, setIsSynthesizing] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    projectsService.list().then(setProjects).catch(() => setProjects([]))
    audioService.list().then(setHistory).catch(() => setHistory([]))
  }, [])
  useEffect(() => () => { if (mediaUrl) URL.revokeObjectURL(mediaUrl) }, [mediaUrl])

  const selectFile = async (nextFile?: File) => {
    if (!nextFile) return
    if (!nextFile.type.startsWith('audio/') && !nextFile.type.startsWith('video/')) { setError('Please choose an audio or video file.'); return }
    if (mediaUrl) URL.revokeObjectURL(mediaUrl)
    setError(null); setFile(nextFile); setMediaUrl(URL.createObjectURL(nextFile)); setWaveform([]); setCurrentTime(0); setDuration(0); setPlaying(false); setProjectSelected(false); setLoadingMedia(true)
    try { setWaveform(await buildWaveform(nextFile)) } catch { setError('This file can play locally, but its waveform could not be decoded.') } finally { setLoadingMedia(false) }
  }
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => { void selectFile(event.target.files?.[0]) }
  const handleDrop = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); setDragging(false); void selectFile(event.dataTransfer.files[0]) }
  const togglePlayback = () => { if (!audioRef.current) return; if (playing) void audioRef.current.pause(); else void audioRef.current.play() }
  const seek = (value: number) => { if (!audioRef.current) return; audioRef.current.currentTime = value; setCurrentTime(value) }
  const downloadFile = () => { if (!mediaUrl || !file) return; const link = document.createElement('a'); link.href = mediaUrl; link.download = file.name; link.click() }
  const saveToProject = (id: string) => { setProjectId(id); setProjectSelected(Boolean(id)) }
  const handleTranscribe = async () => {
    if (!file) return
    setIsTranscribing(true); setError(null)
    try {
      const result = await audioService.transcribe(file, projectId || undefined, crypto.randomUUID())
      setTranscript(result.transcript)
      setHistory((items) => [result, ...items.filter((item) => item.id !== result.id)])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Transcription failed. Please try again.')
    } finally { setIsTranscribing(false) }
  }
  const handleSynthesize = async () => {
    if (!ttsText.trim()) { setError('Enter text to generate speech.'); return }
    setIsSynthesizing(true); setError(null)
    try {
      const result = await audioService.synthesize(ttsText.trim(), projectId || undefined, crypto.randomUUID())
      setTtsUrl(result.output_reference)
      setHistory((items) => [result, ...items.filter((item) => item.id !== result.id)])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Speech generation failed. Please try again.')
    } finally { setIsSynthesizing(false) }
  }
  const visibleTranscript = useMemo(() => {
    if (!transcript) return []
    if (!query.trim()) return [transcript]
    return transcript.split(/\n+/).filter((line) => line.toLowerCase().includes(query.toLowerCase()))
  }, [query, transcript])

  return (
    <div className="min-h-full bg-[radial-gradient(circle_at_16%_0%,#253d4c_0%,transparent_30%),radial-gradient(circle_at_90%_15%,#30204d_0%,transparent_28%),linear-gradient(135deg,#090d15_0%,#111722_55%,#0b1719_100%)] px-4 py-5 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1480px]">
        <header className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between"><div><Eyebrow>Audio + meetings</Eyebrow><h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white md:text-5xl">Audio Studio</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">Upload a recording and keep the transcript, key moments, and next steps together in one place.</p></div><div className="flex items-center gap-3 self-start rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-text-muted lg:self-auto"><span className="h-1.5 w-1.5 rounded-full bg-signal shadow-[0_0_10px_#33e6c8]" /> Media intake ready</div></header>

        {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember"><CircleAlert size={16} />{error}<button type="button" onClick={() => setError(null)} className="ml-auto"><X size={15} /></button></div>}
        <input ref={fileInputRef} type="file" accept="audio/*,video/*" className="hidden" onChange={handleFileChange} />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <main className="min-w-0 space-y-6">
            <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-6">
              <div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-mono uppercase tracking-[0.18em] text-text-faint">Audio actions / 02</p><h2 className="mt-1 font-display text-xl font-semibold text-white">Transcribe or speak</h2></div><AudioLines size={18} className="text-signal" /></div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-black/20 p-3"><p className="mb-2 text-xs text-text-faint">Speech to text</p><Button className="w-full" disabled={!file || isTranscribing} onClick={() => void handleTranscribe()} icon={isTranscribing ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />}>{isTranscribing ? 'Transcribing...' : 'Transcribe recording'}</Button></div>
                <div className="rounded-xl border border-white/10 bg-black/20 p-3"><p className="mb-2 text-xs text-text-faint">Text to speech</p><textarea value={ttsText} onChange={(event) => setTtsText(event.target.value)} rows={2} placeholder="Enter text to speak..." className="mb-2 w-full resize-none rounded-lg bg-black/20 p-2 text-xs text-white outline-none placeholder:text-text-faint" /><Button className="w-full" disabled={isSynthesizing || !ttsText.trim()} onClick={() => void handleSynthesize()} icon={isSynthesizing ? <Loader2 size={15} className="animate-spin" /> : <AudioLines size={15} />}>{isSynthesizing ? 'Generating...' : 'Generate speech'}</Button>{ttsUrl && <audio className="mt-3 w-full" controls src={ttsUrl} />}</div>
              </div>
              {transcript && <div className="mt-4 rounded-xl border border-signal/20 bg-signal/5 p-3"><p className="mb-2 text-xs font-mono uppercase tracking-wider text-signal">Latest transcript</p><p className="whitespace-pre-wrap text-sm leading-6 text-white">{transcript}</p></div>}
              {history.length > 0 && <p className="mt-3 text-[0.68rem] text-text-faint">{history.length} audio result{history.length === 1 ? '' : 's'} in your history.</p>}
            </section>
            <section onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={handleDrop} className={`rounded-2xl border border-dashed p-5 transition-all md:p-7 ${dragging ? 'border-signal bg-signal/10 shadow-[0_0_42px_-14px_#33e6c8]' : 'border-white/15 bg-[#141923]/90 hover:border-nova/50'}`}><div className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left"><div className="flex items-center gap-4"><div className={`rounded-2xl p-3.5 ${dragging ? 'bg-signal text-ink' : 'bg-nova/15 text-nova'}`}><FileAudio size={25} /></div><div><p className="font-display text-lg font-semibold text-white">{file ? file.name : dragging ? 'Release to load the meeting' : 'Load a meeting recording'}</p><p className="mt-1 text-xs text-text-faint">Audio or video · MP3, WAV, M4A, MP4, WebM</p></div></div><Button icon={<Upload size={16} />} onClick={() => fileInputRef.current?.click()}>{file ? 'Replace recording' : 'Choose recording'}</Button></div></section>

            <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 shadow-2xl md:p-6"><div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-mono uppercase tracking-[0.18em] text-text-faint">Audio console / 01</p><h2 className="mt-1 font-display text-xl font-semibold text-white">{file ? 'Live recording view' : 'No recording loaded'}</h2></div>{file && <Badge tone="signal"><Headphones size={12} /> Local preview</Badge>}</div>{file && mediaUrl ? <><audio ref={audioRef} src={mediaUrl} onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)} onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} /><div className="rounded-xl border border-white/10 bg-black/25 p-4"><div className="flex items-center justify-between text-xs font-mono text-text-faint"><span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span></div><div className="relative mt-4 flex h-20 items-center gap-[2px] overflow-hidden rounded-lg" onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); seek(((event.clientX - rect.left) / rect.width) * duration) }}>{(waveform.length ? waveform : Array.from({ length: 96 }, () => 14)).map((height, index) => <span key={index} className={`flex-1 rounded-full transition-colors ${index / waveform.length < currentTime / duration ? 'bg-signal' : 'bg-nova/40'}`} style={{ height: `${height}px` }} />)}{loadingMedia && <div className="absolute inset-0 flex items-center justify-center bg-black/30 text-xs text-text-muted"><Loader2 size={14} className="mr-2 animate-spin" /> Decoding waveform</div>}</div><input type="range" min="0" max={duration || 0} step="0.01" value={currentTime} onChange={(event) => seek(Number(event.target.value))} className="mt-3 w-full accent-[#33e6c8]" /><div className="mt-4 flex items-center justify-between"><button type="button" onClick={togglePlayback} className="flex h-11 w-11 items-center justify-center rounded-full bg-signal text-ink transition-transform hover:scale-105" aria-label={playing ? 'Pause recording' : 'Play recording'}>{playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}</button><div className="flex items-center gap-2"><span className="text-xs text-text-faint">{file.type.split('/')[1]?.toUpperCase()} · {Math.max(1, Math.round(file.size / 1024))} KB</span><button type="button" onClick={downloadFile} className="rounded-lg p-2 text-text-faint hover:bg-white/10 hover:text-white" aria-label="Download recording"><Download size={16} /></button></div></div></div></> : <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[.02] text-center"><AudioLines size={30} className="text-text-faint" /><p className="mt-3 text-sm text-text-muted">Your waveform and transcript will appear here</p><p className="mt-1 text-xs text-text-faint">Drop a recording above to begin</p></div>}</section>

            <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-6"><div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-mono uppercase tracking-[0.18em] text-text-faint">Transcript / 02</p><h2 className="mt-1 font-display text-xl font-semibold text-white">Conversation map</h2></div><div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 py-2"><Search size={14} className="text-text-faint" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transcript" className="w-32 bg-transparent text-xs text-white outline-none placeholder:text-text-faint" /></div></div>{visibleTranscript.length ? visibleTranscript.map(() => null) : <div className="rounded-xl border border-dashed border-white/10 p-8 text-center"><MessageSquare size={24} className="mx-auto text-text-faint" /><p className="mt-3 text-sm text-text-muted">No transcript data is available yet.</p><p className="mt-1 text-xs leading-5 text-text-faint">The current backend has no audio transcription endpoint. Uploaded media is playable locally while this integration point remains ready.</p></div>}</section>
          </main>

          <aside className="space-y-6"><Pipeline file={file} /><IntelligencePanel file={file} /><MeetingActions file={file} projects={projects} projectId={projectId} projectSelected={projectSelected} onSave={(id) => { saveToProject(id); setProjectSelected(Boolean(id)) }} followUp={followUp} setFollowUp={setFollowUp} /></aside>
        </div>
      </div>
    </div>
  )
}

function Pipeline({ file }: { file: File | null }) {
  return <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-5"><div className="mb-5 flex items-center justify-between"><div className="flex items-center gap-2"><Activity size={16} className="text-signal" /><h2 className="text-sm font-medium text-white">Intelligence pipeline</h2></div><Badge tone={file ? 'default' : 'default'}>{file ? 'Awaiting service' : 'Standby'}</Badge></div><div className="space-y-3">{pipeline.map((stage, index) => <div key={stage} className="flex items-center gap-3"><div className={`flex h-7 w-7 items-center justify-center rounded-full border ${index === 0 && file ? 'border-signal bg-signal/15 text-signal' : 'border-white/10 text-text-faint'}`}>{index === 0 && file ? <Check size={14} /> : <span className="text-[0.65rem] font-mono">0{index + 1}</span>}</div><div className="flex-1"><p className={`text-xs ${index === 0 && file ? 'text-white' : 'text-text-faint'}`}>{stage}</p><div className="mt-1 h-1 rounded-full bg-white/8"><div className={`h-full rounded-full ${index === 0 && file ? 'w-full bg-signal' : 'w-0'}`} /></div></div></div>)}</div><p className="mt-5 border-t border-white/8 pt-4 text-xs leading-5 text-text-faint">Transcription, speaker detection, and analysis will activate when the meeting intelligence API is connected. No meeting insights are fabricated.</p></section>
}

function IntelligencePanel({ file }: { file: File | null }) {
  const items = [{ icon: Sparkles, label: 'Meeting summary' }, { icon: Zap, label: 'Key decisions' }, { icon: Check, label: 'Action items' }, { icon: Gauge, label: 'Risks & deadlines' }, { icon: Users, label: 'Who said what?' }]
  return <section className="rounded-2xl border border-white/10 bg-white/[.03] p-4 md:p-5"><div className="mb-4 flex items-center gap-2"><Sparkles size={16} className="text-nova" /><h2 className="text-sm font-medium text-white">Meeting intelligence</h2></div><div className="space-y-2">{items.map(({ icon: Icon, label }) => <div key={label} className="flex items-center gap-3 rounded-lg border border-white/8 bg-black/10 px-3 py-2.5"><Icon size={14} className="text-text-faint" /><span className="text-xs text-text-muted">{label}</span><span className="ml-auto text-[0.62rem] font-mono uppercase tracking-wider text-text-faint">{file ? 'Waiting' : 'No data'}</span></div>)}</div></section>
}

function MeetingActions({ file, projects, projectId, projectSelected, onSave, followUp, setFollowUp }: { file: File | null; projects: ProjectSummary[]; projectId: string; projectSelected: boolean; onSave: (id: string) => void; followUp: string; setFollowUp: (value: string) => void }) {
  return <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4 md:p-5"><div className="mb-4 flex items-center gap-2"><FolderKanban size={16} className="text-signal" /><h2 className="text-sm font-medium text-white">Meeting actions</h2></div><label className="mb-2 block text-xs text-text-faint">Project destination</label><select value={projectId} onChange={(event) => onSave(event.target.value)} disabled={!file || !projects.length} className="w-full rounded-lg border border-white/10 bg-surface-2 px-3 py-2.5 text-xs text-text-muted outline-none disabled:opacity-50"><option value="">{projectSelected ? 'Destination selected' : projects.length ? 'Choose a project' : 'No projects available'}</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select><p className="mt-2 text-[0.65rem] leading-4 text-text-faint">Persistence will activate when the meeting intelligence API is available.</p><div className="mt-4 grid grid-cols-2 gap-2"><Button variant="secondary" size="sm" className="w-full" disabled icon={<FileText size={14} />}>Meeting minutes</Button><Button variant="secondary" size="sm" className="w-full" disabled icon={<Download size={14} />}>Report</Button></div><div className="mt-5 border-t border-white/8 pt-4"><label className="mb-2 block text-xs text-text-faint">Ask this meeting</label><div className="flex gap-2 rounded-lg border border-white/10 bg-black/15 p-1.5"><input value={followUp} onChange={(event) => setFollowUp(event.target.value)} disabled={!file} placeholder="Question for the meeting..." className="min-w-0 flex-1 bg-transparent px-2 text-xs text-white outline-none placeholder:text-text-faint disabled:opacity-50" /><button type="button" disabled={!file || !followUp.trim()} className="rounded-md bg-nova/15 p-2 text-nova disabled:opacity-40" aria-label="Ask meeting"><Send size={14} /></button></div></div></section>
}

// Some browsers expose webkitAudioContext while TypeScript's DOM lib does not.
declare global { interface Window { webkitAudioContext?: typeof AudioContext } }
