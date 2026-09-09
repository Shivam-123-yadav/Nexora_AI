import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Mail, Lock, ArrowRight, AlertCircle } from 'lucide-react'
import AuthLayout from '@/components/layout/AuthLayout'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { ApiError } from '@/services/api'

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api').replace(/\/$/, '')
const AUTH_BASE = API_BASE.endsWith('/api') ? API_BASE.replace(/\/api$/, '') + '/api' : API_BASE

const getAuthRedirectUrl = (provider: 'google' | 'github') => `${AUTH_BASE}/auth/${provider}`

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(email, password)
      const from = (location.state as { from?: Location })?.from?.pathname ?? '/app'
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to pick up where your agents left off.">
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-ember/30 bg-ember/10 px-3.5 py-2.5 text-sm text-ember">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-text-muted mb-1.5">Email address</label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-faint" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-xl border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-nova/60 focus:ring-2 focus:ring-nova/20 transition-all"
            />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-text-muted">Password</label>
            <a href="#" className="text-xs text-nova hover:underline">Forgot?</a>
          </div>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-faint" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-nova/60 focus:ring-2 focus:ring-nova/20 transition-all"
            />
          </div>
        </div>

        <Button type="submit" className="w-full mt-2" size="md" iconRight={<ArrowRight size={16} />} disabled={loading}>
          {loading ? 'Logging in…' : 'Log in'}
        </Button>

        <div className="relative py-2 text-center">
          <span className="relative z-10 bg-void px-3 text-xs text-text-faint">or continue with</span>
          <div className="absolute left-0 top-1/2 h-px w-full bg-border" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => {
              window.location.href = getAuthRedirectUrl('google')
            }}
          >
            Google
          </Button>

          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => {
              window.location.href = getAuthRedirectUrl('github')
            }}
          >
            GitHub
          </Button>

          
        </div>
      </form>

      <p className="mt-8 text-center text-sm text-text-faint">
        New to Nexora?{' '}
        <Link to="/register" className="text-nova hover:underline font-medium">Create an account</Link>
      </p>
    </AuthLayout>
  )
}
