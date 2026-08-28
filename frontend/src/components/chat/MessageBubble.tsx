import { Bot, CheckCircle2 } from 'lucide-react'
import { clsx } from 'clsx'
import type { ChatMessage } from '@/types'
import { useAuth } from '@/contexts/AuthContext'

export default function MessageBubble({ message }: { message: ChatMessage }) {
  const { user } = useAuth()
  const isUser = message.role === 'user'

  return (
    <div className={clsx('flex gap-3', isUser && 'flex-row-reverse')}>
      <div
        className={clsx(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
          isUser ? 'text-white' : 'bg-surface-2 text-nova border border-border',
        )}
        style={isUser ? { backgroundColor: user?.avatarColor } : undefined}
      >
        {isUser ? (user?.name ?? '').split(' ').map((n) => n[0]).join('') : <Bot size={15} />}
      </div>
      <div className={clsx('max-w-[75%] flex flex-col', isUser && 'items-end')}>
        {!isUser && message.agent && (
          <span className="mb-1 text-[0.68rem] font-medium text-nova">{message.agent}</span>
        )}
        <div
          className={clsx(
            'rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap',
            isUser ? 'bg-nova text-white rounded-tr-sm' : 'bg-surface border border-border text-text rounded-tl-sm',
          )}
        >
          {message.content}
        </div>
        {!isUser && (
          <span className="mt-1.5 flex items-center gap-1 text-[0.65rem] text-text-faint">
            <CheckCircle2 size={11} className="text-signal" /> Verified by Critic Agent
          </span>
        )}
      </div>
    </div>
  )
}
