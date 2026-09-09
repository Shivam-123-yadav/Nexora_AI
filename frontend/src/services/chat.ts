import { apiRequest, type Paginated } from './api'
import type { ChatMessage, ChatThread } from '@/types'

export const chatService = {
  listThreads: (projectId?: string) => apiRequest<Paginated<ChatThread>>(`/chats${projectId ? `?projectId=${encodeURIComponent(projectId)}` : ''}`).then((r) => r.results),
  createThread: (title?: string, projectId?: string) =>
    apiRequest<ChatThread>('/chats', { method: 'POST', body: JSON.stringify({ title: title ?? 'New chat', projectId }) }),
  renameThread: (threadId: string, title: string) =>
    apiRequest<ChatThread>(`/chats/${threadId}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: title.trim() || 'New chat' }),
    }),
  deleteThread: (threadId: string) => apiRequest<void>(`/chats/${threadId}`, { method: 'DELETE' }),
  restoreThread: (threadId: string) => apiRequest<ChatThread>(`/chats/${threadId}/restore`, { method: 'POST' }),
  getMessages: (threadId: string) => apiRequest<ChatMessage[]>(`/chats/${threadId}/messages`),
  sendMessage: (threadId: string, content: string, documentId?: string) =>
    apiRequest<ChatMessage>(`/chats/${threadId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, documentId }),
    }),
}
