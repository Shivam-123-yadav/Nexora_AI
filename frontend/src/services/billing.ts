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
  credits: number | null
  limit: number | null
  credits_used: number | null
  billing_cycle: string
  period_started_at: string | null
  unlimited: boolean
  billing_required: boolean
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

export interface CreateOrderResponse {
  order_id: string
  amount: number
  currency: string
  razorpay_key_id: string
  plan_id: string
}

export interface VerifyPaymentResponse {
  status: string
  plan_id: string
  payment_id: string
  order_id: string
}

export const billingService = {
  getBalance: () => apiRequest<BillingBalance>('/billing/balance'),
  getTransactions: () => apiRequest<Paginated<Transaction>>('/billing/transactions').then((r) => r.results),
  getPlans: () => apiRequest<Paginated<Plan>>('/billing/plans').then((r) => r.results),
  createOrder: (planId: string) => apiRequest<CreateOrderResponse>('/billing/create-order', { method: 'POST', body: JSON.stringify({ plan_id: planId }) }),
  verifyPayment: (payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string; plan_id: string }) =>
    apiRequest<VerifyPaymentResponse>('/billing/verify-payment', { method: 'POST', body: JSON.stringify(payload) }),
  checkout: (planId: string) => apiRequest<CheckoutResponse>('/billing/checkout', { method: 'POST', body: JSON.stringify({ planId }) }),
}
