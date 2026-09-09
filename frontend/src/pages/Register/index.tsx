import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, ArrowRight, Check, AlertCircle } from 'lucide-react'
import AuthLayout from '@/components/layout/AuthLayout'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { ApiError } from '@/services/api'

const perks = ['200 free credits every month', 'Access to all available agents', 'No credit card required']

export default function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await register(name, email, password)
      navigate('/app', { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Create your workspace" subtitle="Start with 200 free credits — no card needed.">
      <ul className="mb-6 space-y-2">
        {perks.map((p) => (
          <li key={p} className="flex items-center gap-2 text-sm text-text-muted">
            <Check size={14} className="text-signal" /> {p}
          </li>
        ))}
      </ul>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-ember/30 bg-ember/10 px-3.5 py-2.5 text-sm text-ember">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-text-muted mb-1.5">Full name</label>
          <div className="relative">
            <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-faint" />
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aditya Verma"
              className="w-full rounded-xl border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-nova/60 focus:ring-2 focus:ring-nova/20 transition-all"
            />
          </div>
        </div>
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
          <label className="block text-xs font-medium text-text-muted mb-1.5">Password</label>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-faint" />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password (min. 8 characters)"
              className="w-full rounded-xl border border-border bg-surface pl-10 pr-3.5 py-2.5 text-sm text-text placeholder:text-text-faint focus:outline-none focus:border-nova/60 focus:ring-2 focus:ring-nova/20 transition-all"
            />
          </div>
        </div>

        <Button type="submit" className="w-full mt-2" size="md" iconRight={<ArrowRight size={16} />} disabled={loading}>
          {loading ? 'Creating workspace…' : 'Create free account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-[0.7rem] text-text-faint leading-relaxed">
        By continuing you agree to Nexora's Terms of Service and Privacy Policy.
      </p>
      <p className="mt-4 text-center text-sm text-text-faint">
        Already have an account?{' '}
        <Link to="/login" className="text-nova hover:underline font-medium">Log in</Link>
      </p>
    </AuthLayout>
  )
}
