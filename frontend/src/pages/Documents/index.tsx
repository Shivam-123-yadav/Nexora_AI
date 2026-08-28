import { useEffect, useRef, useState } from 'react'
import { Upload, FileText, MessageSquareText, Loader2 } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { documentsService } from '@/services/documents'
import { ApiError } from '@/services/api'
import type { DocumentItem } from '@/types'

const typeColor: Record<string, 'nova' | 'signal' | 'ember' | 'default'> = {
  PDF: 'ember',
  DOCX: 'nova',
  CSV: 'signal',
  XLSX: 'signal',
  TXT: 'default',
}

export default function Documents() {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [askingId, setAskingId] = useState<string | null>(null)
  const [answer, setAnswer] = useState<{ id: string; text: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadDocuments = async () => {
    setLoading(true)
    try {
      const list = await documentsService.list()
      setDocuments(list)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load documents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments()
  }, [])

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setError(null)
    setUploading(true)
    try {
      for (const file of Array.from(files)) {
        const doc = await documentsService.upload(file)
        setDocuments((prev) => [doc, ...prev])
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const handleAsk = async (doc: DocumentItem) => {
    const question = window.prompt(`Ask a question about "${doc.name}"`)
    if (!question) return
    setAskingId(doc.id)
    setAnswer(null)
    try {
      const res = await documentsService.askQuestion(doc.id, question)
      setAnswer({ id: doc.id, text: res.answer })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not get an answer.')
    } finally {
      setAskingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Document intelligence"
        title="Documents"
        description="Upload PDFs, DOCX, CSV or XLSX — chat with them, get summaries, and pull tables out automatically."
        action={
          <Button icon={<Upload size={16} />} onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? 'Uploading…' : 'Upload files'}
          </Button>
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        accept=".pdf,.docx,.txt,.csv,.xlsx"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {error && <p className="mb-4 text-sm text-ember">{error}</p>}
      {answer && (
        <Card className="p-4 mb-6 border-nova/30">
          <p className="text-xs text-text-faint mb-1">Answer</p>
          <p className="text-sm text-text">{answer.text}</p>
        </Card>
      )}

      <Card
        className="border-dashed p-10 mb-8 text-center cursor-pointer"
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          handleFiles(e.dataTransfer.files)
        }}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-nova-soft text-nova">
          <Upload size={20} />
        </div>
        <p className="mt-4 text-sm text-text">Drag and drop files, or click to browse</p>
        <p className="text-xs text-text-faint mt-1">Supports PDF, DOCX, TXT, CSV, XLSX up to 50 MB</p>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-text-faint">
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Type</th>
              <th className="px-5 py-3 font-medium">Size</th>
              <th className="px-5 py-3 font-medium">Uploaded</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-text-faint">Loading documents…</td>
              </tr>
            )}
            {!loading && documents.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-text-faint">No documents uploaded yet.</td>
              </tr>
            )}
            {documents.map((d) => (
              <tr key={d.id} className="border-b border-border/60 last:border-0 hover:bg-white/5 transition-colors">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <FileText size={15} className="text-text-faint" />
                    <span className="text-text">{d.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3.5"><Badge tone={typeColor[d.type]}>{d.type}</Badge></td>
                <td className="px-5 py-3.5 text-text-faint">{d.size}</td>
                <td className="px-5 py-3.5 text-text-faint">{new Date(d.uploadedAt).toLocaleDateString('en-IN')}</td>
                <td className="px-5 py-3.5">
                  <Badge tone={d.status === 'Ready' ? 'signal' : d.status === 'Failed' ? 'ember' : 'default'}>{d.status}</Badge>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => handleAsk(d)}
                      disabled={askingId === d.id}
                      className="rounded-lg p-1.5 text-text-faint hover:text-nova hover:bg-white/5 transition-colors"
                      aria-label={`Chat with ${d.name}`}
                    >
                      {askingId === d.id ? <Loader2 size={15} className="animate-spin" /> : <MessageSquareText size={15} />}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
