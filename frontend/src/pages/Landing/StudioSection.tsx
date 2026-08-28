import { FileText, Search, Code2, ImageIcon, Mic, Clapperboard } from 'lucide-react'
import { Eyebrow } from '@/components/ui/Card'

const modules = [
  { icon: FileText, title: 'Documents', text: 'Chat with PDFs, DOCX, CSV & XLSX. Summaries, Q&A, and comparisons grounded in your files.' },
  { icon: Search, title: 'Research', text: 'A question in, a sourced report out — comparison, recommendation, and citations included.' },
  { icon: Code2, title: 'Coding', text: 'Generate, debug, refactor and test code, with docs and git assistance built in.' },
  { icon: ImageIcon, title: 'Image', text: 'Text-to-image, editing, background removal, and enhancement in one gallery.' },
  { icon: Mic, title: 'Audio', text: 'Transcription, speech synthesis, meeting notes and audio summaries.' },
  { icon: Clapperboard, title: 'Video', text: 'Text-to-video, subtitles and summaries — credit-based, in early access.', beta: true },
]

export default function StudioSection() {
  return (
    <section id="workflows" className="border-t border-border-soft py-20 md:py-28 bg-ink">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="max-w-2xl">
          <Eyebrow>One workspace, every format</Eyebrow>
          <h2 className="mt-4 font-display text-3xl md:text-4xl font-semibold tracking-tight text-text">
            Six studios. No switching tabs.
          </h2>
          <p className="mt-4 text-text-muted leading-relaxed">
            Every format of work lives inside Nexora, connected to the same memory and
            the same orchestrator — so context carries over automatically.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <div key={m.title} className="relative rounded-2xl border border-border bg-surface/50 p-6 hover:border-signal/40 transition-colors">
              {m.beta && (
                <span className="absolute right-5 top-5 rounded-full bg-signal-soft px-2 py-0.5 text-[0.65rem] font-medium text-signal">
                  Early access
                </span>
              )}
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-signal">
                <m.icon size={19} />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-text">{m.title}</h3>
              <p className="mt-2 text-sm text-text-faint leading-relaxed">{m.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
