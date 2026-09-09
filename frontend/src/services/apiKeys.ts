import { apiRequest } from './api'

export interface APIKeyItem { id: string; name: string; prefix: string; created_at: string; revoked_at: string | null; key?: string }

export const apiKeysService = {
  list: () => apiRequest<{ results: APIKeyItem[] } | APIKeyItem[]>('/api-keys').then((response) => Array.isArray(response) ? response : response.results),
  create: (name?: string) => apiRequest<APIKeyItem>('/api-keys', { method: 'POST', body: JSON.stringify({ name: name || 'Nexora API key' }) }),
  revoke: (id: string) => apiRequest<void>(`/api-keys/${id}/revoke`, { method: 'POST' }),
}