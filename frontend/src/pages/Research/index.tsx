import { useState } from 'react'
import { Search, FileDown, Loader2 } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { researchService } from '@/services/research'
import { ApiError } from '@/services/api'

export default function Research() {
  const [query, setQuery] = useState('Django vs FastAPI 2026 mein production ke liye compare karo')
  const [report, setReport] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const runResearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await researchService.run(query.trim())
      setReport(res.summary)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not run that research task.')
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    if (!report) return

    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `nexora-research-${Date.now()}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-5xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Research engine"
        title="Research"
        description="Ask a question — Nexora searches, cross-checks sources, and writes a sourced report."
      />

      <form onSubmit={runResearch}>
        <Card className="p-2 mb-8 flex items-center gap-2">
          <Search size={16} className="ml-3 text-text-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent px-1 py-3 text-sm text-text placeholder:text-text-faint focus:outline-none"
          />
          <Button type="submit" size="sm" disabled={loading}>
            {loading ? <Loader2 size={14} className="animate-spin" /> : 'Research'}
          </Button>
        </Card>
      </form>

      {error && <p className="mb-4 text-sm text-ember">{error}</p>}

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-semibold text-text">Report</h3>
          {report && (
            <Button type="button" variant="secondary" size="sm" icon={<FileDown size={14} />} onClick={handleExport}>
              Export
            </Button>
          )}
        </div>
        {loading && <p className="text-sm text-text-faint">Running research…</p>}
        {!loading && !report && <p className="text-sm text-text-faint">Ask a question above to generate a report.</p>}
        {!loading && report && (
          <p className="text-sm text-text-muted leading-relaxed whitespace-pre-wrap">{report}</p>
        )}
        {report && <Badge tone="signal" className="mt-4">Handled by the Research Agent</Badge>}
      </Card>
    </div>
  )
}
