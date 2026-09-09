import { useRef, useState } from 'react'
import { Paperclip, FileText, X } from 'lucide-react'
import { documentsService } from '@/services/documents'
import type { DocumentItem } from '@/types'

export default function UploadButton({
  onUploaded,
  onRemoved,
  projectId,
}: {
  onUploaded: (document: DocumentItem) => void
  onRemoved: (documentId: string) => void
  projectId?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<DocumentItem[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFiles = async (selectedFiles: FileList | null) => {
    if (!selectedFiles?.length) return
    setUploading(true)
    setError(null)
    try {
      for (const file of Array.from(selectedFiles)) {
        const document = await documentsService.upload(file, projectId)
        setFiles((prev) => [...prev, document])
        onUploaded(document)
      }
    } catch {
      setError('Upload failed')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-text-faint hover:text-text hover:bg-white/5 transition-colors"
        aria-label="Attach a file"
      >
        <Paperclip size={16} />
      </button>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept=".pdf,.docx,.txt,.csv,.xlsx"
        onChange={(e) => handleFiles(e.target.files)}
      />
      {files.map((f) => (
        <span
          key={f.id}
          className="flex items-center gap-1.5 rounded-lg bg-surface-2 border border-border px-2 py-1 text-xs text-text-muted"
        >
          <FileText size={11} className="text-nova" />
          <span className="max-w-[100px] truncate">{f.name}</span>
          <button
            onClick={() => {
              setFiles((prev) => prev.filter((item) => item.id !== f.id))
              onRemoved(f.id)
            }}
            aria-label={`Remove ${f.name}`}
          >
            <X size={11} className="text-text-faint hover:text-text" />
          </button>
        </span>
      ))}
      {error && <span className="text-xs text-ember">{error}</span>}
    </div>
  )
}
