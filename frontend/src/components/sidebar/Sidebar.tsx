import { NavLink, useNavigate } from 'react-router-dom'
import { Plus, PanelLeftClose, PanelLeftOpen, LogOut, FolderKanban, ShieldCheck, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { clsx } from 'clsx'
import Logo from '@/components/common/Logo'
import { primaryNav, studioNav, buildNav, accountNav, type NavItem } from '@/constants/nav'
import { useAppStore } from '@/app/store'
import { useAuth } from '@/contexts/AuthContext'
import { projectsService } from '@/services/projects'
import type { ProjectSummary } from '@/types'

function NavGroup({ label, items, collapsed, onNavigate }: { label: string; items: NavItem[]; collapsed: boolean; onNavigate?: () => void }) {
  return (
    <div className="mb-5">
      {!collapsed && (
        <div className="px-3 mb-1.5 text-[0.65rem] font-mono uppercase tracking-[0.14em] text-text-faint">
          {label}
        </div>
      )}
      <div className="flex flex-col gap-0.5">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/app'}
            onClick={onNavigate}
            className={({ isActive }) =>
              clsx(
                'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-nova-soft text-text border border-nova/30'
                  : 'text-text-muted hover:text-text hover:bg-white/5 border border-transparent',
              )
            }
          >
            <item.icon size={17} className="shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
            {!collapsed && item.badge && (
              <span className="ml-auto rounded-full bg-signal-soft px-1.5 py-0.5 text-[0.6rem] font-medium text-signal">
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </div>
    </div>
  )
}

export default function Sidebar({ mobileOpen = false, onMobileClose }: { mobileOpen?: boolean; onMobileClose?: () => void }) {
  const { sidebarCollapsed, toggleSidebar } = useAppStore()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    projectsService.list().then(setProjects).catch(() => setProjects([]))
  }, [])

  useEffect(() => {
    const closeMenu = () => setContextMenu(null)
    document.addEventListener('click', closeMenu)
    return () => document.removeEventListener('click', closeMenu)
  }, [])

  if (!user) return null

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const handleDeleteProject = async (projectId: string) => {
    const project = projects.find((item) => item.id === projectId)
    if (!project) return

    setDeletingId(projectId)
    setContextMenu(null)

    try {
      await projectsService.remove(projectId)
      setProjects((current) => current.filter((item) => item.id !== projectId))

      if (window.location.pathname === `/app/projects/${projectId}`) {
        navigate('/app/projects', { replace: true })
      }
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <aside
      className={clsx(
        'flex flex-col shrink-0 border-r border-border bg-ink h-screen sticky top-0 transition-all duration-200',
        'fixed inset-y-0 left-0 z-40 w-[248px] md:relative md:z-auto md:w-auto',
        mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        sidebarCollapsed ? 'md:w-[76px]' : 'md:w-[248px]',
      )}
    >
      <div className="flex items-center justify-between px-4 h-16 border-b border-border">
        {!sidebarCollapsed && <Logo size={24} />}
        {sidebarCollapsed && <Logo size={24} showWordmark={false} className="mx-auto" />}
      </div>

      <div className="px-3 pt-4">
        <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-nova px-3 py-2.5 text-sm font-medium text-white hover:bg-nova-dim transition-colors shadow-[0_0_0_1px_#7c5cfc4d,0_8px_24px_-8px_#7c5cfc80]">
          <Plus size={16} />
          {!sidebarCollapsed && 'New chat'}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pt-5">
        <NavGroup label="Workspace" items={primaryNav} collapsed={sidebarCollapsed} onNavigate={onMobileClose} />
        {!sidebarCollapsed && projects.length > 0 && (
          <div className="mb-5">
            <div className="mb-1.5 flex items-center justify-between px-3 text-[0.65rem] font-mono uppercase tracking-[0.14em] text-text-faint">
              <span>Your projects</span>
              <button type="button" onClick={() => navigate('/app/projects')} className="text-nova hover:text-text" aria-label="View all projects">View all</button>
            </div>
            <div className="flex flex-col gap-0.5">
              {projects.slice(0, 5).map((project) => (
                <NavLink
                  key={project.id}
                  to={`/app/projects/${project.id}`}
                  onClick={onMobileClose}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    setContextMenu({ id: project.id, x: event.clientX, y: event.clientY })
                  }}
                  className="flex items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-sm text-text-muted hover:bg-white/5 hover:text-text"
                >
                  <FolderKanban size={16} className="shrink-0 text-signal" />
                  <span className="truncate">{project.name}</span>
                </NavLink>
              ))}
            </div>
          </div>
        )}
        <NavGroup label="Studio" items={studioNav} collapsed={sidebarCollapsed} onNavigate={onMobileClose} />
        <NavGroup label="Build" items={buildNav} collapsed={sidebarCollapsed} onNavigate={onMobileClose} />
        <NavGroup label="Account" items={accountNav} collapsed={sidebarCollapsed} onNavigate={onMobileClose} />
        {user.isSuperuser && (
          <div className="mb-5">
            {!sidebarCollapsed && <div className="mb-1.5 px-3 text-[0.65rem] font-mono uppercase tracking-[0.14em] text-text-faint">Admin</div>}
            <button
              type="button"
              onClick={() => { navigate('/admin'); onMobileClose?.() }}
              title={sidebarCollapsed ? 'Admin Console' : undefined}
              className="flex w-full items-center gap-3 rounded-lg border border-nova/20 bg-nova/10 px-3 py-2 text-sm text-[#c9baff] transition-colors hover:border-nova/40 hover:bg-nova/15"
            >
              <ShieldCheck size={17} className="shrink-0" />
              {!sidebarCollapsed && <span className="truncate">Admin Console</span>}
            </button>
          </div>
        )}
      </nav>

      {contextMenu && (
        <div
          className="fixed z-50 min-w-48 rounded-xl border border-border bg-surface p-1.5 shadow-2xl"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-ember hover:bg-ember/10"
            onClick={() => {
              void handleDeleteProject(contextMenu.id)
            }}
            disabled={deletingId === contextMenu.id}
          >
            <Trash2 size={14} />
            {deletingId === contextMenu.id ? 'Deleting...' : 'Delete project'}
          </button>
          <button
            type="button"
            className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-text hover:bg-white/5"
            onClick={() => setContextMenu(null)}
          >
            <X size={14} className="text-text-faint" /> Close
          </button>
        </div>
      )}

      <div className="border-t border-border p-3">
        {!sidebarCollapsed && (
          <div className="mb-2 rounded-xl border border-border bg-surface px-3 py-2.5">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-text-muted">AI Credits</span>
              <span className="font-mono text-text">{user.credits.toLocaleString('en-IN')}</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-nova to-signal"
                style={{ width: `${Math.min(100, (user.credits / user.creditLimit) * 100)}%` }}
              />
            </div>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-text-faint hover:text-text hover:bg-white/5 transition-colors"
        >
          {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          {!sidebarCollapsed && 'Collapse'}
        </button>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-text-faint hover:text-ember hover:bg-white/5 transition-colors"
        >
          <LogOut size={16} />
          {!sidebarCollapsed && 'Log out'}
        </button>
      </div>
    </aside>
  )
}
