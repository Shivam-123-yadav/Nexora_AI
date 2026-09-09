import { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowRight, Bot, Check, CircleAlert, Clock3, GitBranch, Globe2, GripVertical, Layers3,
  Copy, Loader2, Pause, Play, Plus, RotateCcw, Search, Settings2, Square, Trash2,
  Sparkles, UserCheck, X, Zap,
} from 'lucide-react'
import { Badge, Eyebrow } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { agentsService } from '@/services/agents'
import type { AgentDef } from '@/constants/agents'
import { workflowsService, type WorkflowItem, type WorkflowRun, type WorkflowStep } from '@/services/workflows'
import { ApiError } from '@/services/api'

type NodeType = 'trigger' | 'agent' | 'tool' | 'condition' | 'approval' | 'output'
type CanvasNode = WorkflowStep & { id: string; type: NodeType; title: string }
const palette: { type: NodeType; title: string; icon: typeof Zap; detail: string }[] = [
  { type: 'trigger', title: 'Trigger', icon: Zap, detail: 'Manual, schedule, webhook' },
  { type: 'agent', title: 'Agent', icon: Bot, detail: 'Delegate to a specialist' },
  { type: 'tool', title: 'Tool', icon: Globe2, detail: 'Search, code, documents' },
  { type: 'condition', title: 'Condition', icon: GitBranch, detail: 'If / else branch' },
  { type: 'approval', title: 'Human approval', icon: UserCheck, detail: 'Pause for review' },
  { type: 'output', title: 'Output', icon: Layers3, detail: 'Return or save result' },
]
const runStages = ['Queued', 'Running', 'Waiting', 'Completed / Failed']

function makeNode(type: NodeType, agent?: AgentDef): CanvasNode {
  return { id: crypto.randomUUID(), type, title: agent?.name || palette.find((item) => item.type === type)?.title || type, agent_id: agent?.id || '', instruction: agent ? `Give ${agent.name} a clear task...` : '' }
}

function duration(run: WorkflowRun) {
  if (!run.finished_at) return 'In progress'
  const ms = new Date(run.finished_at).getTime() - new Date(run.started_at).getTime()
  return `${Math.max(1, Math.round(ms / 1000))}s`
}

export default function Workflows() {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([])
  const [agents, setAgents] = useState<AgentDef[]>([])
  const [selected, setSelected] = useState<WorkflowItem | null>(null)
  const [nodes, setNodes] = useState<CanvasNode[]>([])
  const [runs, setRuns] = useState<WorkflowRun[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<'recent' | 'name'>('recent')
  const [builderOpen, setBuilderOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [dragging, setDragging] = useState<NodeType | null>(null)

  const load = async () => {
    setLoading(true)
    try { const [workflowList, agentList] = await Promise.all([workflowsService.list(), agentsService.list()]); setWorkflows(workflowList); setAgents(agentList); if (workflowList[0]) openWorkflow(workflowList[0], false) } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not load workflows.') } finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  const openWorkflow = async (workflow: WorkflowItem, fetchRuns = true) => {
    setSelected(workflow); setName(workflow.name); setDescription(workflow.description); setNodes(workflow.steps.map((step) => ({ ...step, id: crypto.randomUUID(), type: 'agent', title: agents.find((agent) => agent.id === step.agent_id)?.name || step.agent_id })))
    if (fetchRuns) { try { setRuns(await workflowsService.runs(workflow.id)) } catch { setRuns([]) } }
  }
  const createWorkflow = () => { setSelected(null); setName('Untitled workflow'); setDescription(''); setNodes([makeNode('trigger'), makeNode('agent'), makeNode('output')]); setRuns([]); setBuilderOpen(true) }
  const saveWorkflow = async () => {
    const steps: WorkflowStep[] = nodes.filter((node) => node.type === 'agent' && node.agent_id).map(({ agent_id, instruction }) => ({ agent_id, instruction }))
    if (!name.trim()) { setError('Give the workflow a name first.'); return }
    setSaving(true); setError(null)
    try {
      const saved = selected ? await workflowsService.update(selected.id, { name: name.trim(), description, steps }) : await workflowsService.create({ name: name.trim(), description, steps, status: 'draft' })
      setWorkflows((current) => selected ? current.map((workflow) => workflow.id === saved.id ? saved : workflow) : [saved, ...current]); setSelected(saved); setBuilderOpen(false); await openWorkflow(saved)
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not save workflow.') } finally { setSaving(false) }
  }
  const runWorkflow = async () => {
    if (!selected) return
    setRunning(true); setError(null)
    try { const run = await workflowsService.run(selected.id); setRuns((current) => [run, ...current]); await pollRun(selected.id, run.id) } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not start workflow.') } finally { setRunning(false) }
  }
  const pollRun = async (workflowId: string, runId: string) => {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 1500))
      const nextRuns = await workflowsService.runs(workflowId); setRuns(nextRuns)
      const current = nextRuns.find((run) => run.id === runId)
      if (current && ['succeeded', 'failed'].includes(current.status)) return
    }
  }
  const deleteWorkflow = async (workflow: WorkflowItem) => { try { await workflowsService.remove(workflow.id); setWorkflows((current) => current.filter((item) => item.id !== workflow.id)); if (selected?.id === workflow.id) { setSelected(null); setNodes([]) } } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not delete workflow.') } }
  const duplicateWorkflow = async (workflow: WorkflowItem) => { try { const copy = await workflowsService.create({ name: `${workflow.name} copy`, description: workflow.description, steps: workflow.steps, status: 'draft' }); setWorkflows((current) => [copy, ...current]) } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not duplicate workflow.') } }
  const addNode = (type: NodeType) => setNodes((current) => [...current, makeNode(type, type === 'agent' ? agents[0] : undefined)])
  const visible = useMemo(() => workflows.filter((workflow) => `${workflow.name} ${workflow.description}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()), [workflows, search, sort])
  const latestRun = runs[0]

  return <div className="min-h-full bg-[radial-gradient(circle_at_15%_0%,#263d55_0%,transparent_30%),radial-gradient(circle_at_90%_15%,#30204d_0%,transparent_28%),linear-gradient(135deg,#090d15_0%,#111722_55%,#0b1719_100%)] px-4 py-5 md:px-8 md:py-8"><div className="mx-auto max-w-[1500px]">
    <header className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between"><div><Eyebrow>Autonomous operating system</Eyebrow><h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white md:text-5xl">Workflow Studio</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">Compose agents, approvals, and decisions into repeatable systems that can run when the work demands it.</p></div><Button icon={<Plus size={16} />} onClick={createWorkflow}>New workflow</Button></header>
    {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember"><CircleAlert size={16} />{error}<button type="button" onClick={() => setError(null)} className="ml-auto"><X size={15} /></button></div>}
    <div className="grid gap-6 xl:grid-cols-[270px_minmax(0,1fr)_320px]">
      <aside className="space-y-5"><section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-mono uppercase tracking-wider text-text-faint">Library</p><h2 className="mt-1 font-display text-lg font-semibold text-white">Your systems</h2></div><span className="text-xs text-text-faint">{workflows.length}</span></div><div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/15 px-3 py-2"><Search size={14} className="text-text-faint" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a workflow" className="w-full bg-transparent text-xs text-white outline-none placeholder:text-text-faint" /></div><select value={sort} onChange={(event) => setSort(event.target.value as 'recent' | 'name')} className="mt-2 w-full rounded-lg border border-white/10 bg-surface-2 px-3 py-2 text-xs text-text-muted outline-none"><option value="recent">Recently updated</option><option value="name">Name</option></select><div className="mt-4 space-y-1">{loading ? <p className="px-2 py-4 text-xs text-text-faint">Loading systems…</p> : visible.map((workflow) => <button type="button" key={workflow.id} onClick={() => void openWorkflow(workflow)} className={`w-full rounded-lg px-3 py-3 text-left transition-colors ${selected?.id === workflow.id ? 'bg-nova/15 text-white' : 'text-text-muted hover:bg-white/5 hover:text-white'}`}><div className="flex items-center justify-between gap-2"><span className="truncate text-sm">{workflow.name}</span><span className={`h-1.5 w-1.5 rounded-full ${workflow.status === 'active' ? 'bg-signal' : 'bg-text-faint'}`} /></div><span className="mt-1 block truncate text-[0.65rem] text-text-faint">{workflow.steps.length} persisted agent steps · {workflow.status}</span></button>)}</div></section><section className="rounded-2xl border border-white/10 bg-white/[.03] p-4"><div className="flex items-center gap-2"><Sparkles size={15} className="text-signal" /><h3 className="text-sm font-medium text-white">Templates</h3></div><div className="mt-3 space-y-2">{['Research → review', 'Document triage', 'Agent handoff'].map((template) => <button type="button" key={template} onClick={createWorkflow} className="flex w-full items-center justify-between rounded-lg border border-white/8 px-3 py-2 text-left text-xs text-text-muted hover:border-nova/40 hover:text-white">{template}<ArrowRight size={13} /></button>)}</div><p className="mt-3 text-[0.65rem] leading-4 text-text-faint">Templates start a blank draft. No prebuilt execution is implied.</p></section></aside>
      <main className="min-w-0"><section className="overflow-hidden rounded-2xl border border-white/10 bg-[#141923]/90 shadow-2xl"><div className="flex flex-col gap-4 border-b border-white/10 p-4 md:flex-row md:items-center md:justify-between md:p-5"><div><p className="text-xs font-mono uppercase tracking-wider text-text-faint">Canvas / {selected ? selected.name : 'New system'}</p><h2 className="mt-1 font-display text-xl font-semibold text-white">{selected?.name || 'Compose a workflow'}</h2></div><div className="flex flex-wrap gap-2"><Button variant="secondary" size="sm" onClick={() => setBuilderOpen(true)} disabled={!selected && !nodes.length} icon={<Settings2 size={14} />}>Edit</Button><Button size="sm" onClick={() => void runWorkflow()} disabled={!selected || running || !selected.steps.length} icon={running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}>{running ? 'Running…' : 'Run workflow'}</Button>{selected && <><button type="button" onClick={() => void duplicateWorkflow(selected)} className="rounded-lg border border-white/10 p-2 text-text-faint hover:border-nova/40 hover:text-white" aria-label="Duplicate workflow"><CopyIcon /></button><button type="button" onClick={() => void deleteWorkflow(selected)} className="rounded-lg border border-white/10 p-2 text-text-faint hover:border-ember/40 hover:text-ember" aria-label="Delete workflow"><Trash2 size={14} /></button></>}</div></div><div className="relative min-h-[590px] overflow-auto bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:34px_34px] p-5 md:p-8" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (dragging) { addNode(dragging); setDragging(null) } }}><div className="mb-5 flex items-center gap-2 text-xs text-text-faint"><GripVertical size={14} /> Drag nodes from the palette or use the quick-add controls. Saved execution currently persists agent steps only.</div>{nodes.length ? <div className="mx-auto flex max-w-xl flex-col items-stretch gap-0">{nodes.map((node, index) => <div key={node.id} className="flex flex-col items-center"><WorkflowNode node={node} index={index} agents={agents} setNodes={setNodes} /><div className="h-10 w-px bg-gradient-to-b from-nova/70 to-signal/40" /></div>)}<div className="rounded-xl border border-dashed border-white/15 p-4 text-center text-xs text-text-faint">Drop the next node here</div></div> : <div className="flex min-h-[390px] flex-col items-center justify-center text-center"><GitBranch size={32} className="text-text-faint" /><p className="mt-4 text-sm text-text-muted">Your workflow canvas is empty</p><p className="mt-1 max-w-sm text-xs leading-5 text-text-faint">Add a trigger and specialist agent from the palette to begin composing.</p></div>}</div></section><div className="mt-4 flex flex-wrap gap-2">{palette.map(({ type, title, icon: Icon }) => <button type="button" key={type} draggable onDragStart={() => setDragging(type)} onDragEnd={() => setDragging(null)} onClick={() => addNode(type)} className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.035] px-3 py-2 text-xs text-text-muted hover:border-nova/50 hover:text-white"><Icon size={14} />{title}<Plus size={12} className="text-text-faint" /></button>)}</div></main>
      <aside className="space-y-5"><ExecutionPanel run={latestRun} running={running} /><RunHistory runs={runs} onRetry={() => selected && void runWorkflow()} /><section className="rounded-2xl border border-white/10 bg-white/[.03] p-4"><div className="flex items-center gap-2"><FolderIcon /><h3 className="text-sm font-medium text-white">Project storage</h3></div><p className="mt-2 text-xs leading-5 text-text-faint">Project relationships are not part of the current workflow API. This integration point is ready for the backend field.</p><Button variant="secondary" size="sm" className="mt-3 w-full" disabled>Save inside Project</Button></section></aside>
    </div>
    {builderOpen && <BuilderModal name={name} description={description} setName={setName} setDescription={setDescription} nodes={nodes} setNodes={setNodes} agents={agents} onClose={() => setBuilderOpen(false)} onSave={() => void saveWorkflow()} saving={saving} />}
  </div></div>
}

function WorkflowNode({ node, index, agents, setNodes }: { node: CanvasNode; index: number; agents: AgentDef[]; setNodes: React.Dispatch<React.SetStateAction<CanvasNode[]>> }) {
  const item = palette.find((entry) => entry.type === node.type)
  const Icon = item?.icon || Bot
  const agent = agents.find((candidate) => candidate.id === node.agent_id)
  return <div className={`w-full rounded-xl border p-4 shadow-xl ${node.type === 'agent' ? 'border-nova/40 bg-nova/10' : 'border-white/10 bg-[#1a202c]'}`}><div className="flex items-start gap-3"><div className="rounded-lg bg-white/10 p-2 text-signal"><Icon size={16} /></div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="text-xs font-mono uppercase tracking-wider text-text-faint">Step {String(index + 1).padStart(2, '0')} · {node.type}</p><button type="button" onClick={() => setNodes((current) => current.filter((candidate) => candidate.id !== node.id))} className="text-text-faint hover:text-ember" aria-label="Remove node"><X size={14} /></button></div><h3 className="mt-1 text-sm font-medium text-white">{node.title}</h3>{node.type === 'agent' && <><select value={node.agent_id} onChange={(event) => setNodes((current) => current.map((candidate) => candidate.id === node.id ? { ...candidate, agent_id: event.target.value, title: agents.find((candidateAgent) => candidateAgent.id === event.target.value)?.name || 'Agent' } : candidate))} className="mt-3 w-full rounded-lg border border-white/10 bg-surface-2 px-3 py-2 text-xs text-text-muted outline-none"><option value="">Choose an agent</option>{agents.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}</select><textarea value={node.instruction} onChange={(event) => setNodes((current) => current.map((candidate) => candidate.id === node.id ? { ...candidate, instruction: event.target.value } : candidate))} rows={2} placeholder={`Instruction for ${agent?.name || 'this agent'}`} className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 p-2 text-xs text-white outline-none placeholder:text-text-faint" /></>}{node.type !== 'agent' && <p className="mt-2 text-xs leading-5 text-text-faint">Visual node ready. Persistence and execution support are not exposed by the current API.</p>}</div></div></div>
}

function BuilderModal({ name, description, setName, setDescription, nodes, setNodes, agents, onClose, onSave, saving }: { name: string; description: string; setName: (value: string) => void; setDescription: (value: string) => void; nodes: CanvasNode[]; setNodes: React.Dispatch<React.SetStateAction<CanvasNode[]>>; agents: AgentDef[]; onClose: () => void; onSave: () => void; saving: boolean }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"><div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111722] shadow-2xl"><div className="flex items-center justify-between border-b border-white/10 p-5"><div><Eyebrow>Workflow configuration</Eyebrow><h2 className="mt-1 font-display text-2xl font-semibold text-white">Name your system</h2></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-text-faint hover:bg-white/10 hover:text-white"><X size={18} /></button></div><div className="space-y-5 p-5 md:p-7"><label className="block text-xs text-text-faint">Workflow name<input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none focus:border-nova/60" /></label><label className="block text-xs text-text-faint">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none focus:border-nova/60" /></label><div><p className="text-xs text-text-faint">Persisted agent steps</p><div className="mt-2 space-y-2">{nodes.filter((node) => node.type === 'agent').map((node) => <div key={node.id} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[.03] p-3"><Bot size={15} className="text-nova" /><select value={node.agent_id} onChange={(event) => setNodes((current) => current.map((candidate) => candidate.id === node.id ? { ...candidate, agent_id: event.target.value } : candidate))} className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none"><option value="">Choose an agent</option>{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}</select><button type="button" onClick={() => setNodes((current) => current.filter((candidate) => candidate.id !== node.id))} className="text-text-faint hover:text-ember"><Trash2 size={14} /></button></div>)}</div></div><p className="rounded-lg border border-ember/20 bg-ember/5 p-3 text-xs leading-5 text-text-faint">The current backend persists only ordered agent steps. Tool, condition, approval, trigger, and output nodes remain visual integration points.</p><div className="flex justify-end gap-2 border-t border-white/10 pt-4"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={onSave} disabled={saving} icon={saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}>{saving ? 'Saving…' : 'Save workflow'}</Button></div></div></div></div>
}

function ExecutionPanel({ run, running }: { run?: WorkflowRun; running: boolean }) {
  const status = run?.status
  const activeIndex = status === 'queued' ? 0 : status === 'running' ? 1 : status === 'succeeded' ? 3 : status === 'failed' ? 3 : -1
  return <section className="rounded-2xl border border-white/10 bg-[#141923]/90 p-4"><div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2"><Activity size={15} className="text-signal" /><h2 className="text-sm font-medium text-white">Execution control</h2></div><Badge tone={running ? 'signal' : status === 'failed' ? 'ember' : 'default'}>{running ? 'Live' : status || 'Idle'}</Badge></div><div className="space-y-2">{runStages.map((stage, index) => <div key={stage} className="flex items-center gap-2 rounded-lg border border-white/8 px-3 py-2"><span className={`h-2 w-2 rounded-full ${index === activeIndex ? 'animate-pulse bg-signal' : index < activeIndex ? 'bg-signal/50' : 'bg-white/15'}`} /><span className="text-xs text-text-muted">{stage}</span>{index === activeIndex && <Loader2 size={12} className="ml-auto animate-spin text-signal" />}</div>)}</div><div className="mt-4 grid grid-cols-3 gap-2"><Button variant="secondary" size="sm" disabled={!run} icon={<Pause size={13} />}>Pause</Button><Button variant="secondary" size="sm" disabled={!run} icon={<Square size={12} />}>Stop</Button><Button variant="secondary" size="sm" disabled icon={<RotateCcw size={13} />}>Resume</Button></div><p className="mt-3 text-[0.65rem] leading-4 text-text-faint">Only run start and backend status polling are currently available.</p></section>
}

function RunHistory({ runs, onRetry }: { runs: WorkflowRun[]; onRetry: () => void }) {
  return <section className="rounded-2xl border border-white/10 bg-white/[.03] p-4"><div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2"><Clock3 size={15} className="text-nova" /><h2 className="text-sm font-medium text-white">Run history</h2></div><span className="text-xs text-text-faint">{runs.length}</span></div>{runs.length ? <div className="space-y-2">{runs.slice(0, 5).map((run) => <div key={run.id} className="rounded-lg border border-white/8 p-3"><div className="flex items-center justify-between"><Badge tone={run.status === 'succeeded' ? 'signal' : run.status === 'failed' ? 'ember' : 'default'}>{run.status}</Badge><span className="text-[0.65rem] text-text-faint">{duration(run)}</span></div><p className="mt-2 text-[0.65rem] text-text-faint">{new Date(run.started_at).toLocaleString('en-IN')}</p>{run.status === 'failed' && <button type="button" onClick={onRetry} className="mt-2 text-xs text-nova hover:text-white">Retry run</button>}</div>)}</div> : <p className="text-xs leading-5 text-text-faint">No backend runs yet.</p>}</section>
}

function FolderIcon() { return <Layers3 size={16} className="text-signal" /> }

function CopyIcon() { return <Copy size={14} /> }

