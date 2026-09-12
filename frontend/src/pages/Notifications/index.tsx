import { useEffect, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { notificationsService, type NotificationItem } from '@/services/notifications'

export default function Notifications() {
  const [items, setItems] = useState<NotificationItem[]>([])
  useEffect(() => { void notificationsService.list().then(setItems) }, [])
  const markAll = async () => { await notificationsService.markAllRead(); setItems((current) => current.map((item) => ({ ...item, is_read: true }))) }
  const markRead = async (item: NotificationItem) => { if (!item.is_read) { await notificationsService.markRead(item.id); setItems((current) => current.map((row) => row.id === item.id ? { ...row, is_read: true } : row)) } }
  return <section className="mx-auto max-w-4xl px-5 py-8 md:px-8"><div className="mb-6 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[0.18em] text-nova">Account</p><h1 className="mt-2 font-display text-3xl font-semibold text-white">Notifications</h1></div><Button variant="ghost" size="sm" icon={<CheckCheck size={15} />} onClick={() => void markAll()}>Mark all read</Button></div><div className="space-y-3">{items.map((item) => <Card key={item.id} className={`p-4 ${item.is_read ? 'opacity-70' : 'border-nova/40'}`}><button type="button" className="w-full text-left" onClick={() => void markRead(item)}><div className="flex gap-3"><Bell size={17} className="mt-1 shrink-0 text-signal" /><div><p className="font-medium text-white">{item.title}</p><p className="mt-1 text-sm text-text-muted">{item.message}</p><p className="mt-2 text-xs text-text-faint">{new Date(item.created_at).toLocaleString()}</p></div></div></button></Card>)}{!items.length && <p className="py-16 text-center text-sm text-text-faint">No notifications yet.</p>}</div></section>
}