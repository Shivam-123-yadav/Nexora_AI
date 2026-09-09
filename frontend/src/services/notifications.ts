import { apiRequest } from './api'

export interface NotificationItem {
  id: string
  title: string
  message: string
  type: string
  is_read: boolean
  created_at: string
}

export const notificationsService = {
  list: () => apiRequest<{ results: NotificationItem[] } | NotificationItem[]>('/notifications').then((response) => Array.isArray(response) ? response : response.results),
  markRead: (id: string) => apiRequest<NotificationItem>(`/notifications/${id}/read`, { method: 'POST' }),
}
