import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { LifeBuoy, Plus } from 'lucide-react'
import Button from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { supportService, type SupportTicket } from '@/services/support'

export default function Support() {
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const load = () => void supportService.list().then((data) => setTickets(data.results)).catch(() => setMessage('Unable to load support tickets.'))
  useEffect(load, [])
  const submit = async (event: FormEvent) => { event.preventDefault(); if (!subject.trim() || !description.trim()) return; await supportService.create({ subject, description, category: 'other', priority: 'medium' }); setSubject(''); setDescription(''); setMessage('Ticket created.'); load() }
  return <section className="mx-auto max-w-5xl px-5 py-8 md:px-8"><div className="mb-6"><p className="text-xs uppercase tracking-[0.18em] text-nova">Help center</p><h1 className="mt-2 font-display text-3xl font-semibold text-white">Support</h1><p className="mt-2 text-sm text-text-muted">Create a private support ticket and follow its progress.</p></div><div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]"><Card className="p-5"><h2 className="font-display text-xl font-semibold text-white">New ticket</h2><form className="mt-4 space-y-3" onSubmit={(event) => void submit(event)}><input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-white" /><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the issue" rows={6} className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-white" /><Button type="submit" icon={<Plus size={15} />}>Create ticket</Button>{message && <p className="text-xs text-text-muted">{message}</p>}</form></Card><div className="space-y-3">{tickets.map((ticket) => <Card key={ticket.id} className="p-4"><div className="flex items-start gap-3"><LifeBuoy size={17} className="mt-1 text-signal" /><div className="min-w-0"><p className="font-medium text-white">{ticket.subject}</p><p className="mt-1 text-sm text-text-muted">{ticket.description}</p><p className="mt-3 text-xs text-text-faint">{ticket.status.replace('_', ' ')} · {ticket.priority} · {new Date(ticket.updated_at).toLocaleString()}</p></div></div></Card>)}{!tickets.length && <p className="py-12 text-center text-sm text-text-faint">No tickets yet.</p>}</div></div></section>
}