import { apiRequest, type Paginated } from './api'

export interface AdminOverview {
  range: string
  users: { total: number; active: number; new: number; free: number; pro: number; power: number }
  ai: { requests: number; successful: number; failed: number; credits_consumed: number }
  credits: { issued: number; consumed: number; refunded: number; outstanding: number }
  revenue: { paise: number; inr: number }
  resources: { projects: number; documents: number; failed_documents: number; workflow_runs: number }
}

export interface AdminUser {
  id: string
  name: string
  email: string
  plan: string
  credits: number
  credit_limit: number
  ai_usage: number
  is_active: boolean
  date_joined: string
  last_login: string | null
}

export interface AdminTransaction {
  id: string
  user: string
  plan: string | null
  transaction_type: string
  description: string
  credits: number
  balance_before: number
  balance_after: number
  provider: string
  reference: string | null
  status: string
  amount_paise: number
  currency: string
  payment_id: string
  order_id: string
  created_at: string
}

export interface AdminCreditLedger {
  id: string
  user: string
  amount: number
  reason: string
  balance_after: number
  created_at: string
}

export interface AdminUsage {
  id: string
  user: string
  feature: string
  provider: string
  model: string
  tokens_used: number
  cost_credits: number
  created_at: string
}

export interface AdminAnalyticsOverview {
  range: string
  users: { total: number; new: number; active: number; dau: number; mau: number }
  ai: { requests: number; credits_consumed: number; estimated_cost: number | null; success_rate: number | null }
  revenue: { paise: number; inr: number }
  estimated_gross_margin: number | null
}

export interface AdminUserDetail {
  user: AdminUser
  projects: number
  documents: number
  transactions: AdminTransaction[]
  usage: Array<AdminUsage & { status?: string; estimated_provider_cost?: string | null; model?: string }>
}

export const adminService = {
  overview: (range = '30d') => apiRequest<AdminOverview>(`/admin/overview?range=${range}`),
  users: (params = '') => apiRequest<Paginated<AdminUser>>(`/admin/users${params}`),
  createUser: (data: { name: string; email: string; password: string; plan: string; credit_limit: number }) => apiRequest<{ id: string }>('/admin/users', { method: 'POST', body: JSON.stringify(data) }),
  userDetail: (id: string) => apiRequest<AdminUserDetail>(`/admin/users/${id}`),
  updateUser: (id: string, data: { name?: string; plan?: string; credit_limit?: number; is_active?: boolean }) => apiRequest<{ user: AdminUser }>(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  billing: (params = '') => apiRequest<{ summary: Record<string, number>; results: Paginated<AdminTransaction> }>(`/admin/billing${params}`),
  credits: (params = '') => apiRequest<Paginated<AdminCreditLedger>>(`/admin/credits${params}`),
  usage: () => apiRequest<Paginated<AdminUsage>>('/admin/ai-usage'),
  jobs: () => apiRequest<{ results: Array<Record<string, unknown>> }>('/admin/ai-jobs'),
  providers: () => apiRequest<{ results: Array<Record<string, unknown>> }>('/admin/providers'),
  projects: () => apiRequest<{ summary: Record<string, number>; results: Array<Record<string, unknown>> }>('/admin/projects'),
  system: () => apiRequest<{ checked_at: string; services: Record<string, string> }>('/admin/system/health'),
  settings: () => apiRequest<{ plans: Array<Record<string, unknown>>; credit_costs: Record<string, number> }>('/admin/settings'),
  aiCosts: () => apiRequest<Record<string, unknown>>('/admin/ai-costs'),
  creditEconomics: () => apiRequest<{ features: Array<{ feature: string; credits: number | null; configured: boolean }> }>('/admin/credit-economics'),
  providerErrors: () => apiRequest<{ results: Array<Record<string, unknown>> }>('/admin/provider-errors'),
  aiRequests: (params = '') => apiRequest<Paginated<AdminUsage>>(`/admin/ai-requests${params}`),
  analyticsOverview: (range = '30d') => apiRequest<AdminAnalyticsOverview>(`/admin/analytics/overview?range=${range}`),
  analyticsFeatures: (range = '30d') => apiRequest<{ features: Array<{ feature: string; label: string; requests: number; unique_users: number; credits_consumed: number; estimated_cost: number | null }> }>(`/admin/analytics/features?range=${range}`),
  analyticsInsights: (range = '30d') => apiRequest<{ insights: Array<{ text: string; basis: string }> }>(`/admin/analytics/insights?range=${range}`),
  analyticsPowerUsers: (range = '30d') => apiRequest<{ users: Array<Record<string, unknown>> }>(`/admin/analytics/power-users?range=${range}`),
  notifications: () => apiRequest<{ results: Array<Record<string, unknown>> }>('/admin/notifications'),
  createAnnouncement: (data: { title: string; message: string; type: string; audience: string }) => apiRequest<{ created: number }>('/admin/notifications', { method: 'POST', body: JSON.stringify(data) }),
  support: (params = '') => apiRequest<{ summary: Record<string, number>; results: Paginated<Record<string, unknown>> }>(`/admin/support${params}`),
  security: (params = '') => apiRequest<{ rule_based_alerts: string[]; results: Paginated<Record<string, unknown>> }>(`/admin/security${params}`),
  audit: () => apiRequest<{ count: number; results: Array<Record<string, unknown>> }>('/admin/audit'),
  activate: (id: string) => apiRequest(`/admin/users/${id}/activate`, { method: 'POST' }),
  suspend: (id: string) => apiRequest(`/admin/users/${id}/suspend`, { method: 'POST' }),
  addBonus: (id: string, amount: number) => apiRequest(`/admin/users/${id}/bonus`, { method: 'POST', body: JSON.stringify({ amount }) }),
}
