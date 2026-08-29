import { Search, Bell, Sparkles, Menu } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

export default function Topbar({
  title,
  subtitle,
  onMenu,
  searchValue,
  onSearchChange,
}: {
  title: string
  subtitle?: string
  onMenu?: () => void
  searchValue?: string
  onSearchChange?: (value: string) => void
}) {
  const { user } = useAuth()
  if (!user) return null

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-void/85 backdrop-blur px-3 sm:px-5 md:px-8">
      <div className="min-w-0 flex-1">
        <div className="flex items-center min-w-0">
          <button
            type="button"
            onClick={onMenu}
            className="mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-faint hover:bg-white/5 hover:text-text md:hidden"
            aria-label="Open navigation"
          >
            <Menu size={18} />
          </button>
          <h1 className="font-display text-[1.05rem] font-semibold text-text truncate">{title}</h1>
        </div>
        {subtitle && <p className="text-xs text-text-faint truncate">{subtitle}</p>}
      </div>

      <div className="hidden xl:flex flex-1 max-w-md items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text-faint">
        <Search size={15} />
        <input
          type="search"
          value={searchValue ?? ''}
          onChange={(event) => onSearchChange?.(event.target.value)}
          placeholder="Search projects, chats, docs…"
          aria-label="Search"
          className="w-full border-0 bg-transparent text-sm text-text placeholder:text-text-faint focus:outline-none"
        />
        <kbd className="ml-auto rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[0.65rem] text-text-faint">
          ⌘K
        </kbd>
      </div>

      <div className="flex items-center gap-3">
        <button className="hidden sm:flex items-center gap-1.5 rounded-lg border border-nova/30 bg-nova-soft px-2.5 py-1.5 text-xs font-medium text-[#c3b3ff] hover:bg-nova/20 transition-colors">
          <Sparkles size={13} />
          {user.plan}
        </button>
        <button className="relative rounded-lg p-2 text-text-faint hover:text-text hover:bg-white/5 transition-colors">
          <Bell size={17} />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-signal" />
        </button>
        <div
          className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white"
          style={{ backgroundColor: user.avatarColor }}
        >
          {user.name.split(' ').map((n) => n[0]).join('')}
        </div>
      </div>
    </header>
  )
}
