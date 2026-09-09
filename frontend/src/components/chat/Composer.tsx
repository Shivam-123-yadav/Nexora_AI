import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent, DragEvent, KeyboardEvent } from 'react'
import { ArrowUp, FileText, Loader2, Paperclip, Sparkles, X } from 'lucide-react'
import ModelSelector from '@/components/model-selector/ModelSelector'
import UploadButton from '@/components/upload/UploadButton'
import { documentsService } from '@/services/documents'
import type { DocumentItem } from '@/types'

const intentStarters = [['Research', 'Research and synthesize '], ['Code', 'Help me build or debug '], ['Write', 'Draft '], ['Analyze', 'Analyze '], ['Create', 'Create '], ['Plan', 'Plan ']] as const

export default function Composer({
  onSend,
  projectId,
  initialPrompt,
  disabled = false,
}: {
  onSend: (text: string, attachment?: { id: string; name: string }) => void
  projectId?: string
  initialPrompt?: string
  disabled?: boolean
}) {
  const [value, setValue] = useState('')
  const [document, setDocument] = useState<DocumentItem | null>(null)
  const [uploadKey, setUploadKey] = useState(0)
  const [dropActive, setDropActive] = useState(false)
  const [dropUploading, setDropUploading] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)

  useEffect(() => {
    if (initialPrompt) setValue(initialPrompt)
  }, [initialPrompt])

  const status = disabled ? 'Sending' : dropUploading ? 'Uploading' : document?.status === 'Processing' ? 'Processing' : 'Ready'
  const placeholder = useMemo(() => document ? 'Ask Nexora about the attached document...' : projectId ? 'What should Nexora work on in this project?' : 'What should Nexora work on?', [document, projectId])

  const submit = () => {
    if (disabled || !value.trim()) return
    
    // Clear UI immediately for better UX feedback
    const messageText = value.trim()
    const attachment = document ? { id: document.id, name: document.name } : undefined
    
    setValue('')
    setDocument(null)
    setUploadKey((k) => k + 1) // Force UploadButton to remount and clear
    
    // Send the message
    onSend(messageText, attachment)
  }

  const handleInput = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setValue(event.target.value)
    event.target.style.height = 'auto'
    event.target.style.height = `${Math.min(event.target.scrollHeight, 144)}px`
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit() }
  }

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault(); setDropActive(false)
    const file = event.dataTransfer.files[0]
    if (!file || dropUploading) return
    if (!/\.(pdf|docx|txt|csv|xlsx)$/i.test(file.name)) { setDropError('This file type is not supported.'); return }
    setDropUploading(true); setDropError(null)
    try { setDocument(await documentsService.upload(file, projectId)) } catch { setDropError('Upload failed. Try the file again.') } finally { setDropUploading(false) }
  }

  const removeDocument = () => { setDocument(null); setDropError(null) }

  return (
    <div className="border-t border-border bg-void/90 px-3 py-3 backdrop-blur sm:px-4 sm:py-4 md:px-6">
      <div className={`relative mx-auto max-w-3xl rounded-[24px] border bg-surface/95 shadow-[0_18px_50px_rgba(0,0,0,0.24)] transition-all ${dropActive ? 'border-signal shadow-[0_18px_50px_rgba(51,230,200,0.12)]' : 'border-border focus-within:border-nova/60 focus-within:shadow-[0_18px_50px_rgba(124,92,252,0.14)]'}`} onDragOver={(event) => { event.preventDefault(); setDropActive(true) }} onDragLeave={() => setDropActive(false)} onDrop={(event) => void handleDrop(event)}>
        {dropActive && <div className="absolute inset-0 z-10 flex items-center justify-center rounded-[24px] border border-signal bg-ink/90 text-sm text-signal backdrop-blur"><Paperclip size={16} className="mr-2" /> Drop a document into your mission</div>}
        {(document || dropError) && <div className="px-3 pt-3"><div className="flex items-center gap-3 rounded-xl border border-white/10 bg-surface-2 px-3 py-2"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-nova/10 text-nova">{dropUploading ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />}</div>{document ? <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-text">{document.name}</p><p className="mt-0.5 text-[0.62rem] text-text-faint">{document.type} · {document.status}</p></div> : <p className="flex-1 text-xs text-ember">{dropError}</p>}<button type="button" onClick={removeDocument} className="rounded-md p-1 text-text-faint hover:bg-white/10 hover:text-text" aria-label="Remove attachment"><X size={14} /></button></div></div>}
        {!value && !document && <div className="flex flex-wrap items-center gap-1.5 overflow-hidden px-3 pt-3"><span className="mr-1 shrink-0 text-[0.62rem] font-mono uppercase tracking-wider text-text-faint">Mission mode</span>{intentStarters.map(([label, prompt]) => <button type="button" key={label} onClick={() => setValue(prompt)} disabled={disabled} className="rounded-full border border-white/10 bg-white/[.03] px-2.5 py-1 text-[0.65rem] text-text-muted transition-colors hover:border-nova/50 hover:text-white disabled:opacity-40">{label}</button>)}</div>}
        <textarea
          value={value}
          onChange={handleInput}
          disabled={disabled}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={placeholder}
          aria-label="Mission composer"
          className="max-h-36 min-h-14 w-full resize-none overflow-y-auto bg-transparent px-4 pt-3.5 pb-2 text-sm leading-6 text-text placeholder:text-text-faint focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
        <div className="flex items-center justify-between gap-2 px-2 sm:px-3 pb-2.5">
          <div className="relative z-20 flex min-w-0 flex-wrap items-center gap-1.5 overflow-visible">
            <UploadButton key={uploadKey} projectId={projectId} onUploaded={setDocument} onRemoved={removeDocument} />
            <ModelSelector />
            <span className="hidden shrink-0 items-center gap-1 rounded-lg border border-white/8 bg-white/[.025] px-2 py-1.5 text-[0.62rem] text-text-faint sm:flex"><span className={`h-1.5 w-1.5 rounded-full ${status === 'Ready' ? 'bg-signal' : status === 'Sending' ? 'animate-pulse bg-nova' : 'bg-ember'}`} />{status}</span>
            {projectId && <span className="hidden shrink-0 rounded-lg border border-signal/15 bg-signal/5 px-2 py-1.5 text-[0.62rem] text-signal md:inline">Project context</span>}
          </div>
          <button
            onClick={submit}
            disabled={disabled || !value.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nova text-white shadow-[0_6px_18px_rgba(124,92,252,0.3)] transition-all hover:-translate-y-0.5 hover:bg-nova-dim disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none"
            aria-label={disabled ? 'Sending message' : 'Send message'}
          >
            {disabled ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={17} />}
          </button>
        </div>
      </div>
      <div className="mx-auto mt-2 flex max-w-3xl items-center justify-between gap-3 text-[0.62rem] text-text-faint"><span className="flex items-center gap-1.5"><Sparkles size={10} className="text-signal" /> Mission context is ready</span><span className="hidden sm:inline">Enter Send · Shift + Enter New line</span></div>
    </div>
  )
}
