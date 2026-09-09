import { apiRequest } from './api'

export interface AIUsageSummaryRow {
  feature: string
  total_tokens: number
  total_cost_credits: number
  call_count: number
}

export interface AIUsageLog {
  id: string
  feature: string
  provider: string
  model: string
  tokens_used: number
  cost_credits: number
  created_at: string
}

export const aiUsageService = {
  summary: () => apiRequest<AIUsageSummaryRow[]>('/ai-usage/summary'),
  list: (days = 30) => apiRequest<{ results: AIUsageLog[] } | AIUsageLog[]>(`/ai-usage?days=${days}`).then((response) => Array.isArray(response) ? response : response.results),
}
