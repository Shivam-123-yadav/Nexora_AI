// Small wrapper around localStorage for the JWT pair issued by /auth/login,
// /auth/register and /auth/refresh. Kept in one place so the API client and
// AuthContext agree on where tokens live.
const ACCESS_KEY = 'nexora_access_token'
const REFRESH_KEY = 'nexora_refresh_token'

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_KEY),
  setTokens: (access: string, refresh?: string) => {
    localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  setAccessToken: (access: string) => localStorage.setItem(ACCESS_KEY, access),
  clear: () => {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}
