import { useState } from 'react'
import { ArrowUp, Paperclip, Sparkles } from 'lucide-react'
import ModelSelector from '@/components/model-selector/ModelSelector'
import UploadButton from '@/components/upload/UploadButton'
import type { DocumentItem } from '@/types'

export default function Composer({
  onSend,
  projectId,
}: {
  onSend: (text: string, attachment?: { id: string; name: string }) => void
  projectId?: string
}) {
  const [value, setValue] = useState('')
  const [document, setDocument] = useState<DocumentItem | null>(null)
  const [uploadKey, setUploadKey] = useState(0)

  const submit = () => {
    if (!value.trim()) return
    
    // Clear UI immediately for better UX feedback
    const messageText = value.trim()
    const attachment = document ? { id: document.id, name: document.name } : undefined
    
    setValue('')
    setDocument(null)
    setUploadKey((k) => k + 1) // Force UploadButton to remount and clear
    
    // Send the message
    onSend(messageText, attachment)
  }

  const handleInput = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(event.target.value)
    event.target.style.height = 'auto'
    event.target.style.height = `${Math.min(event.target.scrollHeight, 144)}px`
  }

  return (
    <div className="border-t border-border bg-void/90 px-3 py-3 backdrop-blur sm:px-4 sm:py-4 md:px-6">
      <div className="mx-auto max-w-3xl rounded-[22px] border border-border bg-surface/95 shadow-[0_16px_45px_rgba(0,0,0,0.2)] transition-colors focus-within:border-nova/55 focus-within:shadow-[0_16px_45px_rgba(124,92,252,0.12)]">
        {document && (
          <div className="px-3 pt-3">
            <div className="flex max-w-[420px] items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#2c2c2c] px-3 py-2 text-white shadow-sm">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3d3d3d] text-[0.65rem] font-semibold text-red-400">
                  {document.type}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-white">{document.name}</div>
                  <div className="text-[0.65rem] text-text-faint">{document.type}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDocument(null)}
                className="text-[0.7rem] text-text-faint hover:text-white"
                aria-label="Remove attachment"
              >
                Remove
              </button>
            </div>
          </div>
        )}
        <textarea
          value={value}
          onChange={handleInput}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
          rows={1}
          placeholder="Ask Nexora to research, write, code, or design something…"
          className="max-h-36 min-h-11 w-full resize-none overflow-y-auto bg-transparent px-4 pt-3.5 pb-2 text-sm leading-6 text-text placeholder:text-text-faint focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2 px-2 sm:px-3 pb-2.5">
          <div className="flex items-center gap-1.5">
            <UploadButton key={uploadKey} projectId={projectId} onUploaded={setDocument} onRemoved={() => setDocument(null)} />
            <ModelSelector />
            <span className="hidden items-center gap-1 text-[0.65rem] text-text-faint sm:flex">
              <Sparkles size={11} className="text-signal" /> Nexora is ready
            </span>
          </div>
          <button
            onClick={submit}
            disabled={!value.trim()}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-nova text-white shadow-[0_6px_18px_rgba(124,92,252,0.3)] transition-all hover:-translate-y-0.5 hover:bg-nova-dim hover:shadow-[0_8px_22px_rgba(124,92,252,0.42)] disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none"
            aria-label="Send message"
          >
            <ArrowUp size={16} />
          </button>
        </div>
      </div>
      <p className="mx-auto mt-2 flex max-w-3xl items-center justify-center gap-1.5 text-center text-[0.65rem] text-text-faint">
        <Paperclip size={10} /> Attach files or press Enter to send
      </p>
    </div>
  )
}
