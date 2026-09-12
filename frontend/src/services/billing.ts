import { apiRequest, type Paginated } from './api'

export interface Transaction {
  id: string
  type: 'credit' | 'debit' | 'refund' | 'bonus' | 'subscription'
  description: string
  credits: number
  balance_before: number
  balance_after: number
  status: string
  provider: string
  reference: string | null
  date: string
}

export interface BillingBalance {
  plan: string
  credits: number
  limit: number
  credits_used: number
  billing_cycle: string
  period_started_at: string
}

export interface Plan {
  id: string
  name: string
  price: string
  cadence: string
  creditAllowance: number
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
  orderId?: string
}

export const billingService = {
  getBalance: () => apiRequest<BillingBalance>('/billing/balance'),
  getTransactions: () => apiRequest<Paginated<Transaction>>('/billing/transactions').then((r) => r.results),
  getPlans: () => apiRequest<Paginated<Plan>>('/billing/plans').then((r) => r.results),
  checkout: (planId: string) => apiRequest<CheckoutResponse>('/billing/checkout', { method: 'POST', body: JSON.stringify({ planId }) }),
}
