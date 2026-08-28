import { apiRequest, type Paginated } from './api'

export interface Transaction {
  id: string
  description: string
  credits: number
  date: string
}

export interface Plan {
  id: string
  name: string
  price: string
  cadence: string
  description: string
  features: string[]
  highlighted: boolean
}

export const billingService = {
  getBalance: () => apiRequest<{ credits: number; limit: number }>('/billing/balance'),
  getTransactions: () => apiRequest<Paginated<Transaction>>('/billing/transactions').then((r) => r.results),
  getPlans: () => apiRequest<Paginated<Plan>>('/billing/plans').then((r) => r.results),
  changePlan: (planId: string) => apiRequest<void>('/billing/plan', { method: 'POST', body: JSON.stringify({ planId }) }),
}
