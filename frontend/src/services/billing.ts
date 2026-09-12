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

export interface CheckoutResponse {
  status: string
  paymentRequired: boolean
  provider: string | null
  planId: string
  planName: string
  message: string
}

export const billingService = {
  getBalance: () => apiRequest<{ credits: number; limit: number }>('/billing/balance'),
  getTransactions: () => apiRequest<Paginated<Transaction>>('/billing/transactions').then((r) => r.results),
  getPlans: () => apiRequest<Paginated<Plan>>('/billing/plans').then((r) => r.results),
  checkout: (planId: string) => apiRequest<CheckoutResponse>('/billing/checkout', { method: 'POST', body: JSON.stringify({ planId }) }),
}
