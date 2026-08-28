import { tokenStorage } from './tokenStorage'

// Central API client. Point this at your backend (Django) base URL.
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export class ApiError extends Error {
  status: number
  code?: string
  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

// Django's common.exceptions.custom_exception_handler wraps every error as
// {"error": {"code": "...", "message": "..." | {field: [...]}}}. Flatten that
// into one readable string for the UI.
function extractErrorMessage(data: unknown): { message: string; code?: string } {
  if (data && typeof data === 'object' && 'error' in (data as Record<string, unknown>)) {
    const err = (data as Record<string, unknown>).error as { code?: string; message?: unknown }
    const raw = err.message
    if (typeof raw === 'string') return { message: raw, code: err.code }
    if (raw && typeof raw === 'object') {
      const parts = Object.entries(raw as Record<string, unknown>).map(([field, val]) => {
        const text = Array.isArray(val) ? val.join(' ') : String(val)
        return field === 'non_field_errors' || field === 'detail' ? text : `${field}: ${text}`
      })
      return { message: parts.join(' ') || 'Something went wrong.', code: err.code }
    }
  }
  return { message: 'Something went wrong.' }
}

let refreshPromise: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  const refresh = tokenStorage.getRefreshToken()
  if (!refresh) return null

  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
      .then(async (res) => {
        if (!res.ok) return null
        const data = await res.json()
        if (data.access) tokenStorage.setAccessToken(data.access)
        return data.access ?? null
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, _isRetry = false): Promise<T> {
  const isFormData = options.body instanceof FormData
  const accessToken = tokenStorage.getAccessToken()

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...((options.headers as Record<string, string>) ?? {}),
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  })

  if (res.status === 401 && !_isRetry && !path.startsWith('/auth/')) {
    const newToken = await refreshAccessToken()
    if (newToken) return apiRequest<T>(path, options, true)
    tokenStorage.clear()
    window.dispatchEvent(new CustomEvent('auth:session-expired'))
    throw new ApiError('Your session has expired. Please log in again.', 401, 'session_expired')
  }

  if (!res.ok) {
    let data: unknown = null
    try {
      data = await res.json()
    } catch {
      // no JSON body
    }
    const { message, code } = extractErrorMessage(data)
    throw new ApiError(message, res.status, code)
  }

  if (res.status === 204) return undefined as T

  const text = await res.text()
  if (!text) return undefined as T
  return JSON.parse(text) as T
}
