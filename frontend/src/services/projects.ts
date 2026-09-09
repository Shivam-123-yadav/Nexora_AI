import { apiRequest, type Paginated } from './api'
import type { ProjectSummary } from '@/types'

export const projectsService = {
  list: () => apiRequest<Paginated<ProjectSummary>>('/projects').then((r) => r.results),
  get: (id: string) => apiRequest<ProjectSummary>(`/projects/${id}`),
  create: (project: Partial<ProjectSummary> & { name: string }) =>
    apiRequest<ProjectSummary>('/projects', {
      method: 'POST',
      body: JSON.stringify(project),
    }),
  update: (id: string, project: Partial<ProjectSummary>) =>
    apiRequest<ProjectSummary>(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(project),
    }),
  remove: (id: string) =>
    apiRequest<void>(`/projects/${id}`, {
      method: 'DELETE',
    }),
}
