import { apiRequest, type Paginated } from './api'

export interface WorkflowStep {
  agent_id: string
  instruction: string
  label?: string
  type?: string
}

export interface WorkflowItem {
  id: string
  name: string
  description: string
  steps: WorkflowStep[]
  status: 'draft' | 'active' | 'archived'
  created_at: string
  updated_at: string
}

export interface WorkflowRun {
  id: string
  status: 'queued' | 'running' | 'succeeded' | 'failed'
  result: { steps?: Array<{ agent_id: string; output: string }> } | null
  started_at: string
  finished_at: string | null
}

export const workflowsService = {
  list: async () => {
    const response = await apiRequest<WorkflowItem[] | Paginated<WorkflowItem>>('/workflows')
    return Array.isArray(response) ? response : response.results
  },
  create: (workflow: Pick<WorkflowItem, 'name' | 'description' | 'steps' | 'status'>) =>
    apiRequest<WorkflowItem>('/workflows', { method: 'POST', body: JSON.stringify(workflow) }),
  update: (id: string, workflow: Partial<Pick<WorkflowItem, 'name' | 'description' | 'steps' | 'status'>>) =>
    apiRequest<WorkflowItem>(`/workflows/${id}`, { method: 'PATCH', body: JSON.stringify(workflow) }),
  remove: (id: string) => apiRequest<void>(`/workflows/${id}`, { method: 'DELETE' }),
  run: (id: string) => apiRequest<WorkflowRun>(`/workflows/${id}/run`, { method: 'POST' }),
  runs: (id: string) => apiRequest<WorkflowRun[]>(`/workflows/${id}/runs`),
}
