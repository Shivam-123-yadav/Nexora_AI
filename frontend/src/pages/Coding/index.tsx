import { useMemo, useState } from 'react'
import { Play, GitBranch, Sparkles, Code2, CheckCircle2, AlertCircle, ChevronDown } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { codingService } from '@/services/coding'
import { ApiError } from '@/services/api'

type Language =
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'java'
  | 'cpp'
  | 'go'
  | 'rust'
  | 'php'
  | 'ruby'
  | 'sql'

const languageOptions: Array<{ value: Language; label: string; extension: string }> = [
  { value: 'python', label: 'Python', extension: 'py' },
  { value: 'javascript', label: 'JavaScript', extension: 'js' },
  { value: 'typescript', label: 'TypeScript', extension: 'ts' },
  { value: 'java', label: 'Java', extension: 'java' },
  { value: 'cpp', label: 'C++', extension: 'cpp' },
  { value: 'go', label: 'Go', extension: 'go' },
  { value: 'rust', label: 'Rust', extension: 'rs' },
  { value: 'php', label: 'PHP', extension: 'php' },
  { value: 'ruby', label: 'Ruby', extension: 'rb' },
  { value: 'sql', label: 'SQL', extension: 'sql' },
]

const starterPrompt = 'Build a Python helper that calculates credit cost for research and coding tasks.'
const starterCode = `# Click "Generate Code" to create code from your prompt`
const starterReview = 'Your code review will appear here after clicking "Review Code"'

const suggestions = [
  'Add unit tests for negative token values',
  'Extract the cost map into a constants file',
  'Add retry logic for API-heavy functions',
]

export default function Coding() {
  const [prompt, setPrompt] = useState(starterPrompt)
  const [language, setLanguage] = useState<Language>('python')
  const [code, setCode] = useState(starterCode)
  const [review, setReview] = useState(starterReview)
  const [executionResult, setExecutionResult] = useState('Click "Run Preview" to execute your code')
  const [isRunning, setIsRunning] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isReviewing, setIsReviewing] = useState(false)
  const [repoConnected, setRepoConnected] = useState(false)
  const [lastAction, setLastAction] = useState('Ready to generate')
  const [error, setError] = useState<string | null>(null)
  const selectedLanguage = languageOptions.find((option) => option.value === language) ?? languageOptions[0]

  const explanation = useMemo(
    () =>
      'The coding workflow is now active: generate code from a prompt using AI, review it, and preview how the function behaves.',
    [],
  )

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt')
      return
    }

    setIsGenerating(true)
    setError(null)
    setLastAction('Generating code...')

    try {
      const result = await codingService.generate(prompt, language)
      const generatedCode = result.result || 'Unable to generate code. Please try again.'
      setCode(generatedCode)
      setLastAction('Code generated successfully')
      setExecutionResult('Execution preview: code generated and ready for review')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to generate code. Please try again.'
      setError(message)
      setLastAction('Generation failed')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleReview = async () => {
    if (!code.trim()) {
      setError('Generate code first before reviewing')
      return
    }

    setIsReviewing(true)
    setError(null)
    setLastAction('Reviewing code...')

    try {
      const result = await codingService.review(code, language)
      const reviewText = result.result || 'Unable to generate review. Please try again.'
      setReview(reviewText)
      setLastAction('Code review completed')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to review code. Please try again.'
      setError(message)
      setLastAction('Review failed')
    } finally {
      setIsReviewing(false)
    }
  }

  const handleRun = async () => {
    if (!code.trim()) {
      setError('Generate code first before running')
      return
    }

    setIsRunning(true)
    setLastAction('Running code...')
    setError(null)

    try {
      const result = await codingService.execute(code, language)
      if (result.error) {
        setError(result.error)
        setExecutionResult(`Error: ${result.error}`)
        setLastAction('Execution failed')
      } else {
        setExecutionResult(result.output || '(code executed with no output)')
        setLastAction('Execution completed successfully')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Execution failed'
      setError(message)
      setExecutionResult(`Error: ${message}`)
      setLastAction('Execution error')
    } finally {
      setIsRunning(false)
    }
  }

  const handleSuggestion = (suggestion: string) => {
    setPrompt((prev) => prev || 'Build a utility function with validation and tests.')
    setLastAction(suggestion)
  }

  const handleRepoToggle = () => {
    setRepoConnected((prev) => {
      const next = !prev
      setLastAction(next ? 'Repository connected successfully' : 'Repository disconnected')
      return next
    })
  }

  return (
    <div className="mx-auto max-w-6xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Coding workspace"
        title="Coding"
        description="Generate, review, and preview code from a prompt using a working local workflow."
        action={
          <Button
            variant={repoConnected ? 'primary' : 'secondary'}
            icon={<GitBranch size={16} />}
            onClick={handleRepoToggle}
            aria-pressed={repoConnected}
          >
            {repoConnected ? 'Repository linked' : 'Connect repository'}
          </Button>
        }
      />

      <div className="mb-6 rounded-2xl border border-border bg-surface-2 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex-1">
            <label className="mb-2 block text-xs uppercase tracking-[0.12em] text-text-faint">Task prompt</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              className="w-full rounded-xl border border-border bg-transparent p-3 text-sm text-text placeholder:text-text-faint focus:border-nova focus:outline-none"
            />
          </div>
          <div className="w-full md:w-52">
            <label className="mb-2 block text-xs uppercase tracking-[0.12em] text-text-faint">Language</label>
            <div className="relative">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="h-12 w-full appearance-none rounded-xl border border-border bg-surface px-3.5 pr-10 text-sm font-medium text-text shadow-[0_8px_24px_-18px_rgba(0,0,0,0.8)] transition-colors hover:border-nova/50 focus:border-nova focus:outline-none focus:ring-2 focus:ring-nova/20"
              >
                {languageOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-nova"
              />
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-[0.68rem] text-text-faint">
              <span>{selectedLanguage.label}</span>
              <span className="font-mono uppercase text-signal">.{selectedLanguage.extension}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-ember/30 bg-ember/10 px-3.5 py-2.5 text-sm text-ember">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={handleGenerate}
            icon={<Code2 size={14} />}
            disabled={isGenerating || !prompt.trim()}
          >
            {isGenerating ? 'Generating...' : 'Generate Code'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleReview}
            disabled={isReviewing || !code.trim()}
          >
            {isReviewing ? 'Reviewing...' : 'Review Code'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleRun}
            disabled={isRunning || !code.trim()}
            icon={<Play size={14} />}
          >
            {isRunning ? 'Running...' : 'Run Preview'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="font-mono text-xs text-text-faint">generated.{selectedLanguage.extension}</span>
            <Badge tone="signal">{repoConnected ? 'Repo linked' : 'Local workspace'}</Badge>
          </div>
          <pre className="p-5 overflow-x-auto text-[0.8rem] leading-relaxed font-mono text-[#c9c8d9]">
            <code>{code}</code>
          </pre>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={14} className="text-nova" />
              <h3 className="font-display text-sm font-semibold text-text">Coding Agent suggests</h3>
            </div>
            <div className="space-y-2.5">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSuggestion(s)}
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-left text-xs text-text-muted hover:border-nova/40 transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-display text-sm font-semibold text-text mb-3">Agent feedback</h3>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-sm text-text-muted">{lastAction}</p>
              <CheckCircle2 size={16} className="text-signal" />
            </div>
            <p className="mt-3 text-xs text-text-faint leading-relaxed whitespace-pre-wrap">{review}</p>
            <div className="mt-4 rounded-lg border border-border bg-surface-1 p-3">
              <p className="text-[11px] uppercase tracking-[0.12em] text-text-faint mb-2">Execution output</p>
              <pre className="text-sm text-text-muted font-mono whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                {executionResult}
              </pre>
            </div>
            <p className="mt-3 text-xs text-text-faint leading-relaxed">{explanation}</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
