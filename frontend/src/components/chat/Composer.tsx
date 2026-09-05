import { useState } from 'react'
import { ArrowUp } from 'lucide-react'
import ModelSelector from '@/components/model-selector/ModelSelector'
import UploadButton from '@/components/upload/UploadButton'
import type { DocumentItem } from '@/types'

export default function Composer({
  onSend,
}: {
  onSend: (text: string, attachment?: { id: string; name: string }) => void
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

  return (
    <div className="border-t border-border bg-void/90 backdrop-blur px-3 sm:px-4 md:px-6 py-3 sm:py-4">
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface focus-within:border-nova/50 transition-colors">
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
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
          rows={1}
          placeholder="Ask Nexora to research, write, code, or design something…"
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm text-text placeholder:text-text-faint focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2 px-2 sm:px-3 pb-2.5">
          <div className="flex items-center gap-1">
            <UploadButton key={uploadKey} onUploaded={setDocument} onRemoved={() => setDocument(null)} />
            <ModelSelector />
          </div>
          <button
            onClick={submit}
            disabled={!value.trim()}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-nova text-white disabled:opacity-40 hover:bg-nova-dim transition-colors"
            aria-label="Send message"
          >
            <ArrowUp size={16} />
          </button>
        </div>
      </div>
      <p className="mx-auto max-w-3xl mt-2 text-center text-[0.68rem] text-text-faint">
        Nexora can make mistakes. Verify important results.
      </p>
    </div>
  )
}
