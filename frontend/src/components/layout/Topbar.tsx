import { Search, Bell, Sparkles, Menu } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { notificationsService, type NotificationItem } from '@/services/notifications'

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
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [open, setOpen] = useState(false)
  const notificationRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    void notificationsService.list().then(setNotifications).catch(() => setNotifications([]))
  }, [])

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  if (!user) return null

  const unread = notifications.filter((item) => !item.is_read).length
  const markRead = async (item: NotificationItem) => {
    if (!item.is_read) {
      await notificationsService.markRead(item.id)
      setNotifications((current) => current.map((row) => row.id === item.id ? { ...row, is_read: true } : row))
    }
    if (item.action_url) navigate(item.action_url)
    setOpen(false)
  }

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
        <div ref={notificationRef} className="relative">
          <button type="button" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="relative rounded-lg p-2 text-text-faint hover:bg-white/5 hover:text-text transition-colors">
            <Bell size={17} />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-signal px-1 text-[0.58rem] font-bold text-void">{unread > 9 ? '9+' : unread}</span>}
          </button>
          {open && <div className="absolute right-0 top-11 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between border-b border-border-soft px-4 py-3"><div><p className="font-display text-sm font-semibold text-white">Notifications</p><p className="text-[0.68rem] text-text-faint">{unread ? `${unread} unread` : 'All caught up'}</p></div><button type="button" onClick={() => navigate('/app/notifications')} className="text-xs text-nova hover:text-white">View all</button></div>
            <div className="max-h-80 overflow-y-auto">{notifications.slice(0, 5).map((item) => <button type="button" key={item.id} onClick={() => void markRead(item)} className={`block w-full border-b border-border-soft px-4 py-3 text-left transition hover:bg-white/5 ${item.is_read ? 'opacity-65' : ''}`}><div className="flex gap-3"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.is_read ? 'bg-text-faint' : 'bg-signal'}`} /><div className="min-w-0"><p className="truncate text-sm font-medium text-white">{item.title}</p><p className="mt-0.5 line-clamp-2 text-xs leading-5 text-text-muted">{item.message}</p><p className="mt-1 text-[0.65rem] text-text-faint">{new Date(item.created_at).toLocaleString()}</p></div></div></button>)}{!notifications.length && <p className="px-4 py-8 text-center text-xs text-text-faint">No notifications yet.</p>}</div>
          </div>}
        </div>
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
