import { apiRequest, type Paginated } from './api'
import type { AgentDef } from '@/constants/agents'

export const agentsService = {
  list: () => apiRequest<Paginated<AgentDef>>('/agents').then((r) => r.results),
  create: (agent: Partial<AgentDef>) => apiRequest<AgentDef>('/agents', { method: 'POST', body: JSON.stringify(agent) }),
  update: (agentId: string, agent: Partial<AgentDef>) => apiRequest<AgentDef>(`/agents/${agentId}`, { method: 'PATCH', body: JSON.stringify(agent) }),
  remove: (agentId: string) => apiRequest<void>(`/agents/${agentId}`, { method: 'DELETE' }),
  run: (agentId: string, input: string) =>
    apiRequest<{ result: string }>(`/agents/${agentId}/run`, { method: 'POST', body: JSON.stringify({ input }) }),
}

export type GeneratedImage = {
  id: string
  projectId?: string | null
  prompt: string
  provider: string
  model: string
  status: 'queued' | 'processing' | 'completed' | 'failed'
  output_url: string
  error_message: string
  request_id: string
  cost_credits: number
  createdAt: string
}

export const imageService = {
  list: (projectId?: string) => apiRequest<GeneratedImage[]>(`/images${projectId ? `?projectId=${encodeURIComponent(projectId)}` : ''}`),
  generate: (prompt: string, projectId?: string, requestId?: string) =>
    apiRequest<GeneratedImage>('/images', {
      method: 'POST',
      headers: requestId ? { 'X-Request-ID': requestId } : undefined,
      body: JSON.stringify({ prompt, projectId }),
    }),
}
