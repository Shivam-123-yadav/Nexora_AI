import { useEffect, useMemo, useState } from 'react'
import { Archive, MoreHorizontal, PencilLine, Pin, Plus, Search, Share2, Sparkles, Trash2, X } from 'lucide-react'
import { clsx } from 'clsx'
import type { ChatThread } from '@/types'

type ThreadListProps = {
  threads: ChatThread[]
  activeId: string | null
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onRename?: (id: string, title: string) => void
  onTogglePin?: (id: string) => void
  onToggleArchive?: (id: string) => void
  onShare?: (id: string) => void
  loading?: boolean
  onNewThread?: () => void
}

type Group = { label: string; items: ChatThread[] }

function dayKey(value: string) {
  const date = new Date(value)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return 'Earlier'
}

function highlight(text: string, query: string) {
  if (!query.trim()) return text
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'))
  return parts.map((part, index) => part.toLowerCase() === query.toLowerCase() ? <mark key={index} className="rounded bg-nova/30 text-text">{part}</mark> : part)
}

export default function ThreadList({ threads, activeId, onSelect, onDelete, onRename, onTogglePin, onToggleArchive, onShare, loading, onNewThread }: ThreadListProps) {
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [chatSearch, setChatSearch] = useState('')
  const [renameId, setRenameId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [archivedOpen, setArchivedOpen] = useState(true)

  useEffect(() => {
    const closeMenu = () => setContextMenu(null)
    document.addEventListener('click', closeMenu)
    return () => document.removeEventListener('click', closeMenu)
  }, [])

  const filteredThreads = useMemo(() => {
    const query = chatSearch.trim().toLowerCase()
    return threads.filter((thread) => !query || thread.title.toLowerCase().includes(query) || (thread.preview ?? '').toLowerCase().includes(query))
  }, [threads, chatSearch])

  const groups = useMemo<Group[]>(() => {
    const pinned = filteredThreads.filter((thread) => thread.pinned && !thread.archived)
    const regular = filteredThreads.filter((thread) => !thread.pinned && !thread.archived)
    const archived = filteredThreads.filter((thread) => thread.archived)
    return [{ label: 'Pinned', items: pinned }, ...(['Today', 'Yesterday', 'Earlier'] as const).map((label) => ({ label, items: regular.filter((thread) => dayKey(thread.updatedAt) === label) })), { label: 'Archived', items: archived }]
  }, [filteredThreads])

  const beginRename = (id: string) => {
    const thread = threads.find((item) => item.id === id)
    setRenameId(id); setRenameValue(thread?.title ?? 'New mission'); setContextMenu(null)
  }
  const saveRename = () => {
    if (!renameId) return
    const value = renameValue.trim()
    if (value) onRename?.(renameId, value)
    setRenameId(null); setRenameValue('')
  }
  const closeActions = () => setContextMenu(null)

  return <div className="relative flex w-full shrink-0 flex-col border-r border-border bg-ink lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-72 lg:shrink-0">
    <div className="border-b border-border bg-[linear-gradient(135deg,#141923,#11131d)] p-3"><div className="mb-3 flex items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-nova-soft text-nova"><Sparkles size={14} /></span><div><p className="text-sm font-medium text-text">Conversation Navigator</p><p className="text-[0.62rem] font-mono uppercase tracking-[0.12em] text-text-faint">Mission history</p></div></div>{onNewThread && <button type="button" onClick={onNewThread} className="inline-flex items-center gap-1.5 rounded-lg border border-nova/30 bg-nova-soft px-2.5 py-1.5 text-[0.68rem] font-medium text-nova transition-colors hover:bg-nova/20" aria-label="Start a new mission"><Plus size={12} /> New mission</button>}</div><div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text-faint focus-within:border-nova/60"><Search size={14} /><input type="search" value={chatSearch} onChange={(event) => setChatSearch(event.target.value)} placeholder="Search missions" aria-label="Search conversations" className="w-full bg-transparent text-sm text-text outline-none placeholder:text-text-faint" />{chatSearch && <button type="button" onClick={() => setChatSearch('')} className="rounded p-0.5 hover:bg-white/10 hover:text-text" aria-label="Clear conversation search"><X size={13} /></button>}</div></div>
    <div className="flex max-w-full flex-1 overflow-x-auto p-2 lg:block">{loading ? <SkeletonList /> : filteredThreads.length === 0 ? <div className="px-3 py-8 text-center"><Sparkles size={21} className="mx-auto text-text-faint" /><p className="mt-3 text-xs text-text-muted">{chatSearch ? 'No conversations match your search.' : 'Your next mission starts here.'}</p>{!chatSearch && onNewThread && <button type="button" onClick={onNewThread} className="mt-3 text-xs text-nova hover:text-white">Start a new mission <Plus size={12} className="ml-1 inline" /></button>}</div> : groups.map((group) => group.items.length > 0 && <ConversationGroup key={group.label} label={group.label} items={group.items} activeId={activeId} query={chatSearch} renameId={renameId} renameValue={renameValue} setRenameValue={setRenameValue} onSelect={onSelect} onRenameSave={saveRename} onRenameCancel={() => { setRenameId(null); setRenameValue('') }} onOpenActions={(id, event) => { event.stopPropagation(); setContextMenu({ id, x: event.clientX, y: event.clientY }) }} onContext={(id, event) => { event.preventDefault(); setContextMenu({ id, x: event.clientX, y: event.clientY }) }} />)}</div>
    {groups.find((group) => group.label === 'Archived')?.items.length ? <button type="button" onClick={() => setArchivedOpen((value) => !value)} className="hidden" aria-hidden="true">{archivedOpen ? 'Hide' : 'Show'}</button> : null}
    {contextMenu && <ConversationActions id={contextMenu.id} threads={threads} x={contextMenu.x} y={contextMenu.y} onClose={closeActions} onSelect={onSelect} onShare={onShare} onRename={beginRename} onTogglePin={onTogglePin} onToggleArchive={onToggleArchive} onDelete={onDelete} />}
  </div>
}

function ConversationGroup({ label, items, activeId, query, renameId, renameValue, setRenameValue, onSelect, onRenameSave, onRenameCancel, onOpenActions, onContext }: { label: string; items: ChatThread[]; activeId: string | null; query: string; renameId: string | null; renameValue: string; setRenameValue: (value: string) => void; onSelect: (id: string) => void; onRenameSave: () => void; onRenameCancel: () => void; onOpenActions: (id: string, event: React.MouseEvent<HTMLButtonElement>) => void; onContext: (id: string, event: React.MouseEvent<HTMLButtonElement>) => void }) {
  return <div className="mb-3"><p className="px-3 pb-1.5 text-[0.62rem] font-mono uppercase tracking-[0.14em] text-text-faint">{label}</p>{items.map((thread) => <ConversationItem key={thread.id} thread={thread} active={activeId === thread.id} query={query} renaming={renameId === thread.id} renameValue={renameValue} setRenameValue={setRenameValue} onSelect={onSelect} onRenameSave={onRenameSave} onRenameCancel={onRenameCancel} onOpenActions={onOpenActions} onContext={onContext} />)}</div>
}

function ConversationItem({ thread, active, query, renaming, renameValue, setRenameValue, onSelect, onRenameSave, onRenameCancel, onOpenActions, onContext }: { thread: ChatThread; active: boolean; query: string; renaming: boolean; renameValue: string; setRenameValue: (value: string) => void; onSelect: (id: string) => void; onRenameSave: () => void; onRenameCancel: () => void; onOpenActions: (id: string, event: React.MouseEvent<HTMLButtonElement>) => void; onContext: (id: string, event: React.MouseEvent<HTMLButtonElement>) => void }) {
  if (renaming) return <div className="mb-1 rounded-xl border border-nova/40 bg-nova-soft p-2"><input autoFocus value={renameValue} onChange={(event) => setRenameValue(event.target.value)} onBlur={onRenameSave} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); onRenameSave() } if (event.key === 'Escape') onRenameCancel() }} className="w-full bg-transparent text-sm text-text outline-none" aria-label="Rename conversation" /></div>
  return <div className={clsx('group relative mb-1 w-full rounded-xl border px-3 py-2.5 transition-all', active ? 'border-nova/40 bg-nova-soft shadow-[inset_2px_0_0_#7c5cfc]' : 'border-transparent hover:border-white/10 hover:bg-white/5')}><button type="button" onClick={() => onSelect(thread.id)} onContextMenu={(event) => onContext(thread.id, event)} className="w-full pr-6 text-left"><div className="flex items-center gap-1.5"><span className="truncate text-sm text-text">{thread.pinned && <Pin size={11} className="mr-1 inline text-signal" />}{highlight(thread.title, query)}</span><span className="ml-auto shrink-0 text-[0.62rem] text-text-faint">{new Date(thread.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></div><p className="mt-1 truncate text-xs text-text-faint">{highlight(thread.preview || 'No messages yet', query)}</p>{thread.projectId && <span className="mt-2 inline-flex rounded-full border border-white/10 px-1.5 py-0.5 text-[0.58rem] text-text-faint">Project context</span>}</button><button type="button" onClick={(event) => onOpenActions(thread.id, event)} className="absolute right-2 top-2.5 rounded-md p-1 text-text-faint opacity-60 transition-opacity hover:bg-white/10 hover:text-text group-hover:opacity-100 focus:opacity-100" aria-label={`Actions for ${thread.title}`}><MoreHorizontal size={15} /></button></div>
}

function ConversationActions({ id, threads, x, y, onClose, onSelect, onShare, onRename, onTogglePin, onToggleArchive, onDelete }: { id: string; threads: ChatThread[]; x: number; y: number; onClose: () => void; onSelect: (id: string) => void; onShare?: (id: string) => void; onRename: (id: string) => void; onTogglePin?: (id: string) => void; onToggleArchive?: (id: string) => void; onDelete: (id: string) => void }) {
  const thread = threads.find((item) => item.id === id)
  if (!thread) return null
  const action = (callback?: () => void) => { callback?.(); onClose() }
  return <div className="fixed z-50 min-w-48 rounded-xl border border-border bg-surface p-1.5 shadow-2xl" style={{ left: Math.min(x, window.innerWidth - 210), top: Math.min(y, window.innerHeight - 250) }} onClick={(event) => event.stopPropagation()}><button type="button" onClick={() => action(() => onSelect(id))} className="menu-item"><Sparkles size={14} className="text-signal" /> Open</button><button type="button" onClick={() => onRename(id)} className="menu-item"><PencilLine size={14} /> Rename</button><button type="button" onClick={() => action(() => onTogglePin?.(id))} className="menu-item"><Pin size={14} /> {thread.pinned ? 'Unpin' : 'Pin'}</button><button type="button" onClick={() => action(() => onToggleArchive?.(id))} className="menu-item"><Archive size={14} /> {thread.archived ? 'Unarchive' : 'Archive'}</button><button type="button" onClick={() => action(() => onShare?.(id))} className="menu-item"><Share2 size={14} /> Share</button><div className="my-1 h-px bg-border" /><button type="button" onClick={() => action(() => onDelete(id))} className="menu-item text-ember hover:bg-ember/10"><Trash2 size={14} /> Delete</button></div>
}

function SkeletonList() { return <div className="w-full space-y-2 p-1">{[1, 2, 3, 4, 5].map((item) => <div key={item} className="flex animate-pulse gap-2 rounded-xl p-3"><div className="h-7 w-7 rounded-lg bg-white/10" /><div className="flex-1"><div className="h-3 w-3/4 rounded bg-white/10" /><div className="mt-2 h-2.5 w-full rounded bg-white/8" /></div></div>)}</div> }

