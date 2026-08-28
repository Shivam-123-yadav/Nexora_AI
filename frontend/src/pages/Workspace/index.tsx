import { useEffect, useState, useCallback, useRef } from 'react'
import { Sparkles, Plus, ArrowUp, ArrowDown } from 'lucide-react'
import ThreadList from '@/components/chat/ThreadList'
import MessageBubble from '@/components/chat/MessageBubble'
import Composer from '@/components/chat/Composer'
import { chatService } from '@/services/chat'
import { ApiError } from '@/services/api'
import type { ChatMessage, ChatThread } from '@/types'

export default function Workspace() {
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [threadsLoading, setThreadsLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messagesRef = useRef<HTMLDivElement>(null)

  const loadThreads = useCallback(async (selectId?: string) => {
    setThreadsLoading(true)
    try {
      const list = await chatService.listThreads()
      setThreads(list)
      if (selectId) setActiveId(selectId)
      else if (!activeId && list.length > 0) setActiveId(list[0].id)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load chats.')
    } finally {
      setThreadsLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    loadThreads()
  }, [loadThreads])

  useEffect(() => {
    if (!activeId) {
      setMessages([])
      return
    }
    let cancelled = false
    setMessagesLoading(true)
    chatService
      .getMessages(activeId)
      .then((msgs) => {
        if (!cancelled) setMessages(msgs)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Could not load messages.')
      })
      .finally(() => {
        if (!cancelled) setMessagesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [activeId])

  const handleNewThread = async () => {
    try {
      const thread = await chatService.createThread()
      setThreads((prev) => [thread, ...prev])
      setActiveId(thread.id)
      setMessages([])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create a new chat.')
    }
  }

  const handleDeleteThread = async (threadId: string) => {
    if (!window.confirm('Delete this chat?')) return
    try {
      await chatService.deleteThread(threadId)
      const remaining = threads.filter((thread) => thread.id !== threadId)
      setThreads(remaining)
      if (activeId === threadId) {
        setActiveId(remaining[0]?.id ?? null)
        setMessages([])
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete that chat.')
    }
  }

  const scrollMessages = (direction: 'top' | 'bottom') => {
    messagesRef.current?.scrollTo({ top: direction === 'top' ? 0 : messagesRef.current.scrollHeight, behavior: 'smooth' })
  }

  useEffect(() => {
    if (!messagesLoading) scrollMessages('bottom')
  }, [messages, messagesLoading])

  const handleSend = async (text: string, documentId?: string) => {
    setError(null)
    let threadId = activeId
    if (!threadId) {
      try {
        const thread = await chatService.createThread(text.slice(0, 60))
        setThreads((prev) => [thread, ...prev])
        threadId = thread.id
        setActiveId(thread.id)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not start a new chat.')
        return
      }
    }

    const optimisticUserMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimisticUserMsg])
    setSending(true)
    try {
      const assistantMsg = await chatService.sendMessage(threadId, text, documentId)
      setMessages((prev) => [...prev, assistantMsg])
      loadThreads(threadId)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send that message.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex">
      <ThreadList
        threads={threads}
        activeId={activeId}
        onSelect={setActiveId}
        onDelete={handleDeleteThread}
        loading={threadsLoading}
      />

      <div className="flex-1 flex flex-col h-[calc(100vh-4rem)]">
        <div ref={messagesRef} className="relative flex-1 overflow-y-auto px-4 md:px-6 py-6">
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="flex items-center justify-between gap-2 text-xs text-text-faint">
              <span className="flex items-center gap-2">
                <Sparkles size={12} className="text-signal" />
                {activeId ? 'Chatting with Nexora' : 'Start a new conversation'}
              </span>
              <button
                onClick={handleNewThread}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-nova hover:bg-white/5 transition-colors"
              >
                <Plus size={12} /> New chat
              </button>
            </div>
            {error && <p className="text-sm text-ember">{error}</p>}
            {messagesLoading && <p className="text-sm text-text-faint">Loading messages…</p>}
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {sending && <p className="text-xs text-text-faint">Nexora is thinking…</p>}
          </div>
          <div className="sticky bottom-2 ml-auto flex w-fit flex-col gap-1 rounded-lg border border-border bg-surface/90 p-1 shadow-lg backdrop-blur">
            <button
              type="button"
              onClick={() => scrollMessages('top')}
              className="flex h-8 w-8 items-center justify-center rounded-md text-text-faint hover:bg-white/5 hover:text-text"
              aria-label="Scroll to top"
              title="Scroll to top"
            >
              <ArrowUp size={15} />
            </button>
            <button
              type="button"
              onClick={() => scrollMessages('bottom')}
              className="flex h-8 w-8 items-center justify-center rounded-md text-text-faint hover:bg-white/5 hover:text-text"
              aria-label="Scroll to bottom"
              title="Scroll to bottom"
            >
              <ArrowDown size={15} />
            </button>
          </div>
        </div>
        <Composer onSend={handleSend} />
      </div>
    </div>
  )
}
