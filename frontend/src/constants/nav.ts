import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard,
  MessagesSquare,
  FolderKanban,
  FileText,
  Search,
  Code2,
  ImageIcon,
  Mic,
  Clapperboard,
  Bot,
  Workflow,
  CreditCard,
  BarChart3,
  Settings,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  badge?: string
}

export const primaryNav: NavItem[] = [
  { label: 'Dashboard', to: '/app', icon: LayoutDashboard },
  { label: 'Workspace', to: '/app/workspace', icon: MessagesSquare },
  { label: 'Projects', to: '/app/projects', icon: FolderKanban },
]

export const studioNav: NavItem[] = [
  { label: 'Documents', to: '/app/documents', icon: FileText },
  { label: 'Research', to: '/app/research', icon: Search },
  { label: 'Coding', to: '/app/coding', icon: Code2 },
  { label: 'Image', to: '/app/image', icon: ImageIcon },
  { label: 'Audio', to: '/app/audio', icon: Mic },
  { label: 'Video', to: '/app/video', icon: Clapperboard, badge: 'Beta' },
]

export const buildNav: NavItem[] = [
  { label: 'Agents', to: '/app/agents', icon: Bot },
  { label: 'Workflows', to: '/app/workflows', icon: Workflow },
]

export const accountNav: NavItem[] = [
  { label: 'Analytics', to: '/app/analytics', icon: BarChart3 },
  { label: 'Billing', to: '/app/billing', icon: CreditCard },
  { label: 'Settings', to: '/app/settings', icon: Settings },
]
