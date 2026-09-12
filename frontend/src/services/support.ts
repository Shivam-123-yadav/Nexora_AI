import { apiRequest } from './api'

export interface SupportTicket {
  id: string
  user?: string
  subject: string
  description: string
  category: string
  priority: string
  status: string
  assigned_admin?: string | null
  created_at: string
  updated_at: string
}

export const supportService = {
  list: () => apiRequest<{ results: SupportTicket[] }>('/support/tickets'),
  create: (data: Pick<SupportTicket, 'subject' | 'description' | 'category' | 'priority'>) => apiRequest<SupportTicket>('/support/tickets', { method: 'POST', body: JSON.stringify(data) }),
  messages: (id: string) => apiRequest<Array<{ id: string; sender: string; message: string; created_at: string }>>(`/support/tickets/${id}/messages`),
  sendMessage: (id: string, message: string) => apiRequest(`/support/tickets/${id}/messages`, { method: 'POST', body: JSON.stringify({ message }) }),
}