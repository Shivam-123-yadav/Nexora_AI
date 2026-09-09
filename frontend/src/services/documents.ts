import { apiRequest, type Paginated } from './api'
import type { DocumentItem } from '@/types'

export const documentsService = {
  list: (projectId?: string) => apiRequest<Paginated<DocumentItem>>(`/documents${projectId ? `?projectId=${encodeURIComponent(projectId)}` : ''}`).then((r) => r.results),
  upload: (file: File, projectId?: string) => {
    const form = new FormData()
    form.append('file', file)
    if (projectId) form.append('projectId', projectId)
    return apiRequest<DocumentItem>('/documents', { method: 'POST', body: form })
  },
  remove: (documentId: string) =>
    apiRequest<void>(`/documents/${documentId}`, {
      method: 'DELETE',
    }),
  askQuestion: (documentId: string, question: string) =>
    apiRequest<{ answer: string }>(`/documents/${documentId}/ask`, { method: 'POST', body: JSON.stringify({ question }) }),
}
