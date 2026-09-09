import { useEffect, useState } from 'react'
import { Bell, Bot, Check, CircleAlert, Code2, Eye, EyeOff, KeyRound, Loader2, LockKeyhole, Save, ShieldCheck, Sparkles, TrendingUp, UserRound, X, Zap } from 'lucide-react'
import { clsx } from 'clsx'
import { Badge, Card, Eyebrow } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'
import { authService } from '@/services/auth'
import { ApiError } from '@/services/api'
import { notificationsService, type NotificationItem } from '@/services/notifications'
import { apiKeysService, type APIKeyItem } from '@/services/apiKeys'

type Section = 'Profile' | 'AI Preferences' | 'Nexora Signals' | 'Account Protection' | 'API & Integrations'
const sections: { id: Section; description: string; icon: typeof UserRound }[] = [
  { id: 'Profile', description: 'Your Nexora identity', icon: UserRound },
  { id: 'AI Preferences', description: 'How Nexora thinks', icon: Sparkles },
  { id: 'Nexora Signals', description: 'What reaches you', icon: Bell },
  { id: 'Account Protection', description: 'Secure your account', icon: ShieldCheck },
  { id: 'API & Integrations', description: 'Connect your systems', icon: KeyRound },
]

export default function Settings() {
  const { user, refreshUser } = useAuth()
  const [section, setSection] = useState<Section>('Profile')
  const [name, setName] = useState(user?.name ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [settings, setSettings] = useState<Record<string, unknown>>({})

  useEffect(() => {
    notificationsService.list().then(setNotifications).catch(() => setNotifications([]))
    authService.getSettings().then(setSettings).catch(() => setSettings({}))
  }, [])

  if (!user) return null

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setSaved(false); setError(null)
    try { await authService.updateProfile({ name: name.trim() }); await refreshUser(); setSaved(true) } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not save your profile.') } finally { setSaving(false) }
  }

  return <div className="min-h-full bg-[radial-gradient(circle_at_15%_0%,#263d55_0%,transparent_28%),radial-gradient(circle_at_90%_12%,#30204d_0%,transparent_25%),linear-gradient(135deg,#090d15_0%,#111722_55%,#0b1719_100%)] px-4 py-5 md:px-8 md:py-8"><div className="mx-auto max-w-[1280px]">
    <header className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-7 lg:flex-row lg:items-end lg:justify-between"><div className="min-w-0"><Eyebrow>NEXORA CONTROL CENTER</Eyebrow><h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white md:text-5xl">Settings</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">Shape how Nexora works for you.</p></div><div className="inline-flex w-fit items-center gap-2 rounded-xl border border-signal/20 bg-signal/5 px-3 py-2 text-xs text-signal"><span className="h-1.5 w-1.5 rounded-full bg-signal" /> Your AI environment is ready</div></header>
    {error && <div className="mb-5 flex items-center gap-2 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember"><CircleAlert size={16} />{error}<button type="button" onClick={() => setError(null)} className="ml-auto"><X size={15} /></button></div>}
    <div className="grid items-start gap-5 md:grid-cols-[220px_minmax(0,760px)] md:justify-center md:gap-6"><nav className="flex gap-2 overflow-x-auto pb-1 md:sticky md:top-20 md:block md:space-y-2 md:pb-0">{sections.map(({ id, description, icon: Icon }) => <button type="button" key={id} onClick={() => setSection(id)} className={clsx('flex min-w-max items-center gap-3 rounded-xl border px-3 py-3 text-left transition-all md:w-full', section === id ? 'border-nova/40 bg-nova/10 text-white shadow-[inset_2px_0_0_#7c5cfc]' : 'border-transparent bg-white/[.02] text-text-muted hover:border-white/10 hover:bg-white/[.04]')}><Icon size={17} className={section === id ? 'text-nova' : 'text-text-faint'} /><span><span className="block text-sm font-medium">{id}</span><span className="mt-0.5 hidden text-[0.65rem] text-text-faint md:block">{description}</span></span>{id === 'Nexora Signals' && notifications.some((notification) => !notification.is_read) && <span className="ml-auto h-2 w-2 rounded-full bg-signal" />}</button>)}</nav><main className="min-w-0">{section === 'Profile' && <ProfilePanel user={user} name={name} setName={setName} saving={saving} saved={saved} error={error} onSave={handleSaveProfile} refreshUser={refreshUser} />}{section === 'AI Preferences' && <PreferencesPanel settings={settings} onSettingsChange={setSettings} />}{section === 'Nexora Signals' && <SignalsPanel notifications={notifications} settings={settings} onSettingsChange={setSettings} />}{section === 'Account Protection' && <SecurityPanel />}{section === 'API & Integrations' && <IntegrationsPanel />}</main></div>
  </div></div>
}

function ProfilePanel({ user, name, setName, saving, saved, error, onSave, refreshUser }: { user: NonNullable<ReturnType<typeof useAuth>['user']>; name: string; setName: (value: string) => void; saving: boolean; saved: boolean; error: string | null; onSave: (event: React.FormEvent) => void; refreshUser: ReturnType<typeof useAuth>['refreshUser'] }) {
  const avatarOptions = [
    { value: 'nova', label: 'Nova', color: 'linear-gradient(135deg,#7c5cfc,#4ca4ff)' },
    { value: 'signal', label: 'Signal', color: 'linear-gradient(135deg,#34d399,#22c55e)' },
    { value: 'ember', label: 'Ember', color: 'linear-gradient(135deg,#f97316,#ef4444)' },
    { value: 'violet', label: 'Violet', color: 'linear-gradient(135deg,#a78bfa,#ec4899)' },
    { value: 'azure', label: 'Azure', color: 'linear-gradient(135deg,#60a5fa,#2563eb)' },
    { value: 'amber', label: 'Amber', color: 'linear-gradient(135deg,#fbbf24,#f59e0b)' },
  ]
  const [avatarColor, setAvatarColor] = useState(user.avatarColor)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [avatarSaving, setAvatarSaving] = useState(false)

  useEffect(() => {
    setAvatarColor(user.avatarColor)
  }, [user.avatarColor])

  const handleAvatarChange = async (nextColor: string) => {
    if (nextColor === avatarColor) return
    setAvatarColor(nextColor)
    setAvatarError(null)
    setAvatarSaving(true)

    try {
      await authService.updateProfile({ avatar_color: nextColor })
      await refreshUser()
    } catch (err) {
      setAvatarColor(user.avatarColor)
      setAvatarError(err instanceof ApiError ? err.message : 'Could not update your profile accent.')
    } finally {
      setAvatarSaving(false)
    }
  }

  return <SettingsPanel eyebrow="Identity" title="Your Nexora Identity" description="Manage the identity associated with your Nexora workspace."><form onSubmit={onSave} className="space-y-6"><div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[.03] p-4 sm:flex-row sm:items-center"><div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-nova to-signal text-2xl font-semibold text-white shadow-[0_0_35px_-12px_#7c5cfc]"><span>{user.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-[#151b26] bg-signal" /></div><div className="flex-1"><p className="text-sm font-medium text-white">{user.name}</p><p className="mt-1 text-xs text-text-faint">{user.email}</p><div className="mt-3"><p className="text-[10px] uppercase tracking-[0.12em] text-text-faint">Profile accent</p><div className="mt-2 flex flex-wrap gap-2">{avatarOptions.map(({ value, label, color }) => <button key={value} type="button" aria-label={label} disabled={avatarSaving} onClick={() => void handleAvatarChange(value)} className={clsx('h-7 w-7 rounded-full border-2 transition-all', avatarColor === value ? 'border-white shadow-[0_0_0_2px_rgba(124,92,252,0.45)]' : 'border-white/20')} style={{ background: color }} />)}</div>{avatarError && <p className="mt-2 text-xs text-ember">{avatarError}</p>}</div></div></div><Field label="Full name"><input value={name} onChange={(event) => setName(event.target.value)} required /></Field><Field label="Email address"><input value={user.email} disabled /></Field>{saved && <p className="flex items-center gap-2 text-sm text-signal"><Check size={15} /> Profile updated successfully.</p>}{error && <p className="text-sm text-ember">{error}</p>}<Button type="submit" disabled={saving || !name.trim() || name.trim() === user.name} icon={saving ? <Save size={15} className="animate-pulse" /> : <Save size={15} />}>{saving ? 'Saving…' : 'Save identity'}</Button></form></SettingsPanel>
}

function PreferencesPanel({ settings, onSettingsChange }: { settings: Record<string, unknown>; onSettingsChange: (nextSettings: Record<string, unknown>) => void }) {
  const modelOptions = [
    { id: 'auto', title: 'Auto-route', description: 'Nexora selects the best available model.', Icon: Sparkles },
    { id: 'fast', title: 'Fast models', description: 'Prioritize response speed.', Icon: Zap },
    { id: 'council', title: 'AI Council', description: 'Use multi-model reasoning.', Icon: Bot },
  ]

  const [modelRouting, setModelRouting] = useState<string>('auto')
  const [language, setLanguage] = useState<string>('English')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setModelRouting(typeof settings.model_routing === 'string' ? settings.model_routing : 'auto')
    setLanguage(typeof settings.language === 'string' ? settings.language : 'English')
  }, [settings])

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)

    try {
      const nextSettings = { ...settings, model_routing: modelRouting, language }
      const persisted = await authService.updateSettings(nextSettings)
      onSettingsChange(persisted)
      setMessage('AI preferences saved successfully.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your AI preferences.')
    } finally {
      setSaving(false)
    }
  }

  return <SettingsPanel eyebrow="AI behavior" title="AI Preferences" description="Control how Nexora selects models, responds, and handles your AI workflows."><div className="space-y-6"><div><PanelTitle title="Model routing" description="Choose the default model strategy for your workspace." /><div className="grid gap-3 md:grid-cols-3">{modelOptions.map(({ id, title, description, Icon }) => <button type="button" key={title} onClick={() => setModelRouting(id)} className={clsx('rounded-xl border p-4 text-left transition-all', modelRouting === id ? 'border-nova/60 bg-nova/10' : 'border-white/10 bg-white/[.03]')}><div className="flex items-center justify-between"><Icon size={17} className={modelRouting === id ? 'text-nova' : 'text-text-faint'} />{modelRouting === id && <Badge tone="nova">Recommended</Badge>}</div><p className="mt-4 text-sm font-medium text-white">{title}</p><p className="mt-1 text-xs leading-5 text-text-faint">{description}</p></button>)}</div></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Language"><select value={language} onChange={(event) => setLanguage(event.target.value)}><option value="English">English</option><option value="हिंदी (Hindi)">हिंदी (Hindi)</option></select></Field><div><p className="text-xs text-text-faint">Response experience</p><div className="mt-2 rounded-xl border border-white/10 bg-white/[.03] p-3 text-xs text-text-faint">Your current AI preferences are stored on the backend and ready for the rest of the Nexora experience.</div></div></div>{message && <p className="text-sm text-signal">{message}</p>}{error && <p className="text-sm text-ember">{error}</p>}<Button type="button" onClick={() => void handleSave()} disabled={saving} icon={saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}>{saving ? 'Saving…' : 'Save preferences'}</Button></div></SettingsPanel>
}

function SignalsPanel({ notifications, settings, onSettingsChange }: { notifications: NotificationItem[]; settings: Record<string, unknown>; onSettingsChange: (nextSettings: Record<string, unknown>) => void }) {
  const rows = [{ key: 'task_completed', title: 'Task completed', detail: 'Know when an AI task finishes.', icon: Check }, { key: 'weekly_usage_summary', title: 'Weekly usage summary', detail: 'Review your personal AI activity.', icon: TrendingUp }, { key: 'credit_balance_low', title: 'Credit balance low', detail: 'Get alerted before capacity runs out.', icon: Zap }, { key: 'product_updates', title: 'Product updates', detail: 'Hear about new Nexora capabilities.', icon: Sparkles }]

  const [signalPreferences, setSignalPreferences] = useState<Record<string, boolean>>({
    task_completed: true,
    weekly_usage_summary: true,
    credit_balance_low: true,
    product_updates: true,
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const incoming = (settings.notifications && typeof settings.notifications === 'object' && !Array.isArray(settings.notifications)) ? settings.notifications as Record<string, unknown> : {}
    setSignalPreferences({
      task_completed: incoming.task_completed !== false,
      weekly_usage_summary: incoming.weekly_usage_summary !== false,
      credit_balance_low: incoming.credit_balance_low !== false,
      product_updates: incoming.product_updates !== false,
    })
  }, [settings])

  const togglePreference = (key: string) => {
    setSignalPreferences((current) => ({ ...current, [key]: !current[key] }))
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)
    setError(null)

    try {
      const nextSettings = { ...settings, notifications: signalPreferences }
      const persisted = await authService.updateSettings(nextSettings)
      onSettingsChange(persisted)
      setMessage('Nexora Signals preferences saved successfully.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your Nexora Signals preferences.')
    } finally {
      setSaving(false)
    }
  }

  return <SettingsPanel eyebrow="Attention routing" title="Nexora Signals" description="Choose which events Nexora should bring to your attention."><div className="mb-4 rounded-xl border border-signal/20 bg-signal/5 p-4"><p className="text-sm font-medium text-white">Live signal inbox</p><p className="mt-1 text-xs text-text-faint">{notifications.length ? `${notifications.filter((notification) => !notification.is_read).length} unread signals from your account.` : 'No signals have been recorded for your account.'}</p></div><div className="space-y-3">{rows.map(({ key, title, detail, icon: Icon }) => <div key={title} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.03] p-4"><div className="rounded-lg bg-signal/10 p-2 text-signal"><Icon size={16} /></div><div className="min-w-0 flex-1"><p className="text-sm font-medium text-white">{title}</p><p className="mt-1 text-xs text-text-faint">{detail}</p></div><button type="button" aria-label={`Toggle ${title}`} onClick={() => togglePreference(key)} className={clsx('relative h-6 w-11 rounded-full p-1 transition-all', signalPreferences[key] ? 'bg-signal/70' : 'bg-white/10')}><span className={clsx('block h-4 w-4 rounded-full bg-white transition-transform', signalPreferences[key] ? 'translate-x-5' : 'translate-x-0')} /></button></div>)}</div>{message && <p className="mt-4 text-sm text-signal">{message}</p>}{error && <p className="mt-4 text-sm text-ember">{error}</p>}<Button type="button" onClick={() => void handleSave()} disabled={saving} icon={saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} className="mt-4">{saving ? 'Saving…' : 'Save signals'}</Button></SettingsPanel>
}

function SecurityPanel() {
  const [show, setShow] = useState(false)
  const [current, setCurrent] = useState(''); const [next, setNext] = useState(''); const [saving, setSaving] = useState(false); const [message, setMessage] = useState<string | null>(null); const [error, setError] = useState<string | null>(null)
  const submit = async (event: React.FormEvent) => { event.preventDefault(); setSaving(true); setError(null); setMessage(null); try { const result = await authService.changePassword(current, next); setMessage(result.detail); setCurrent(''); setNext('') } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not update your password.') } finally { setSaving(false) } }
  return <SettingsPanel eyebrow="Account protection" title="Account Protection" description="Keep your Nexora account secure and manage authentication credentials."><div className="mb-5 flex items-center gap-3 rounded-xl border border-signal/20 bg-signal/5 p-4"><ShieldCheck size={20} className="text-signal" /><div><p className="text-sm font-medium text-white">Password security</p><p className="mt-1 text-xs text-text-faint">Password changes are protected by your authenticated account.</p></div></div><form onSubmit={submit} className="space-y-4"><Field label="Current password"><div className="relative"><input value={current} onChange={(event) => setCurrent(event.target.value)} type={show ? 'text' : 'password'} required placeholder="Current password" /><EyeButton show={show} onClick={() => setShow(!show)} /></div></Field><Field label="New password"><div className="relative"><input value={next} onChange={(event) => setNext(event.target.value)} type={show ? 'text' : 'password'} minLength={8} required placeholder="At least 8 characters" /><EyeButton show={show} onClick={() => setShow(!show)} /></div></Field>{message && <p className="text-sm text-signal">{message}</p>}{error && <p className="text-sm text-ember">{error}</p>}<Button type="submit" disabled={saving} icon={saving ? <Loader2 size={15} className="animate-spin" /> : <LockKeyhole size={15} />}>{saving ? 'Updating…' : 'Update password'}</Button></form><div className="mt-7 rounded-xl border border-white/10 bg-white/[.03] p-4"><div className="flex items-center gap-2"><ShieldCheck size={16} className="text-text-faint" /><p className="text-sm text-white">Active sessions</p></div><p className="mt-1 text-xs text-text-faint">Session management is not yet exposed by the backend.</p></div></SettingsPanel>
}

function IntegrationsPanel() { const [keys, setKeys] = useState<APIKeyItem[]>([]); const [loading, setLoading] = useState(true); const [creating, setCreating] = useState(false); const [newKey, setNewKey] = useState<string | null>(null); useEffect(() => { apiKeysService.list().then(setKeys).catch(() => setKeys([])).finally(() => setLoading(false)) }, []); const createKey = async () => { setCreating(true); try { const created = await apiKeysService.create(); setKeys((current) => [created, ...current]); setNewKey(created.key || null) } finally { setCreating(false) } }; const revoke = async (id: string) => { await apiKeysService.revoke(id); setKeys((current) => current.filter((key) => key.id !== id)) }; return <SettingsPanel eyebrow="Developer surface" title="API & Integrations" description="Connect Nexora to your applications, agents, and automated workflows."><div className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><div className="rounded-xl bg-nova/10 p-2.5 text-nova"><Code2 size={18} /></div><div><h3 className="text-base font-medium text-white">API access</h3><p className="mt-1 text-sm leading-6 text-text-faint">Keys are shown only once when created. Store the raw value securely.</p></div></div><Button variant="secondary" size="sm" onClick={() => void createKey()} disabled={creating}>{creating ? 'Creating…' : 'Create key'}</Button></div>{newKey && <div className="mt-4 rounded-xl border border-signal/20 bg-signal/5 p-3"><p className="text-xs text-signal">Copy this key now. It will not be shown again.</p><code className="mt-2 block break-all text-xs text-white">{newKey}</code></div>}<div className="mt-4 space-y-2">{loading ? <p className="text-xs text-text-faint">Loading keys…</p> : keys.map((key) => <div key={key.id} className="flex items-center gap-3 rounded-lg border border-white/10 p-3"><KeyRound size={15} className="text-nova" /><code className="flex-1 text-xs text-text-muted">{key.prefix}••••</code><button type="button" onClick={() => void revoke(key.id)} className="text-xs text-ember hover:text-white">Revoke</button></div>)}</div></div><div className="mt-5 grid gap-3 sm:grid-cols-3">{[['Webhooks', Bell], ['Agent integrations', Bot], ['AI orchestration', Sparkles]].map(([label, Icon]) => <div key={String(label)} className="rounded-xl border border-white/10 p-4"><Icon size={16} className="text-text-faint" /><p className="mt-3 text-xs text-text-muted">{String(label)}</p><p className="mt-1 text-[0.65rem] text-text-faint">Integration endpoint ready</p></div>)}</div></SettingsPanel> }

function SettingsPanel({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children: React.ReactNode }) { return <Card className="overflow-hidden"><div className="border-b border-white/10 bg-[linear-gradient(135deg,#151d2a,#111722)] p-5 md:p-7"><p className="text-xs font-mono uppercase tracking-[0.16em] text-signal">{eyebrow}</p><h2 className="mt-2 font-display text-2xl font-semibold text-white">{title}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-text-muted">{description}</p></div><div className="p-5 md:p-7">{children}</div></Card> }
function PanelTitle({ title, description }: { title: string; description: string }) { return <div className="mb-4"><h3 className="text-sm font-medium text-white">{title}</h3><p className="mt-1 text-xs text-text-faint">{description}</p></div> }
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block text-xs font-medium text-text-muted">{label}<span className="mt-2 block [&>input]:w-full [&>input]:rounded-xl [&>input]:border [&>input]:border-white/10 [&>input]:bg-surface-2 [&>input]:px-3.5 [&>input]:py-2.5 [&>input]:text-sm [&>input]:text-text [&>input]:outline-none [&>input:focus]:border-nova/60 [&>select]:w-full [&>select]:rounded-xl [&>select]:border [&>select]:border-white/10 [&>select]:bg-surface-2 [&>select]:px-3.5 [&>select]:py-2.5 [&>select]:text-sm [&>select]:text-text [&>select]:outline-none">{children}</span></label> }
function EyeButton({ show, onClick }: { show: boolean; onClick: () => void }) { return <button type="button" onClick={onClick} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-text-faint hover:text-white" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</button> }
