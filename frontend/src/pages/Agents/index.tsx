import { useEffect, useState } from 'react'
import { Plus, Settings2 } from 'lucide-react'
import PageHeader from '@/components/common/PageHeader'
import { Card, Badge } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { agentsService } from '@/services/agents'
import { ApiError } from '@/services/api'
import type { AgentDef } from '@/constants/agents'

const toneMap = { nova: 'nova', signal: 'signal', ember: 'ember' } as const

export default function Agents() {
  const [agents, setAgents] = useState<AgentDef[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', role: '', description: '', skills: '' })
  const [creating, setCreating] = useState(false)

  const loadAgents = async () => {
    setLoading(true)
    try {
      setAgents(await agentsService.list())
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load agents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAgents()
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    setError(null)
    try {
      const created = await agentsService.create({
        name: form.name,
        role: form.role,
        description: form.description,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        color: 'nova',
      })
      setAgents((prev) => [...prev, created])
      setShowForm(false)
      setForm({ name: '', role: '', description: '', skills: '' })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create that agent.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 md:px-8 py-8">
      <PageHeader
        eyebrow="Agent builder"
        title="Agents"
        description="Your built-in specialists, plus any custom agents you've configured with their own goals and tools."
        action={<Button icon={<Plus size={16} />} onClick={() => setShowForm((s) => !s)}>Build an agent</Button>}
      />

      {error && <p className="mb-4 text-sm text-ember">{error}</p>}

      {showForm && (
        <Card className="p-5 mb-6">
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleCreate}>
            <input
              required
              placeholder="Agent name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-nova/60"
            />
            <input
              required
              placeholder="Role (e.g. Drafts contracts)"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-nova/60"
            />
            <textarea
              required
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="sm:col-span-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-nova/60"
              rows={2}
            />
            <input
              placeholder="Skills, comma separated"
              value={form.skills}
              onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
              className="sm:col-span-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-nova/60"
            />
            <div className="sm:col-span-2 flex gap-2">
              <Button type="submit" size="sm" disabled={creating}>{creating ? 'Creating…' : 'Create agent'}</Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading && <p className="text-sm text-text-faint">Loading agents…</p>}
        {agents.map((a) => (
          <Card key={a.id} className="p-5 hover:border-nova/40 transition-colors">
            <div className="flex items-start justify-between">
              <Badge tone={toneMap[a.color]}>{a.role}</Badge>
              <button className="text-text-faint hover:text-text transition-colors" aria-label={`Configure ${a.name}`}>
                <Settings2 size={15} />
              </button>
            </div>
            <h3 className="mt-3.5 font-display text-base font-semibold text-text">{a.name}</h3>
            <p className="mt-2 text-sm text-text-faint leading-relaxed">{a.description}</p>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {a.skills.map((s) => (
                <li key={s} className="rounded-md bg-surface-2 px-2 py-1 text-[0.68rem] text-text-muted">
                  {s}
                </li>
              ))}
            </ul>
          </Card>
        ))}

        <button
          onClick={() => setShowForm(true)}
          className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border p-5 min-h-[220px] text-text-faint hover:border-nova/40 hover:text-nova transition-colors"
        >
          <Plus size={22} />
          <span className="text-sm">Build a custom agent</span>
        </button>
      </div>
    </div>
  )
}
