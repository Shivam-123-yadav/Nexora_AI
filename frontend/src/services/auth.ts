import { apiRequest } from './api'
import type { User } from '@/types'

export interface AuthResponse {
  user: User
  token: string
  refresh: string
}

export interface OAuthTokenResponse {
  token: string
  refresh: string
}

export const authService = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
        }),
      }
    ),

  register: (
    name: string,
    email: string,
    password: string
  ) =>
    apiRequest<AuthResponse>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      }
    ),

  logout: (refresh: string | null) =>
    apiRequest<void>(
      '/auth/logout',
      {
        method: 'POST',
        body: JSON.stringify({
          refresh,
        }),
      }
    ),

  me: () =>
    apiRequest<User>('/auth/me'),

  updateProfile: (
    fields: Partial<Pick<User, 'name'>> & {
      avatar_color?: string
    }
  ) =>
    apiRequest<User>(
      '/auth/me',
      {
        method: 'PATCH',
        body: JSON.stringify(fields),
      }
    ),
  getSettings: () => apiRequest<Record<string, unknown>>('/auth/settings'),
  updateSettings: (settings: Record<string, unknown>) => apiRequest<Record<string, unknown>>('/auth/settings', { method: 'PATCH', body: JSON.stringify(settings) }),
  changePassword: (currentPassword: string, newPassword: string) => apiRequest<{ detail: string }>('/auth/password', { method: 'POST', body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }) }),

  oauthExchange: (code: string) =>
    apiRequest<OAuthTokenResponse>(
      '/auth/oauth/exchange',
      {
        method: 'POST',
        body: JSON.stringify({
          code,
        }),
      }
    ),
}