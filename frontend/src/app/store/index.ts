import { create } from 'zustand'

interface AppState {
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  activeAgentIds: string[]
  setActiveAgentIds: (ids: string[]) => void
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  activeAgentIds: [],
  setActiveAgentIds: (ids) => set({ activeAgentIds: ids }),
}))
