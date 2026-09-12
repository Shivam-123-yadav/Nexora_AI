import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, Inbox } from 'lucide-react'
import { clsx } from 'clsx'
import { Card } from '@/components/ui/Card'

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div><p className="text-[0.68rem] font-mono uppercase tracking-[0.2em] text-signal">{eyebrow || 'Admin console'}</p><h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm text-text-muted">{description}</p>}</div>
    {action}
  </div>
}

export function StatCard({ label, value, icon, trend, trendLabel, tone = 'nova' }: { label: string; value: ReactNode; icon: ReactNode; trend?: number | null; trendLabel?: string; tone?: 'nova' | 'signal' | 'ember' }) {
  const toneClass = { nova: 'bg-nova/12 text-[#c9baff]', signal: 'bg-signal/10 text-signal', ember: 'bg-ember/10 text-ember' }[tone]
  return <Card className="group relative overflow-hidden p-4 transition duration-200 hover:-translate-y-0.5 hover:border-nova/30 hover:shadow-[0_12px_32px_-20px_#7c5cfc] sm:p-5"><div className="flex items-start justify-between"><p className="text-xs font-medium text-text-faint">{label}</p><span className={clsx('flex h-8 w-8 items-center justify-center rounded-lg', toneClass)}>{icon}</span></div><p className="mt-4 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{value}</p>{trend !== undefined && <div className="mt-2 flex items-center gap-1 text-xs"><span className={trend !== null && trend >= 0 ? 'text-signal' : 'text-text-faint'}>{trend === null ? 'No comparison' : <>{trend >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(trend)}%</>}</span><span className="text-text-faint">{trendLabel || 'vs previous period'}</span></div>}</Card>
}

export function ChartCard({ title, subtitle, children, action }: { title: string; subtitle?: string; children: ReactNode; action?: ReactNode }) {
  return <Card className="p-4 sm:p-5"><div className="mb-5 flex items-start justify-between gap-3"><div><h2 className="font-display text-base font-semibold text-white">{title}</h2>{subtitle && <p className="mt-1 text-xs text-text-faint">{subtitle}</p>}</div>{action}</div>{children}</Card>
}

export function MiniBars({ values, labels, color = 'bg-nova' }: { values: number[]; labels?: string[]; color?: string }) {
  const max = Math.max(...values, 1)
  return <div className="flex h-36 items-end gap-2 sm:gap-3">{values.map((value, index) => <div key={`${labels?.[index] || index}-${value}`} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className={clsx('w-full max-w-8 rounded-t-md opacity-80 transition hover:opacity-100', color)} style={{ height: `${Math.max(8, value / max * 100)}%` }} title={`${labels?.[index] || 'Period'}: ${value}`} /><span className="text-[0.62rem] text-text-faint">{labels?.[index] || index + 1}</span></div>)}</div>
}

export function LineChart({ values, labels, color = '#7c5cfc', formatValue = (value) => String(value) }: { values: number[]; labels: string[]; color?: string; formatValue?: (value: number) => string }) {
  if (!values.length || values.every((value) => value === 0)) return <EmptyState message="Not enough data for this period." />
  const width = 640
  const height = 190
  const padding = { top: 18, right: 18, bottom: 28, left: 12 }
  const max = Math.max(...values, 1)
  const points = values.map((value, index) => `${padding.left + (index / Math.max(values.length - 1, 1)) * (width - padding.left - padding.right)},${height - padding.bottom - (value / max) * (height - padding.top - padding.bottom)}`).join(' ')
  return <div className="min-w-0"><div className="h-48 w-full"><svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="h-full w-full overflow-visible" role="img" aria-label="Analytics trend chart"><defs><linearGradient id={`chart-fill-${color.replace('#', '')}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.28" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs><polyline points={`${padding.left},${height - padding.bottom} ${points} ${width - padding.right},${height - padding.bottom}`} fill={`url(#chart-fill-${color.replace('#', '')})`} stroke="none" /><line x1={padding.left} x2={width - padding.right} y1={height - padding.bottom} y2={height - padding.bottom} stroke="#ffffff14" /><polyline points={points} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{values.map((value, index) => { const [x, y] = points.split(' ')[index].split(','); return <g key={`${labels[index]}-${value}`}><circle cx={x} cy={y} r="4" fill="#0d0e17" stroke={color} strokeWidth="2"><title>{`${labels[index]}: ${formatValue(value)}`}</title></circle></g> })}</svg></div><div className="flex justify-between gap-2 text-[0.62rem] text-text-faint">{labels.map((label) => <span key={label}>{label}</span>)}</div></div>
}

export function HorizontalBars({ rows, color = 'bg-nova' }: { rows: Array<{ label: string; value: number }>; color?: string }) {
  if (!rows.length || rows.every((row) => row.value === 0)) return <EmptyState message="No usage data available." />
  const max = Math.max(...rows.map((row) => row.value), 1)
  return <div className="space-y-3">{rows.map((row) => <div key={row.label}><div className="mb-1.5 flex justify-between gap-3 text-xs"><span className="capitalize text-text-muted">{row.label}</span><span className="font-mono text-text-faint">{row.value.toLocaleString()}</span></div><div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className={clsx('h-full rounded-full transition-all', color)} style={{ width: `${Math.max(3, row.value / max * 100)}%` }} /></div></div>)}</div>
}

export function DonutChart({ values, labels, colors = ['#7c5cfc', '#33e6c8', '#ff8a5c'] }: { values: number[]; labels: string[]; colors?: string[] }) {
  const total = values.reduce((sum, value) => sum + value, 0)
  if (!total) return <EmptyState message="No data available." />
  let offset = 0
  const radius = 42
  const circumference = 2 * Math.PI * radius
  return <div className="flex items-center gap-5"><svg viewBox="0 0 100 100" className="h-32 w-32 -rotate-90 shrink-0" role="img" aria-label="Distribution chart"><circle cx="50" cy="50" r={radius} fill="none" stroke="#ffffff0d" strokeWidth="12" />{values.map((value, index) => { const length = value / total * circumference; const circle = <circle key={labels[index]} cx="50" cy="50" r={radius} fill="none" stroke={colors[index % colors.length]} strokeWidth="12" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset} />; offset += length; return circle })}</svg><div className="space-y-2">{labels.map((label, index) => <div key={label} className="flex items-center gap-2 text-xs"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} /><span className="text-text-muted">{label}</span><span className="ml-auto font-mono text-text-faint">{values[index].toLocaleString()}</span></div>)}</div></div>
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase()
  const tone = normalized.includes('success') || normalized.includes('active') || normalized === 'paid' || normalized === 'healthy' ? 'signal' : normalized.includes('fail') || normalized.includes('error') || normalized.includes('suspend') ? 'ember' : 'nova'
  return <span className={clsx('inline-flex rounded-full border px-2 py-0.5 text-[0.68rem] font-medium capitalize', tone === 'signal' && 'border-signal/25 bg-signal/10 text-signal', tone === 'ember' && 'border-ember/25 bg-ember/10 text-ember', tone === 'nova' && 'border-nova/25 bg-nova/10 text-[#c9baff]')}>{status.replaceAll('_', ' ')}</span>
}

export function EmptyState({ message = 'No records available.' }: { message?: string }) { return <div className="flex min-h-40 flex-col items-center justify-center gap-2 text-center"><Inbox size={22} className="text-text-faint" /><p className="text-sm text-text-faint">{message}</p></div> }

export function LoadingSkeleton() { return <div className="h-28 animate-pulse rounded-2xl border border-border-soft bg-white/[0.035]" /> }
