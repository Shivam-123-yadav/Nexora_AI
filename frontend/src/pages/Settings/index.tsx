import { useState } from 'react'
import { clsx } from 'clsx'
import PageHeader from '@/components/common/PageHeader'
import { Card } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { authService } from '@/services/auth'
import { ApiError } from '@/services/api'

const tabs = ['Profile', 'Preferences', 'Notifications', 'Security', 'API keys']

export default function Settings() {
  const [tab, setTab] = useState('Profile')
  const { user, refreshUser } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!user) return null

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      await authService.updateProfile({ name })
      await refreshUser()
      setSaved(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 md:px-8 py-8">
      <PageHeader eyebrow="Account" title="Settings" description="Manage your profile, preferences, and security." />

      <div className="flex gap-2 border-b border-border mb-8 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx(
              'px-4 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors',
              tab === t ? 'border-nova text-text' : 'border-transparent text-text-faint hover:text-text',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Profile' && (
        <form onSubmit={handleSaveProfile}>
          <Card className="p-6 max-w-xl space-y-5">
            <div className="flex items-center gap-4">
              <div
                className="flex h-16 w-16 items-center justify-center rounded-full text-lg font-semibold text-white"
                style={{ backgroundColor: user.avatarColor }}
              >
                {user.name.split(' ').map((n) => n[0]).join('')}
              </div>
              <Button type="button" variant="secondary" size="sm">Change photo</Button>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1.5">Full name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text focus:outline-none focus:border-nova/60"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1.5">Email address</label>
              <input
                defaultValue={user.email}
                disabled
                className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm text-text-faint focus:outline-none cursor-not-allowed"
              />
            </div>
            {error && <p className="text-sm text-ember">{error}</p>}
            {saved && <p className="text-sm text-signal">Saved.</p>}
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
          </Card>
        </form>
      )}

      {tab === 'Preferences' && (
        <Card className="p-6 max-w-xl space-y-5">
          <div>
            <label className="block text-xs font-medium text-text-muted mb-1.5">Default model routing</label>
            <select className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text focus:outline-none focus:border-nova/60">
              <option>Auto-route (recommended)</option>
              <option>Always use fast models</option>
              <option>Always use AI Council</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-text-muted mb-1.5">Language</label>
            <select className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text focus:outline-none focus:border-nova/60">
              <option>English</option>
              <option>हिंदी (Hindi)</option>
            </select>
          </div>
          <Button>Save preferences</Button>
        </Card>
      )}

      {tab === 'Notifications' && (
        <Card className="p-6 max-w-xl space-y-4">
          {['Task completed', 'Weekly usage summary', 'Product updates', 'Credit balance low'].map((n) => (
            <div key={n} className="flex items-center justify-between py-2">
              <span className="text-sm text-text">{n}</span>
              <input type="checkbox" defaultChecked className="h-4 w-4 accent-[#7c5cfc]" />
            </div>
          ))}
        </Card>
      )}

      {tab === 'Security' && (
        <Card className="p-6 max-w-xl space-y-5">
          <div>
            <label className="block text-xs font-medium text-text-muted mb-1.5">Current password</label>
            <input type="password" className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text focus:outline-none focus:border-nova/60" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-muted mb-1.5">New password</label>
            <input type="password" className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text focus:outline-none focus:border-nova/60" />
          </div>
          <Button>Update password</Button>
        </Card>
      )}

      {tab === 'API keys' && (
        <Card className="p-6 max-w-xl">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-text">Personal API key</p>
            <Button variant="secondary" size="sm">Generate new key</Button>
          </div>
          <code className="block rounded-lg bg-surface-2 border border-border px-3.5 py-2.5 text-xs font-mono text-text-muted">
            nx_live_••••••••••••••••••••3f9a
          </code>
        </Card>
      )}
    </div>
  )
}
