import { apiRequest, type Paginated } from './api'
import type { AgentDef } from '@/constants/agents'

export const agentsService = {
  list: () => apiRequest<Paginated<AgentDef>>('/agents').then((r) => r.results),
  create: (agent: Partial<AgentDef>) => apiRequest<AgentDef>('/agents', { method: 'POST', body: JSON.stringify(agent) }),
  run: (agentId: string, input: string) =>
    apiRequest<{ result: string }>(`/agents/${agentId}/run`, { method: 'POST', body: JSON.stringify({ input }) }),
}
