import { apiRequest } from './api'

export interface ResearchReport {
  summary: string
}

export const researchService = {
  // NOTE: the backend has no standalone /research endpoint. The scaffold's
  // agents app seeds a "research" agent (apps/agents/migrations/0002_...)
  // whose /agents/research/run action is the closest real equivalent, so we
  // call that instead. It returns a single text blob (result), not
  // structured sources - see Research page for how that's rendered.
  run: (query: string) =>
    apiRequest<{ result: string }>('/agents/research/run', { method: 'POST', body: JSON.stringify({ input: query }) }).then(
      (r) => ({ summary: r.result }),
    ),
}
