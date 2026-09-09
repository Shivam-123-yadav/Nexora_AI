import { useEffect, useRef, useState } from 'react'
import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom'

import { useAuth } from '@/contexts/AuthContext'
import { authService } from '@/services/auth'
import { tokenStorage } from '@/services/tokenStorage'


export default function OAuthCallback() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const { refreshUser } = useAuth()

  const [error, setError] = useState<string | null>(null)
  const exchangedCodeRef = useRef<string | null>(null)

  useEffect(() => {
    const completeLogin = async () => {
      try {
        const code = searchParams.get('code')

        if (!code) {
          throw new Error(
            'OAuth code missing.'
          )
        }

        const response =
          await authService.oauthExchange(code)

        tokenStorage.setTokens(
          response.token,
          response.refresh
        )

        await refreshUser()

        navigate('/app', {
          replace: true,
        })
      } catch (err) {
        console.error(
          'OAuth callback failed:',
          err
        )

        setError(
          'Authentication failed. Please try again.'
        )
      }
    }

    const provider =
      searchParams.get('provider')
    const code = searchParams.get('code')

    if (
      !provider ||
      !['google', 'github'].includes(provider) ||
      !code
    ) {
      setError(
        code ? 'Invalid authentication provider.' : 'OAuth code missing.'
      )

      return
    }

    if (exchangedCodeRef.current === code) {
      return
    }

    exchangedCodeRef.current = code

    completeLogin()
  }, [
    navigate,
    refreshUser,
    searchParams,
  ])

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-void px-4">
        <div className="text-center">
          <p className="text-sm text-ember">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              navigate('/login', {
                replace: true,
              })
            }
            className="mt-4 text-sm text-nova hover:underline"
          >
            Back to login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-void">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-nova border-t-transparent" />
    </div>
  )
}