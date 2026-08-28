import { useEffect, useState } from 'react'
import { Search, Pin, Trash2 } from 'lucide-react'
import { clsx } from 'clsx'
import type { ChatThread } from '@/types'

export default function ThreadList({
  threads,
  activeId,
  onSelect,
  onDelete,
  loading,
}: {
  threads: ChatThread[]
  activeId: string | null
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  loading?: boolean
}) {
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null)

  useEffect(() => {
    const closeMenu = () => setContextMenu(null)
    document.addEventListener('click', closeMenu)
    return () => document.removeEventListener('click', closeMenu)
  }, [])

  return (
    <div className="hidden lg:flex w-72 shrink-0 flex-col border-r border-border h-[calc(100vh-4rem)] sticky top-16 relative">
      <div className="p-3 border-b border-border">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-faint">
          <Search size={14} />
          <span>Search chats…</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {loading && <p className="px-3 py-4 text-xs text-text-faint">Loading chats…</p>}
        {!loading && threads.length === 0 && (
          <p className="px-3 py-4 text-xs text-text-faint">No chats yet. Send a message to start one.</p>
        )}
        {threads.map((t) => (
          <button
            key={t.id}
            onClick={() => onSelect(t.id)}
            onContextMenu={(event) => {
              event.preventDefault()
              setContextMenu({ id: t.id, x: event.clientX, y: event.clientY })
            }}
            className={clsx(
              'w-full text-left rounded-xl px-3 py-2.5 mb-1 transition-colors',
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
        ))}
      </div>
      {contextMenu && (
        <div
          className="fixed z-50 min-w-40 rounded-lg border border-border bg-surface p-1 shadow-2xl"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-ember hover:bg-ember/10"
            onClick={() => {
              onDelete(contextMenu.id)
              setContextMenu(null)
            }}
          >
            <Trash2 size={14} /> Delete chat
          </button>
        </div>
      )}
    </div>
  )
}
