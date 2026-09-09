import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useMemo, useState } from 'react'
import Sidebar from '@/components/sidebar/Sidebar'
import Topbar from '@/components/layout/Topbar'
import { primaryNav, studioNav, buildNav, accountNav } from '@/constants/nav'

interface PageHeader {
  title?: string
  subtitle?: string
}

const pageHeaders: Record<string, PageHeader> = {
  '/app': { title: 'Overview', subtitle: 'See what needs attention next' },
  '/app/workspace': { title: 'Chat', subtitle: 'Talk, plan, research, and create' },
  '/app/projects': { title: 'Projects' },
  '/app/documents': { title: 'Documents' },
  '/app/research': { title: 'Research' },
  '/app/coding': { title: 'Coding' },
  '/app/image': { title: 'Images' },
  '/app/audio': { title: 'Audio' },
  '/app/video': { title: 'Video' },
  '/app/agents': { title: 'Agents' },
  '/app/workflows': { title: 'Workflows' },
  '/app/analytics': { title: 'Recent Activity' },
  '/app/billing': { title: 'AI Credits' },
  '/app/settings': { title: 'Settings' },
}

export default function AppShell() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [search, setSearch] = useState('')
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const handle = pageHeaders[pathname] || {}

  const quickResults = useMemo(() => {
    const items = [...primaryNav, ...studioNav, ...buildNav, ...accountNav]
    const query = search.trim().toLowerCase()

    if (!query) return []

    return items.filter((item) => item.label.toLowerCase().includes(query))
  }, [search])

  const handleSelectResult = (to: string) => {
    setSearch('')
    navigate(to)
  }

  return (
    <div className="mobile-app-shell flex min-h-screen w-full min-w-0 bg-void">
      <Sidebar mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
      <div className="flex min-w-0 w-full flex-1 flex-col">
        {mobileNavOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 md:hidden"
          />
        )}

        <div className="relative">
          <Topbar
            title={handle.title ?? 'Nexora AI'}
            subtitle={handle.subtitle}
            onMenu={() => setMobileNavOpen(true)}
            searchValue={search}
            onSearchChange={setSearch}
          />

          {quickResults.length > 0 && (
            <div className="absolute left-1/2 top-16 z-40 w-[min(32rem,calc(100%-2rem))] -translate-x-1/2 rounded-2xl border border-border bg-surface/95 p-2 shadow-2xl backdrop-blur">
              {quickResults.slice(0, 6).map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => handleSelectResult(item.to)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-text hover:bg-white/5"
                >
                  <span className="flex items-center gap-2">
                    <item.icon size={15} className="text-nova" />
                    {item.label}
                  </span>
                  <span className="text-[0.65rem] uppercase tracking-[0.12em] text-text-faint">Open</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <main className="w-full min-w-0 bg-grid mobile-page-shell">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
