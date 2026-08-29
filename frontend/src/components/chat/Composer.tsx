import { useState } from 'react'
import { ArrowUp } from 'lucide-react'
import ModelSelector from '@/components/model-selector/ModelSelector'
import UploadButton from '@/components/upload/UploadButton'
import type { DocumentItem } from '@/types'

export default function Composer({ onSend }: { onSend: (text: string, documentId?: string) => void }) {
  const [value, setValue] = useState('')
  const [document, setDocument] = useState<DocumentItem | null>(null)

  const submit = () => {
    if (!value.trim()) return
    onSend(value.trim(), document?.id)
    setValue('')
    setDocument(null)
  }

  return (
    <div className="border-t border-border bg-void/90 backdrop-blur px-3 sm:px-4 md:px-6 py-3 sm:py-4">
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface focus-within:border-nova/50 transition-colors">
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
            <UploadButton onUploaded={setDocument} onRemoved={() => setDocument(null)} />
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
