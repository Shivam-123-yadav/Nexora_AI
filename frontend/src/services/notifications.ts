import { apiRequest } from './api'

export interface NotificationItem {
  id: string
  title: string
  message: string
  type: string
  is_read: boolean
  created_at: string
  action_url: string
  metadata: Record<string, unknown>
}

export const notificationsService = {
  list: () => apiRequest<{ results: NotificationItem[] } | NotificationItem[]>('/notifications').then((response) => Array.isArray(response) ? response : response.results),
  markRead: (id: string) => apiRequest<NotificationItem>(`/notifications/${id}/read`, { method: 'POST' }),
  markAllRead: () => apiRequest<{ marked_read: number }>('/notifications/read-all', { method: 'POST' }),
}
