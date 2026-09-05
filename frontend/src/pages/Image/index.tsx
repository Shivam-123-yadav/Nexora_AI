import { useState } from 'react'
import { Wand2, Download, RefreshCw, Loader2, AlertCircle } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import Button from '@/components/ui/Button'
import { agentsService } from '@/services/agents'
import { ApiError } from '@/services/api'

const starterPrompt = 'A minimal orchestrator hub, violet and cyan glow, dark background, product hero shot'

type GeneratedImage = {
  id: string
  url?: string
  text?: string
  prompt: string
}

function extractImageUrl(result: string): string | null {
  if (!result) return null

  const trimmed = result.trim()
  if (/^https?:\/\//i.test(trimmed) || /^data:image\//i.test(trimmed)) return trimmed

  const match = trimmed.match(/https?:\/\/[^\s)>'"]+/i)
  return match ? match[0] : null
}

export default function Image() {
  const [prompt, setPrompt] = useState(starterPrompt)
  const [images, setImages] = useState<GeneratedImage[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    const trimmed = prompt.trim()
    if (!trimmed) {
      setError('Please enter a prompt to generate an image.')
      return
    }

    setIsGenerating(true)
    setError(null)

    try {
      const response = await agentsService.run('creative', trimmed)
      const result = response.result || ''
      const imageUrl = extractImageUrl(result)

      if (!imageUrl) {
        setImages((prev) => [{ id: crypto.randomUUID(), text: result || 'The creative agent did not return an image URL. Try a different prompt or check the image provider configuration.', prompt: trimmed }, ...prev].slice(0, 6))
        setError('The Creative Agent returned text instead of an image URL. Please check the image provider configuration in the backend.')
        return
      }

      setImages((prev) => [{ id: crypto.randomUUID(), url: imageUrl, prompt: trimmed }, ...prev].slice(0, 6))
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to generate the image. Please try again.'
      setError(message)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDownload = (url: string) => {
    const link = document.createElement('a')
    link.href = url
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.download = `nexora-image-${Date.now()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Creative studio"
        title="Image"
        description="Generate, edit, and enhance images with the Creative Agent — then keep everything in one gallery."
      />

      <div className="mb-8 rounded-2xl border border-border bg-surface-2 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the image you want to generate"
            className="flex-1 rounded-xl border border-border bg-transparent px-4 py-3 text-sm text-text placeholder:text-text-faint focus:border-nova/50 focus:outline-none"
          />
          <Button onClick={handleGenerate} disabled={isGenerating} icon={isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}>
            {isGenerating ? 'Generating...' : 'Generate'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-ember/30 bg-ember/10 px-3.5 py-2.5 text-sm text-ember">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-border bg-surface-2 p-8 text-center text-sm text-text-faint">
            Generate an image to populate your gallery.
          </div>
        ) : (
          images.map((image) => (
            <div key={image.id} className="group relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface-2">
              {image.url ? (
                <img src={image.url} alt={image.prompt} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
              ) : (
                <div className="flex h-full items-center justify-center bg-gradient-to-br from-surface-2 via-surface to-surface-2 p-5 text-center text-sm text-text-muted">
                  {image.text}
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100">
                <div className="absolute bottom-3 right-3 flex gap-2">
                  <button
                    type="button"
                    className="rounded-lg bg-surface/90 p-2 text-text hover:text-nova transition-colors"
                    aria-label="Regenerate"
                    onClick={() => setPrompt(image.prompt)}
                  >
                    <RefreshCw size={14} />
                  </button>
                  {image.url && (
                    <button
                      type="button"
                      className="rounded-lg bg-surface/90 p-2 text-text hover:text-nova transition-colors"
                      aria-label="Download"
                      onClick={() => handleDownload(image.url!)}
                    >
                      <Download size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
