import { apiRequest } from './api'

export interface AIUsageSummaryRow {
  feature: string
  total_tokens: number
  total_cost_credits: number
  call_count: number
}

export const aiUsageService = {
  summary: () => apiRequest<AIUsageSummaryRow[]>('/ai-usage/summary'),
}
