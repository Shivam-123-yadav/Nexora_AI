import { apiRequest, type Paginated } from './api'
import type { ProjectSummary } from '@/types'

export const projectsService = {
  list: () => apiRequest<Paginated<ProjectSummary>>('/projects').then((r) => r.results),
  create: (project: Partial<ProjectSummary>) =>
    apiRequest<ProjectSummary>('/projects', { method: 'POST', body: JSON.stringify(project) }),
}
