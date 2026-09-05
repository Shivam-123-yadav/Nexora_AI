import { useEffect, useRef, useState } from 'react'
import { Upload, FileText, MessageSquareText, Loader2, Trash2, X } from 'lucide-react'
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
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [askingId, setAskingId] = useState<string | null>(null)
  const [answer, setAnswer] = useState<{ id: string; text: string } | null>(null)
  const [askDialog, setAskDialog] = useState<{ doc: DocumentItem; question: string } | null>(null)
  const [deleteDialog, setDeleteDialog] = useState<DocumentItem | null>(null)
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

  useEffect(() => {
    const closeMenu = () => setContextMenu(null)
    document.addEventListener('click', closeMenu)
    return () => document.removeEventListener('click', closeMenu)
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

  const handleDeleteDocument = async (document: DocumentItem) => {
    setDeletingId(document.id)
    setError(null)
    setContextMenu(null)
    setDeleteDialog(null)

    try {
      await documentsService.remove(document.id)
      setDocuments((prev) => prev.filter((item) => item.id !== document.id))
      if (answer?.id === document.id) {
        setAnswer(null)
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete document.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleAsk = async (doc: DocumentItem, questionText?: string) => {
    const question = (questionText ?? askDialog?.question ?? '').trim()
    if (!question) {
      setError('Please enter a question before submitting.')
      return
    }

    setAskingId(doc.id)
    setAnswer(null)
    setError(null)

    try {
      const res = await documentsService.askQuestion(doc.id, question)
      setAnswer({ id: doc.id, text: res.answer })
      setAskDialog(null)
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
              <tr
                key={d.id}
                onContextMenu={(event) => {
                  event.preventDefault()
                  setContextMenu({ id: d.id, x: event.clientX, y: event.clientY })
                }}
                className="border-b border-border/60 last:border-0 hover:bg-white/5 transition-colors"
              >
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
                      onClick={() => setAskDialog({ doc: d, question: '' })}
                      disabled={askingId === d.id}
                      className="rounded-lg p-1.5 text-text-faint hover:text-nova hover:bg-white/5 transition-colors"
                      aria-label={`Ask about ${d.name}`}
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

      {contextMenu && (
        <div
          className="fixed z-50 min-w-48 rounded-xl border border-border bg-surface p-1.5 shadow-2xl"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-ember hover:bg-ember/10"
            onClick={() => {
              const doc = documents.find((item) => item.id === contextMenu.id)
              if (doc) setDeleteDialog(doc)
            }}
            disabled={deletingId === contextMenu.id}
          >
            <Trash2 size={14} /> {deletingId === contextMenu.id ? 'Deleting...' : 'Delete file'}
          </button>
          <button
            type="button"
            className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-text hover:bg-white/5"
            onClick={() => {
              const doc = documents.find((item) => item.id === contextMenu.id)
              if (doc) {
                setContextMenu(null)
                setAskDialog({ doc, question: '' })
              }
            }}
          >
            <MessageSquareText size={14} className="text-nova" /> Ask about file
          </button>
          <button
            type="button"
            className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-text hover:bg-white/5"
            onClick={() => setContextMenu(null)}
          >
            <X size={14} className="text-text-faint" /> Close
          </button>
        </div>
      )}

      {askDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b16]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-signal">Ask about file</p>
                <h3 className="mt-1 font-display text-xl font-semibold text-text">{askDialog.doc.name}</h3>
              </div>
              <button type="button" onClick={() => setAskDialog(null)} className="rounded-lg p-2 text-text-faint hover:bg-white/5 hover:text-text">
                <X size={18} />
              </button>
            </div>

            <label className="mb-2 block text-sm text-text-muted">Your question</label>
            <textarea
              value={askDialog.question}
              onChange={(event) => setAskDialog((current) => (current ? { ...current, question: event.target.value } : current))}
              rows={5}
              placeholder="Summarize this document, extract the key points, or ask a detailed question..."
              className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text placeholder:text-text-faint focus:border-nova/60 focus:outline-none"
            />

            <div className="mt-5 flex items-center justify-end gap-3">
              <Button variant="secondary" onClick={() => setAskDialog(null)} disabled={askingId === askDialog.doc.id}>
                Cancel
              </Button>
              <Button onClick={() => handleAsk(askDialog.doc, askDialog.question)} disabled={askingId === askDialog.doc.id}>
                {askingId === askDialog.doc.id ? 'Asking…' : 'Ask'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b16]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-ember">Delete file</p>
                <h3 className="mt-1 font-display text-xl font-semibold text-text">{deleteDialog.name}</h3>
              </div>
              <button type="button" onClick={() => setDeleteDialog(null)} className="rounded-lg p-2 text-text-faint hover:bg-white/5 hover:text-text">
                <X size={18} />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-text-faint">
              This document will be permanently removed from your workspace. This action cannot be undone.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button variant="secondary" onClick={() => setDeleteDialog(null)} disabled={deletingId === deleteDialog.id}>
                Cancel
              </Button>
              <Button variant="secondary" onClick={() => handleDeleteDocument(deleteDialog)} disabled={deletingId === deleteDialog.id} className="border border-ember/40 text-ember hover:bg-ember/10 hover:text-ember">
                {deletingId === deleteDialog.id ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
