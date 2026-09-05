import { apiRequest, type Paginated } from './api'
import type { DocumentItem } from '@/types'

export const documentsService = {
  list: () => apiRequest<Paginated<DocumentItem>>('/documents').then((r) => r.results),
  upload: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiRequest<DocumentItem>('/documents', { method: 'POST', body: form })
  },
  remove: (documentId: string) =>
    apiRequest<void>(`/documents/${documentId}`, {
      method: 'DELETE',
    }),
  askQuestion: (documentId: string, question: string) =>
    apiRequest<{ answer: string }>(`/documents/${documentId}/ask`, { method: 'POST', body: JSON.stringify({ question }) }),
}
