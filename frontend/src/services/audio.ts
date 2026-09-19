import { apiRequest } from './api'

export type AudioRecord = {
  id: string
  kind: 'stt' | 'tts'
  projectId?: string | null
  original_filename: string
  input_text: string
  transcript: string
  output_reference: string
  provider: string
  model: string
  status: 'queued' | 'processing' | 'completed' | 'failed'
  error_message: string
  request_id: string
  cost_credits: number
  createdAt: string
}

export const audioService = {
  list: (projectId?: string) => apiRequest<AudioRecord[]>(`/audio${projectId ? `?projectId=${encodeURIComponent(projectId)}` : ''}`),
  transcribe: (file: File, projectId?: string, requestId?: string) => {
    const body = new FormData()
    body.append('kind', 'stt')
    body.append('file', file)
    if (projectId) body.append('projectId', projectId)
    return apiRequest<AudioRecord>('/audio', {
      method: 'POST',
      body,
      headers: requestId ? { 'X-Request-ID': requestId } : undefined,
    })
  },
  synthesize: (text: string, projectId?: string, requestId?: string) =>
    apiRequest<AudioRecord>('/audio', {
      method: 'POST',
      body: JSON.stringify({ kind: 'tts', text, projectId }),
      headers: requestId ? { 'X-Request-ID': requestId } : undefined,
    }),
}