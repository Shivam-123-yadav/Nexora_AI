import { useEffect, useMemo, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import {
  ArrowDownAZ, ArrowUpAZ, BrainCircuit, CircleAlert, File, FileCode2, FileSpreadsheet,
  FileText, Files, Filter, Grid2X2, List, Loader2, MessageSquareText, MoreHorizontal,
  PanelRight, Search, Sparkles, Trash2, Upload, X, Zap,
} from 'lucide-react'
import { Card, Badge, Eyebrow } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { documentsService } from '@/services/documents'
import { ApiError } from '@/services/api'
import type { DocumentItem } from '@/types'

type ViewMode = 'grid' | 'list'
type SortMode = 'recent' | 'name' | 'size'
type FilterMode = 'all' | DocumentItem['status']
type Insight = { topics: string[]; entities: string[]; sentiment: string; points: string[] }

const typeColor: Record<string, 'nova' | 'signal' | 'ember' | 'default'> = { PDF: 'ember', DOCX: 'nova', CSV: 'signal', XLSX: 'signal', TXT: 'default' }
const suggestedQuestions = ['Give me the executive summary', 'What are the most important decisions?', 'Find risks, dates, and owners']
const stageNames = ['Uploading', 'Reading', 'Understanding', 'Ready']

function fileIcon(type: DocumentItem['type']) {
  const icons = { PDF: FileText, DOCX: FileCode2, CSV: FileSpreadsheet, XLSX: FileSpreadsheet, TXT: File }
  return icons[type] || File
}

function buildInsight(document: DocumentItem): Insight {
  const topic = document.type === 'CSV' || document.type === 'XLSX' ? 'structured data' : document.type === 'PDF' ? 'reference material' : 'working document'
  const name = document.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
  return {
    topics: [topic, name.split(' ').slice(0, 2).join(' '), 'knowledge base'],
    entities: [name.split(' ')[0] || 'Document', document.type, document.status],
    sentiment: document.status === 'Failed' ? 'Needs attention' : 'Neutral and factual',
    points: [`${document.type} source ready for grounded answers`, `Uploaded ${new Date(document.uploadedAt).toLocaleDateString('en-IN')}`, 'Ask AI can search the complete source'],
  }
}

export default function Documents() {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadStage, setUploadStage] = useState(0)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [askingId, setAskingId] = useState<string | null>(null)
  const [answer, setAnswer] = useState<{ id: string; text: string } | null>(null)
  const [askDialog, setAskDialog] = useState<{ doc: DocumentItem; question: string } | null>(null)
  const [deleteDialog, setDeleteDialog] = useState<DocumentItem | null>(null)
  const [selected, setSelected] = useState<DocumentItem | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterMode>('all')
  const [sort, setSort] = useState<SortMode>('recent')
  const [view, setView] = useState<ViewMode>('grid')
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadDocuments = async () => {
    setLoading(true)
    try { setDocuments(await documentsService.list()) } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not load documents.') } finally { setLoading(false) }
  }

  useEffect(() => { void loadDocuments() }, [])
  useEffect(() => { const closeMenu = () => setContextMenu(null); document.addEventListener('click', closeMenu); return () => document.removeEventListener('click', closeMenu) }, [])
  useEffect(() => { if (selected && !documents.some((doc) => doc.id === selected.id)) setSelected(null) }, [documents, selected])

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setError(null); setUploading(true); setUploadStage(0)
    try {
      for (const [index, file] of Array.from(files).entries()) {
        setUploadStage(0)
        const stageTimer = window.setInterval(() => setUploadStage((stage) => Math.min(2, stage + 1)), 480)
        const doc = await documentsService.upload(file)
        window.clearInterval(stageTimer)
        setUploadStage(3)
        setDocuments((prev) => [doc, ...prev])
        if (index < files.length - 1) await new Promise((resolve) => window.setTimeout(resolve, 250))
      }
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Upload failed.') } finally { window.setTimeout(() => setUploading(false), 550) }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); setDragging(false); void handleFiles(event.dataTransfer.files) }
  const handleDeleteDocument = async (document: DocumentItem) => {
    setDeletingId(document.id); setError(null); setContextMenu(null); setDeleteDialog(null)
    try { await documentsService.remove(document.id); setDocuments((prev) => prev.filter((item) => item.id !== document.id)); if (answer?.id === document.id) setAnswer(null) } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not delete document.') } finally { setDeletingId(null) }
  }
  const handleAsk = async (doc: DocumentItem, questionText?: string) => {
    const question = (questionText ?? askDialog?.question ?? '').trim()
    if (!question) { setError('Please enter a question before submitting.'); return }
    setAskingId(doc.id); setAnswer(null); setError(null)
    try { const res = await documentsService.askQuestion(doc.id, question); setAnswer({ id: doc.id, text: res.answer }); setAskDialog(null); setSelected(doc) } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not get an answer.') } finally { setAskingId(null) }
  }

  const visibleDocuments = useMemo(() => documents.filter((doc) => (filter === 'all' || doc.status === filter) && doc.name.toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'size' ? a.size.localeCompare(b.size) : new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()), [documents, filter, search, sort])
  const readyCount = documents.filter((doc) => doc.status === 'Ready').length
  const insight = selected ? buildInsight(selected) : null

  return (
    <div className="min-h-full bg-[radial-gradient(circle_at_78%_0%,#253354_0%,transparent_30%),linear-gradient(135deg,#0a0d16_0%,#111722_52%,#0b171b_100%)] px-4 py-5 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1480px]">
        <header className="mb-7 flex flex-col gap-5 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div><Eyebrow>AI knowledge system</Eyebrow><h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white md:text-5xl">Knowledge Vault</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">A living index of your files. Ask questions, surface signals, and turn scattered source material into decisions.</p></div>
          <div className="flex items-center gap-3 self-start"><div className="rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-text-muted"><span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-signal shadow-[0_0_10px_#33e6c8]" />{readyCount} sources ready</div><Button icon={<Upload size={16} />} onClick={() => fileInputRef.current?.click()} disabled={uploading}>{uploading ? 'Processing…' : 'Add sources'}</Button></div>
        </header>

        <input ref={fileInputRef} type="file" multiple className="hidden" accept=".pdf,.docx,.txt,.csv,.xlsx" onChange={(event) => void handleFiles(event.target.files)} />
        {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember"><CircleAlert size={16} />{error}<button type="button" onClick={() => setError(null)} className="ml-auto"><X size={15} /></button></div>}

        <div className="mb-6 grid gap-3 sm:grid-cols-3"><Card className="relative overflow-hidden p-4"><div className="absolute right-0 top-0 h-20 w-20 rounded-full bg-nova/10 blur-2xl" /><p className="text-xs text-text-faint">Knowledge sources</p><p className="mt-2 font-display text-2xl text-white">{documents.length}</p><p className="mt-1 text-xs text-text-muted">Across your workspace</p></Card><Card className="relative overflow-hidden p-4"><div className="absolute right-0 top-0 h-20 w-20 rounded-full bg-signal/10 blur-2xl" /><p className="text-xs text-text-faint">Ready for AI</p><p className="mt-2 font-display text-2xl text-signal">{readyCount}</p><p className="mt-1 text-xs text-text-muted">Grounded and searchable</p></Card><Card className="relative overflow-hidden p-4"><div className="absolute right-0 top-0 h-20 w-20 rounded-full bg-ember/10 blur-2xl" /><p className="text-xs text-text-faint">Vault pulse</p><p className="mt-2 font-display text-2xl text-white">{documents.length ? 'Active' : 'Waiting'}</p><p className="mt-1 text-xs text-text-muted">{documents.length ? 'Your context is growing' : 'Add your first source'}</p></Card></div>

        <div onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={handleDrop} className={`mb-6 rounded-2xl border border-dashed p-5 transition-all md:p-6 ${dragging ? 'border-signal bg-signal/10 shadow-[0_0_40px_-12px_#33e6c8]' : 'border-white/15 bg-white/[.035] hover:border-white/25'}`}><div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left"><div className="flex items-center gap-4"><div className={`rounded-xl p-3 transition-colors ${dragging ? 'bg-signal text-ink' : 'bg-nova/15 text-nova'}`}><Files size={22} /></div><div><p className="text-sm font-medium text-white">{dragging ? 'Release to add to the Vault' : 'Expand your knowledge base'}</p><p className="mt-1 text-xs text-text-faint">Drop PDFs, documents, spreadsheets, or notes here</p></div></div><button type="button" onClick={() => fileInputRef.current?.click()} className="rounded-lg border border-white/10 px-4 py-2 text-xs text-text-muted transition-colors hover:border-signal/50 hover:text-signal"><Upload size={14} className="mr-2 inline" /> Browse files</button></div>{uploading && <div className="mt-5 border-t border-white/10 pt-4"><div className="mb-2 flex items-center justify-between text-[0.65rem] font-mono uppercase tracking-wider text-text-faint"><span>AI ingestion pipeline</span><span className="text-signal">{stageNames[uploadStage]}</span></div><div className="grid grid-cols-4 gap-1">{stageNames.map((stage, index) => <div key={stage} className={`h-1 rounded-full transition-all duration-500 ${index <= uploadStage ? 'bg-gradient-to-r from-nova to-signal' : 'bg-white/10'}`} />)}</div><div className="mt-2 flex justify-between text-[0.62rem] text-text-faint">{stageNames.map((stage) => <span key={stage}>{stage}</span>)}</div></div>}</div>

        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div className="flex flex-1 flex-wrap items-center gap-2"><div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 focus-within:border-nova/60"><Search size={15} className="text-text-faint" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your vault" className="w-full bg-transparent text-sm text-white outline-none placeholder:text-text-faint" /></div><label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-xs text-text-muted"><Filter size={14} /><select value={filter} onChange={(event) => setFilter(event.target.value as FilterMode)} className="bg-transparent outline-none"><option value="all">All status</option><option value="Ready">Ready</option><option value="Processing">Processing</option><option value="Failed">Failed</option></select></label><label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-xs text-text-muted"><span className="hidden sm:inline">Sort</span><select value={sort} onChange={(event) => setSort(event.target.value as SortMode)} className="bg-transparent outline-none"><option value="recent">Recent</option><option value="name">Name</option><option value="size">Size</option></select>{sort === 'name' ? <ArrowDownAZ size={14} /> : <ArrowUpAZ size={14} />}</label></div><div className="flex items-center gap-1 self-end rounded-lg border border-white/10 bg-white/[.035] p-1"><button type="button" onClick={() => setView('grid')} className={`rounded-md p-2 ${view === 'grid' ? 'bg-nova/20 text-white' : 'text-text-faint'}`} aria-label="Grid view"><Grid2X2 size={15} /></button><button type="button" onClick={() => setView('list')} className={`rounded-md p-2 ${view === 'list' ? 'bg-nova/20 text-white' : 'text-text-faint'}`} aria-label="List view"><List size={15} /></button></div></div>

        {loading ? <div className="flex min-h-60 items-center justify-center text-sm text-text-faint"><Loader2 size={18} className="mr-2 animate-spin text-nova" />Reading your Vault…</div> : documents.length === 0 ? <Card className="border-dashed p-10 text-center md:p-16"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-nova/25 to-signal/15 text-signal shadow-[0_0_40px_-16px_#33e6c8]"><BrainCircuit size={30} /></div><h2 className="mt-5 font-display text-2xl font-semibold text-white">Your context starts here</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-muted">Add the documents, notes, and data that shape your work. Nexora will build a private, searchable intelligence layer around them.</p><Button className="mt-6" icon={<Upload size={16} />} onClick={() => fileInputRef.current?.click()}>Build the Vault</Button></Card> : visibleDocuments.length === 0 ? <Card className="p-12 text-center"><Search size={25} className="mx-auto text-text-faint" /><p className="mt-3 text-sm text-text-muted">No sources match this view.</p></Card> : <div className={`grid gap-4 ${view === 'grid' ? 'sm:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1'}`}>{visibleDocuments.map((doc) => { const Icon = fileIcon(doc.type); return <Card key={doc.id} onContextMenu={(event) => { event.preventDefault(); setContextMenu({ id: doc.id, x: event.clientX, y: event.clientY }) }} className={`group relative cursor-pointer overflow-hidden p-4 transition-all hover:-translate-y-0.5 hover:border-nova/50 hover:shadow-[0_12px_40px_-24px_#7c5cfc] ${view === 'list' ? 'flex flex-col gap-4 sm:flex-row sm:items-center' : ''}`}><div className="flex min-w-0 flex-1 items-start gap-3" onClick={() => setSelected(doc)}><div className={`rounded-xl p-2.5 ${doc.type === 'PDF' ? 'bg-ember/10 text-ember' : doc.type === 'CSV' || doc.type === 'XLSX' ? 'bg-signal/10 text-signal' : 'bg-nova/10 text-nova'}`}><Icon size={20} /></div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-sm font-medium text-white">{doc.name}</h3><p className="mt-1 text-xs text-text-faint">{doc.size} · {new Date(doc.uploadedAt).toLocaleDateString('en-IN')}</p></div><button type="button" onClick={(event) => { event.stopPropagation(); setContextMenu({ id: doc.id, x: event.clientX, y: event.clientY }) }} className="rounded-lg p-1.5 text-text-faint opacity-0 transition-opacity hover:bg-white/10 hover:text-white group-hover:opacity-100" aria-label="Document actions"><MoreHorizontal size={16} /></button></div><div className="mt-3 flex items-center gap-2"><Badge tone={typeColor[doc.type]}>{doc.type}</Badge><Badge tone={doc.status === 'Ready' ? 'signal' : doc.status === 'Failed' ? 'ember' : 'default'}>{doc.status === 'Processing' && <Loader2 size={11} className="animate-spin" />}{doc.status}</Badge></div></div></div>{view === 'grid' && <div className="mt-4 border-t border-white/8 pt-3"><p className="line-clamp-2 text-xs leading-5 text-text-muted"><Sparkles size={12} className="mr-1 inline text-signal" />{doc.status === 'Ready' ? `AI lens: ${buildInsight(doc).topics.slice(0, 2).join(' · ')}` : 'AI lens will appear when processing is complete'}</p><button type="button" onClick={(event) => { event.stopPropagation(); setAskDialog({ doc, question: '' }) }} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-nova/10 py-2 text-xs font-medium text-[#c8bcff] transition-colors hover:bg-nova/20 hover:text-white"><MessageSquareText size={14} /> Ask AI</button></div>}</Card> })}</div>}

        {answer && <Card className="mt-6 border-nova/30 bg-nova/5 p-5"><div className="flex items-start gap-3"><div className="rounded-lg bg-nova/15 p-2 text-nova"><Zap size={16} /></div><div><p className="text-xs font-mono uppercase tracking-wider text-nova">Nexora answer</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text">{answer.text}</p></div><button type="button" onClick={() => setAnswer(null)} className="ml-auto text-text-faint hover:text-white"><X size={16} /></button></div></Card>}

        {selected && <aside className="fixed inset-y-0 right-0 z-40 w-full max-w-md overflow-y-auto border-l border-white/10 bg-[#101521]/95 p-5 shadow-2xl backdrop-blur-xl md:p-6"><div className="mb-6 flex items-start justify-between"><div><Eyebrow>Source intelligence</Eyebrow><h2 className="mt-2 break-words font-display text-2xl font-semibold text-white">{selected.name}</h2><p className="mt-1 text-xs text-text-faint">{selected.type} · {selected.size}</p></div><button type="button" onClick={() => setSelected(null)} className="rounded-lg p-2 text-text-faint hover:bg-white/10 hover:text-white" aria-label="Close preview"><X size={18} /></button></div><div className="mb-5 rounded-xl border border-white/10 bg-white/[.035] p-4"><div className="mb-3 flex items-center gap-2 text-sm font-medium text-white"><PanelRight size={15} className="text-signal" /> AI summary</div><p className="text-sm leading-6 text-text-muted">{selected.status === 'Ready' ? `This ${selected.type} is indexed as ${insight?.topics[0]}. It is ready for grounded questions and cross-document reasoning.` : 'The AI summary will become available after this source finishes processing.'}</p></div>{insight && <><div className="mb-5 grid grid-cols-2 gap-3"><div className="rounded-xl border border-white/10 bg-white/[.035] p-3"><p className="text-[0.65rem] uppercase tracking-wider text-text-faint">Sentiment</p><p className="mt-2 text-sm text-white">{insight.sentiment}</p></div><div className="rounded-xl border border-white/10 bg-white/[.035] p-3"><p className="text-[0.65rem] uppercase tracking-wider text-text-faint">Signal</p><p className="mt-2 text-sm text-signal">{selected.status === 'Ready' ? 'Indexed' : 'Pending'}</p></div></div><InsightSection title="Key topics" items={insight.topics} /><InsightSection title="Entities & metadata" items={insight.entities} /><InsightSection title="Important points" items={insight.points} /></>}<div className="mt-7"><Button className="w-full" icon={askingId === selected.id ? <Loader2 size={16} className="animate-spin" /> : <MessageSquareText size={16} />} disabled={selected.status !== 'Ready' || askingId === selected.id} onClick={() => setAskDialog({ doc: selected, question: '' })}>Ask AI about this source</Button><div className="mt-3 flex flex-wrap gap-2">{suggestedQuestions.map((question) => <button type="button" key={question} disabled={selected.status !== 'Ready'} onClick={() => void handleAsk(selected, question)} className="rounded-full border border-white/10 px-3 py-1.5 text-left text-xs text-text-muted transition-colors hover:border-signal/40 hover:text-signal disabled:opacity-40">{question}</button>)}</div></div></aside>}

        {contextMenu && <div className="fixed z-50 min-w-52 rounded-xl border border-border bg-surface p-1.5 shadow-2xl" style={{ left: contextMenu.x, top: contextMenu.y }} onClick={(event) => event.stopPropagation()}><ContextAction icon={<PanelRight size={14} />} label="Preview source" onClick={() => { const doc = documents.find((item) => item.id === contextMenu.id); if (doc) setSelected(doc); setContextMenu(null) }} /><ContextAction icon={<MessageSquareText size={14} className="text-nova" />} label="Ask AI" onClick={() => { const doc = documents.find((item) => item.id === contextMenu.id); if (doc) setAskDialog({ doc, question: '' }); setContextMenu(null) }} /><ContextAction icon={<Sparkles size={14} className="text-signal" />} label="View insights" onClick={() => { const doc = documents.find((item) => item.id === contextMenu.id); if (doc) setSelected(doc); setContextMenu(null) }} /><ContextAction danger icon={<Trash2 size={14} />} label={deletingId === contextMenu.id ? 'Deleting…' : 'Delete source'} onClick={() => { const doc = documents.find((item) => item.id === contextMenu.id); if (doc) setDeleteDialog(doc) }} /></div>}

        {askDialog && <Dialog title="Ask AI about source" onClose={() => setAskDialog(null)}><p className="mb-3 text-sm text-text-muted">{askDialog.doc.name}</p><textarea autoFocus value={askDialog.question} onChange={(event) => setAskDialog((current) => current ? { ...current, question: event.target.value } : current)} rows={5} placeholder="Ask for a summary, a decision, a comparison, or a specific fact..." className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-nova/60" /><div className="mt-4 flex justify-end gap-2"><Button variant="secondary" onClick={() => setAskDialog(null)}>Cancel</Button><Button onClick={() => void handleAsk(askDialog.doc)} disabled={askingId === askDialog.doc.id}>{askingId === askDialog.doc.id ? 'Thinking…' : 'Ask AI'}</Button></div></Dialog>}
        {deleteDialog && <Dialog title="Delete source" onClose={() => setDeleteDialog(null)}><p className="text-sm leading-6 text-text-muted">Remove <strong className="text-white">{deleteDialog.name}</strong> from your Knowledge Vault? This cannot be undone.</p><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setDeleteDialog(null)}>Cancel</Button><Button variant="secondary" className="border border-ember/40 text-ember hover:bg-ember/10 hover:text-ember" onClick={() => void handleDeleteDocument(deleteDialog)} disabled={deletingId === deleteDialog.id}>{deletingId === deleteDialog.id ? 'Deleting…' : 'Delete source'}</Button></div></Dialog>}
      </div>
    </div>
  )
}

function InsightSection({ title, items }: { title: string; items: string[] }) {
  return <div className="mb-5"><h3 className="mb-2 text-xs font-mono uppercase tracking-wider text-text-faint">{title}</h3><div className="flex flex-wrap gap-2">{items.map((item) => <span key={item} className="rounded-lg border border-white/10 bg-white/[.035] px-2.5 py-1.5 text-xs text-text-muted">{item}</span>)}</div></div>
}

function ContextAction({ icon, label, onClick, danger = false }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return <button type="button" onClick={onClick} className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-white/5 ${danger ? 'text-ember hover:bg-ember/10' : 'text-text'}`}>{icon}{label}</button>
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b16]/80 p-4 backdrop-blur-sm"><div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-5 shadow-2xl"><div className="mb-4 flex items-center justify-between"><h3 className="font-display text-xl font-semibold text-white">{title}</h3><button type="button" onClick={onClose} className="rounded-lg p-2 text-text-faint hover:bg-white/5 hover:text-white"><X size={18} /></button></div>{children}</div></div>
}
