import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Bot, CheckCircle2, FileText, Copy, Share2, Edit2, Check, X, ArrowUp, Sparkles, Play } from 'lucide-react'
import { clsx } from 'clsx'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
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

function StructuredCopy({ children, label }: { children: ReactNode; label: string }) {
  const sectionRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const text = sectionRef.current?.innerText.trim()
    if (!text) return

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch (err) {
      console.error(`Failed to copy ${label.toLowerCase()}:`, err)
    }
  }

  return (
    <div ref={sectionRef} className="assistant-structured-section group/structured relative">
      {children}
      <button
        type="button"
        onClick={handleCopy}
        title={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
        aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
        className="absolute right-2 top-2 flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface-2/95 px-2 text-[0.62rem] font-medium text-text-faint opacity-0 shadow-md transition-all hover:border-nova/50 hover:text-text group-hover/structured:opacity-100 focus:opacity-100"
      >
        {copied ? <Check size={12} className="text-signal" /> : <Copy size={12} />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  )
}

function ResponseHeading({ level, children }: { level: 1 | 2 | 3 | 4; children: ReactNode }) {
  const content = (
    <>
      <span className="assistant-section-marker" />
      {children}
    </>
  )

  if (level === 1) return <h1 className="assistant-section-heading">{content}</h1>
  if (level === 2) return <h2 className="assistant-section-heading">{content}</h2>
  if (level === 3) return <h3 className="assistant-section-heading">{content}</h3>
  return <h4 className="assistant-section-heading">{content}</h4>
}

const getSafeMarkdownPreview = (content: string) => {
  const fenceCount = (content.match(/```/g) ?? []).length
  if (fenceCount % 2 !== 0) {
    return `${content.trimEnd()}\n\`\`\``
  }
  return content
}

export default function MessageBubble({
  message,
  onResend,
  onContentProgress,
  animate = false,
}: {
  message: ChatMessage
  onResend?: (content: string) => Promise<void>
  onContentProgress?: () => void
  animate?: boolean
}) {
  const { user } = useAuth()
  const isUser = message.role === 'user'
  const timeLabel = formatTimestamp(message.createdAt)
  const [isHovered, setIsHovered] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(message.content)
  const [isSending, setIsSending] = useState(false)
  const [visibleContent, setVisibleContent] = useState(message.content)
  const [isPaused, setIsPaused] = useState(false)
  const isPausedRef = useRef(false)
  const revealPositionRef = useRef(message.content.length)
  const revealTimerRef = useRef<number | null>(null)
  const pauseTimerRef = useRef<number | null>(null)
  const isRevealing = animate && !isUser && visibleContent.length < message.content.length && !isPaused
  const progressCallbackRef = useRef(onContentProgress)

  const clearRevealTimers = () => {
    if (revealTimerRef.current !== null) {
      window.clearInterval(revealTimerRef.current)
      revealTimerRef.current = null
    }
    if (pauseTimerRef.current !== null) { 
      window.clearTimeout(pauseTimerRef.current)
      pauseTimerRef.current = null
    }
  }

  useEffect(() => {
    progressCallbackRef.current = onContentProgress
  }, [onContentProgress])

  useEffect(() => {
    clearRevealTimers()

    if (isUser || !animate) {
      setVisibleContent(message.content)
      setIsPaused(false)
      isPausedRef.current = false
      revealPositionRef.current = message.content.length
      return
    }

    isPausedRef.current = false
    setIsPaused(false)
    setVisibleContent('')
    revealPositionRef.current = 0

    const totalLength = message.content.length
    let position = 0

    const revealNextChunk = () => {
      if (isPausedRef.current || position >= totalLength) {
        clearRevealTimers()
        return
      }

      position = Math.min(position + 8, totalLength)
      revealPositionRef.current = position
      setVisibleContent(message.content.slice(0, position))
      progressCallbackRef.current?.()

      if (position >= totalLength) {
        clearRevealTimers()
        isPausedRef.current = false
        setIsPaused(false)
      }
    }

    revealTimerRef.current = window.setInterval(revealNextChunk, 18)

    return () => {
      clearRevealTimers()
    }
  }, [animate, isUser, message.content])

  const continueResponse = () => {
    if (isUser || !animate || revealPositionRef.current >= message.content.length) return
    if (!isPaused) return

    clearRevealTimers()
    isPausedRef.current = false
    setIsPaused(false)

    let position = revealPositionRef.current
    const totalLength = message.content.length

    const revealNextChunk = () => {
      if (isPausedRef.current || position >= totalLength) {
        clearRevealTimers()
        return
      }

      position = Math.min(position + 8, totalLength)
      revealPositionRef.current = position
      setVisibleContent(message.content.slice(0, position))
      progressCallbackRef.current?.()

      if (position >= totalLength) {
        clearRevealTimers()
        isPausedRef.current = false
        setIsPaused(false)
      }
    }

    revealTimerRef.current = window.setInterval(revealNextChunk, 18)
  }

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
      <div className="mb-3 flex items-center gap-3 text-[0.68rem] font-medium tracking-wide text-text-faint">
        <span className="h-px flex-1 bg-border-soft" />
        <span>{timeLabel}</span>
        <span className="h-px flex-1 bg-border-soft" />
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

        <div className={clsx('min-w-0 max-w-[92%] flex flex-col sm:max-w-[84%]', isUser && 'items-end')}>
          {!isUser && message.agent && (
            <span className="mb-1.5 inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-nova">
              <span className="h-1.5 w-1.5 rounded-full bg-signal shadow-[0_0_8px_rgba(51,230,200,0.8)]" />
              {message.agent}
            </span>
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
                'group relative rounded-[20px] px-4 py-3.5 text-sm leading-relaxed whitespace-pre-wrap transition-[border-color,box-shadow] duration-200 sm:px-5',
                isUser
                  ? 'bg-[#8b5cf6] text-white shadow-[0_10px_28px_rgba(139,92,246,0.28)] rounded-tr-[10px] hover:shadow-[0_12px_34px_rgba(139,92,246,0.36)]'
                  : 'assistant-response-surface border border-border text-text rounded-tl-[10px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] hover:border-nova/35',
              )}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              {!isUser && (
                <div className="mb-3 flex items-center justify-between gap-4 border-b border-border-soft pb-2.5">
                  <div className="flex min-w-0 items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-text-muted">
                    <span className="flex h-5 w-5 items-center justify-center rounded-md bg-nova-soft text-nova">
                      <Sparkles size={11} />
                    </span>
                    <span>Nexora response</span>
                  </div>
                  <span className="flex shrink-0 items-center gap-1.5 text-[0.62rem] font-medium normal-case tracking-normal text-text-faint">
                    <span className="h-1.5 w-1.5 rounded-full bg-signal" /> Ready
                  </span>
                </div>
              )}

              {isUser ? (
                <div className="break-words">{message.content}</div>
              ) : (
                <div className="assistant-markdown break-words">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ children }) => <ResponseHeading level={1}>{children}</ResponseHeading>,
                      h2: ({ children }) => <ResponseHeading level={2}>{children}</ResponseHeading>,
                      h3: ({ children }) => <ResponseHeading level={3}>{children}</ResponseHeading>,
                      h4: ({ children }) => <ResponseHeading level={4}>{children}</ResponseHeading>,
                      pre: ({ children }) => <StructuredCopy label="Code">{<pre>{children}</pre>}</StructuredCopy>,
                      table: ({ children }) => <StructuredCopy label="Table">{<table>{children}</table>}</StructuredCopy>,
                    }}
                  >
                    {getSafeMarkdownPreview(visibleContent)}
                  </ReactMarkdown>
                </div>
              )}

              {isRevealing && (
                <span className="mt-3 inline-flex items-center gap-1.5 text-[0.65rem] text-text-faint">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" /> Writing response...
                </span>
              )}

              {isPaused && (
                <button
                  type="button"
                  onClick={continueResponse}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-nova/40 bg-nova-soft px-3 py-2 text-xs font-semibold text-text transition-colors hover:border-nova hover:bg-nova/20"
                >
                  <Play size={12} className="fill-current text-nova" />
                  Continue response
                </button>
              )}

              {isHovered && (
                <div className={clsx('absolute -bottom-11 z-10 flex items-center gap-1 rounded-xl border border-border bg-surface/95 px-1.5 py-1.5 shadow-xl backdrop-blur-sm', isUser ? 'right-0' : 'left-0')}>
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


