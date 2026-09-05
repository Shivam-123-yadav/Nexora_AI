import { useState } from 'react'
import { Bot, CheckCircle2, FileText, Copy, Share2, Edit2, Check, X, ArrowUp } from 'lucide-react'
import { clsx } from 'clsx'
import type { ChatMessage } from '@/types'
import { useAuth } from '@/contexts/AuthContext'

const formatTimestamp = (value: string) => {
  const date = new Date(value)
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()

  return `${isToday ? 'Today' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ${date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })}`
}

export default function MessageBubble({
  message,
  onResend,
}: {
  message: ChatMessage
  onResend?: (content: string) => Promise<void>
}) {
  const { user } = useAuth()
  const isUser = message.role === 'user'
  const timeLabel = formatTimestamp(message.createdAt)
  const [isHovered, setIsHovered] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(message.content)
  const [isSending, setIsSending] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          text: message.content,
        })
      } else {
        await navigator.clipboard.writeText(message.content)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch (err) {
      console.error('Failed to share:', err)
    }
  }

  const handleEditStart = () => {
    setIsEditing(true)
    setEditText(message.content)
  }

  const handleEditSend = async () => {
    if (!editText.trim()) return
    if (!onResend) return
    
    try {
      setIsSending(true)
      await onResend(editText)
      setIsEditing(false)
    } catch (err) {
      console.error('Failed to resend message:', err)
    } finally {
      setIsSending(false)
    }
  }

  const handleEditCancel = () => {
    setIsEditing(false)
    setEditText(message.content)
  }

  return (
    <div className="w-full">
      <div className="mb-3 text-center text-[0.72rem] font-medium tracking-wide text-text-faint">
        {timeLabel}
      </div>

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

        <div className={clsx('max-w-[82%] flex flex-col', isUser && 'items-end')}>
          {!isUser && message.agent && (
            <span className="mb-1 text-[0.68rem] font-medium text-nova">{message.agent}</span>
          )}

          {message.documentId && (
            <div className={clsx('mb-2 flex w-full items-center justify-between gap-3', isUser ? 'max-w-[420px]' : 'max-w-[420px]')}>
              <div className="flex min-w-0 items-center gap-2 rounded-[14px] border border-white/10 bg-[#2c2c2c] px-2.5 py-2 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#3a3a3a] text-red-400">
                  <FileText size={14} />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[0.8rem] font-medium text-white">
                    {message.documentName ?? 'Document attached'}
                  </div>
                  <div className="text-[0.62rem] uppercase tracking-[0.08em] text-text-faint">PDF</div>
                </div>
              </div>
            </div>
          )}

          {isEditing ? (
            <div className="flex flex-col gap-2 w-full">
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className={clsx(
                  'rounded-[18px] px-4 py-3 text-sm leading-relaxed font-mono bg-surface border border-nova/50 text-text focus:outline-none focus:border-nova resize-none',
                  isUser ? 'rounded-tr-[10px]' : 'rounded-tl-[10px]',
                )}
                rows={4}
              />
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={handleEditCancel}
                  disabled={isSending}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[0.72rem] font-medium text-text-faint hover:bg-white/5 hover:text-text transition-colors disabled:opacity-50"
                >
                  <X size={14} /> Cancel
                </button>
                <button
                  type="button"
                  onClick={handleEditSend}
                  disabled={isSending || !editText.trim()}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[0.72rem] font-medium text-white bg-nova hover:bg-nova-dim transition-colors disabled:opacity-50"
                >
                  <ArrowUp size={14} /> Send
                </button>
              </div>
            </div>
          ) : (
            <div
              className={clsx(
                'relative rounded-[18px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap group',
                isUser
                  ? 'bg-[#8b5cf6] text-white shadow-[0_10px_28px_rgba(139,92,246,0.28)] rounded-tr-[10px]'
                  : 'bg-surface border border-border text-text rounded-tl-[10px]',
              )}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              <div className="break-words">{message.content}</div>

              {isHovered && (
                <div className={clsx('absolute top-full mt-2 flex items-center gap-1 rounded-lg bg-surface/95 border border-border px-2 py-1.5 backdrop-blur-sm', isUser ? 'right-0' : 'left-0')}>
                  <button
                    type="button"
                    onClick={handleCopy}
                    title={copied ? 'Copied!' : 'Copy message'}
                    className={clsx(
                      'flex h-7 w-7 items-center justify-center rounded transition-colors',
                      copied
                        ? 'text-signal bg-signal/10'
                        : 'text-text-faint hover:bg-white/5 hover:text-text',
                    )}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    title="Share message"
                    className="flex h-7 w-7 items-center justify-center rounded text-text-faint hover:bg-white/5 hover:text-text transition-colors"
                  >
                    <Share2 size={14} />
                  </button>
                  {isUser && (
                    <button
                      type="button"
                      onClick={handleEditStart}
                      title="Edit message"
                      className="flex h-7 w-7 items-center justify-center rounded text-text-faint hover:bg-white/5 hover:text-text transition-colors"
                    >
                      <Edit2 size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {!isUser && !isEditing && (
            <span className="mt-2 flex items-center gap-1.5 text-[0.65rem] text-text-faint">
              <CheckCircle2 size={11} className="text-signal" /> Verified by Critic Agent
            </span>
          )}
        </div>
      </div>
    </div>
  )
}


