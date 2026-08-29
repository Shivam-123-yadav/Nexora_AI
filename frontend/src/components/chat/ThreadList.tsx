import { useEffect, useState } from 'react'
import { Search, Pin, Trash2, Plus, Share2, PencilLine, Archive } from 'lucide-react'
import { clsx } from 'clsx'
import type { ChatThread } from '@/types'

export default function ThreadList({
  threads,
  activeId,
  onSelect,
  onDelete,
  onRename,
  onTogglePin,
  onToggleArchive,
  onShare,
  loading,
  onNewThread,
}: {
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
}) {
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [chatSearch, setChatSearch] = useState('')
  const [renameId, setRenameId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')

  useEffect(() => {
    const closeMenu = () => setContextMenu(null)
    document.addEventListener('click', closeMenu)
    return () => document.removeEventListener('click', closeMenu)
  }, [])

  const filteredThreads = threads.filter((thread) => {
    if (thread.archived) return false

    const query = chatSearch.trim().toLowerCase()
    if (!query) return true
    return (
      thread.title.toLowerCase().includes(query) ||
      (thread.preview ?? '').toLowerCase().includes(query)
    )
  })

  const beginRename = (id: string) => {
    const thread = threads.find((item) => item.id === id)
    setRenameId(id)
    setRenameValue(thread?.title ?? 'New chat')
    setContextMenu(null)
  }

  const saveRename = () => {
    if (!renameId) return

    const trimmed = renameValue.trim()
    if (trimmed) {
      onRename?.(renameId, trimmed)
    }

    setRenameId(null)
    setRenameValue('')
  }

  const cancelRename = () => {
    setRenameId(null)
    setRenameValue('')
  }

  return (
    <div className="flex w-full shrink-0 flex-col border-r border-border bg-ink lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-72 lg:shrink-0 relative">
      <div className="border-b border-border p-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-text">
            <span className="h-2.5 w-2.5 rounded-full bg-signal" />
            Chat history
          </div>
          {onNewThread && (
            <button
              type="button"
              onClick={onNewThread}
              className="inline-flex items-center gap-1.5 rounded-lg border border-nova/30 bg-nova-soft px-2 py-1.5 text-[0.68rem] font-medium text-nova hover:bg-nova/10 transition-colors"
            >
              <Plus size={12} />
              New chat
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-faint">
          <Search size={14} />
          <input
            type="search"
            value={chatSearch}
            onChange={(event) => setChatSearch(event.target.value)}
            placeholder="Search chats…"
            aria-label="Search chats"
            className="w-full border-0 bg-transparent text-sm text-text placeholder:text-text-faint focus:outline-none"
          />
        </div>
      </div>
      <div className="flex max-w-full flex-1 overflow-x-auto p-2 lg:overflow-y-auto lg:block">
        {loading && <p className="px-3 py-4 text-xs text-text-faint">Loading chats…</p>}
        {!loading && filteredThreads.length === 0 && (
          <p className="px-3 py-4 text-xs text-text-faint">
            {chatSearch ? 'No chats match your search.' : 'No chats yet. Send a message to start one.'}
          </p>
        )}
        {filteredThreads.map((t) => {
          const isRenaming = renameId === t.id

          return isRenaming ? (
            <div
              key={t.id}
              className="mb-1 w-full rounded-xl border border-nova/30 bg-nova-soft px-2 py-2"
            >
              <input
                autoFocus
                value={renameValue}
                onChange={(event) => setRenameValue(event.target.value)}
                onBlur={saveRename}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    saveRename()
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault()
                    cancelRename()
                  }
                }}
                className="w-full border-0 bg-transparent text-sm font-medium text-text outline-none placeholder:text-text-faint"
              />
            </div>
          ) : (
            <button
              key={t.id}
              onClick={() => onSelect(t.id)}
              onContextMenu={(event) => {
                event.preventDefault()
                setContextMenu({ id: t.id, x: event.clientX, y: event.clientY })
              }}
              className={clsx(
                'w-full shrink-0 text-left rounded-xl px-3 py-2.5 mb-1 transition-colors',
                activeId === t.id ? 'bg-nova-soft border border-nova/30' : 'hover:bg-white/5 border border-transparent',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-text truncate flex items-center gap-1.5">
                  {t.pinned && <Pin size={11} className="text-signal shrink-0" />}
                  {t.title}
                </span>
                <span className="text-[0.65rem] text-text-faint shrink-0">
                  {new Date(t.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </span>
              </div>
              <p className="text-xs text-text-faint truncate mt-0.5">{t.preview}</p>
            </button>
          )
        })}
      </div>
      {contextMenu && (
        <div
          className="fixed z-50 min-w-48 rounded-xl border border-border bg-surface p-1.5 shadow-2xl"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-text hover:bg-white/5"
            onClick={() => {
              onShare?.(contextMenu.id)
              setContextMenu(null)
            }}
          >
            <Share2 size={14} className="text-nova" /> Share
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-text hover:bg-white/5"
            onClick={() => {
              beginRename(contextMenu.id)
            }}
          >
            <PencilLine size={14} className="text-text-faint" /> Rename
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-text hover:bg-white/5"
            onClick={() => {
              onTogglePin?.(contextMenu.id)
              setContextMenu(null)
            }}
          >
            <Pin size={14} className="text-signal" />
            {threads.find((item) => item.id === contextMenu.id)?.pinned ? 'Unpin chat' : 'Pin chat'}
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-text hover:bg-white/5"
            onClick={() => {
              onToggleArchive?.(contextMenu.id)
              setContextMenu(null)
            }}
          >
            <Archive size={14} className="text-text-faint" /> Archive
          </button>
          <div className="my-1 h-px bg-border" />
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-ember hover:bg-ember/10"
            onClick={() => {
              onDelete(contextMenu.id)
              setContextMenu(null)
            }}
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      )}
    </div>
  )
}
