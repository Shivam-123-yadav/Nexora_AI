import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '@/components/sidebar/Sidebar'
import Topbar from '@/components/layout/Topbar'

interface PageHeader {
  title?: string
  subtitle?: string
}

const pageHeaders: Record<string, PageHeader> = {
  '/app': { title: 'Dashboard', subtitle: 'Overview of your work' },
  '/app/workspace': { title: 'AI Workspace', subtitle: 'Ask Nexora anything' },
  '/app/projects': { title: 'Projects' },
  '/app/documents': { title: 'Documents' },
  '/app/research': { title: 'Research' },
  '/app/coding': { title: 'Coding' },
  '/app/image': { title: 'Image' },
  '/app/audio': { title: 'Audio' },
  '/app/video': { title: 'Video' },
  '/app/agents': { title: 'Agents' },
  '/app/workflows': { title: 'Workflows' },
  '/app/analytics': { title: 'Analytics' },
  '/app/billing': { title: 'Billing' },
  '/app/settings': { title: 'Settings' },
}

export default function AppShell() {
  const { pathname } = useLocation()
  const handle = pageHeaders[pathname] || {}

  return (
    <div className="flex min-h-screen bg-void">
      <Sidebar />
      <div className="flex-1 min-w-0">
        <Topbar title={handle.title ?? 'Nexora AI'} subtitle={handle.subtitle} />
        <main className="bg-grid">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
