import { useEffect, useState, useCallback, useRef } from 'react'
import { Activity, ArrowDown, ArrowUp, Bot, FileText, History, MoreHorizontal, Plus, Search, Sparkles, Upload, Workflow, X, Zap } from 'lucide-react'
import ThreadList from '@/components/chat/ThreadList.tsx'
import MessageBubble from '@/components/chat/MessageBubble'
import Composer from '@/components/chat/Composer'
import { chatService } from '@/services/chat'
import { ApiError } from '@/services/api'
import { projectsService } from '@/services/projects'
import { documentsService } from '@/services/documents'
import { agentsService } from '@/services/agents'
import type { ChatMessage, ChatThread, DocumentItem, ProjectSummary } from '@/types'
import type { AgentDef } from '@/constants/agents'
import { useAuth } from '@/contexts/AuthContext'

export default function Workspace({ projectId }: { projectId?: string }) {
  const { user } = useAuth()
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [threadsLoading, setThreadsLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState<ChatThread | null>(null)
  const [animatedMessageIds, setAnimatedMessageIds] = useState<Set<string>>(new Set())
  const [showJumpToLatest, setShowJumpToLatest] = useState(false)
  const [project, setProject] = useState<ProjectSummary | null>(null)
  const [contextDocuments, setContextDocuments] = useState<DocumentItem[]>([])
  const [contextAgents, setContextAgents] = useState<AgentDef[]>([])
  const [contextOpen, setContextOpen] = useState(false)
  const [composerPrompt, setComposerPrompt] = useState('')
  const messagesRef = useRef<HTMLDivElement>(null)
  const shouldFollowLatestRef = useRef(true)

  const loadThreads = useCallback(async (selectId?: string) => {
    setThreadsLoading(true)
    try {
      const list = await chatService.listThreads(projectId)
      setThreads(list)
      if (selectId) setActiveId(selectId)
      else if (!activeId && list.length > 0) setActiveId(list[0].id)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load chats.')
    } finally {
      setThreadsLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  useEffect(() => {
    loadThreads()
  }, [loadThreads])

  useEffect(() => {
    let cancelled = false
    const loadContext = async () => {
      const requests = projectId
        ? await Promise.allSettled([projectsService.get(projectId), documentsService.list(projectId), agentsService.list()])
        : await Promise.allSettled([Promise.resolve(null), documentsService.list(), agentsService.list()])
      if (cancelled) return
      const [projectResult, documentsResult, agentsResult] = requests
      if (projectResult.status === 'fulfilled') setProject(projectResult.value)
      if (documentsResult.status === 'fulfilled') setContextDocuments(documentsResult.value)
      if (agentsResult.status === 'fulfilled') setContextAgents(agentsResult.value)
    }
    void loadContext()
    return () => { cancelled = true }
  }, [projectId])

  useEffect(() => {
    if (!activeId) {
      setMessages([])
      setAnimatedMessageIds(new Set())
      return
    }
    let cancelled = false
    setMessagesLoading(true)
    setMessages([])
    setAnimatedMessageIds(new Set())
    shouldFollowLatestRef.current = true
    setShowJumpToLatest(false)
    chatService
      .getMessages(activeId)
      .then((msgs) => {
        if (!cancelled) {
          setMessages(msgs)
          setAnimatedMessageIds(new Set())
        }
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
      const thread = await chatService.createThread(undefined, projectId)
      setThreads((prev) => [thread, ...prev])
      setActiveId(thread.id)
      setMessages([])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create a new chat.')
    }
  }

  const handleDeleteThreadRequest = (threadId: string) => {
    const thread = threads.find((item) => item.id === threadId)
    if (!thread) return
    setDeleteDialog(thread)
  }

  const handleDeleteThread = async (threadId: string) => {
    setDeleteDialog(null)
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

  const handleTogglePin = (threadId: string) => {
    setThreads((prev) => prev.map((thread) => (
      thread.id === threadId ? { ...thread, pinned: !thread.pinned } : thread
    )))
  }

  const handleToggleArchive = (threadId: string) => {
    const target = threads.find((thread) => thread.id === threadId)
    if (!target) return

    setThreads((prev) => prev.map((thread) => (
      thread.id === threadId ? { ...thread, archived: !thread.archived } : thread
    )))

    if (activeId === threadId) {
      const remaining = threads.filter((thread) => thread.id !== threadId)
      setActiveId(remaining[0]?.id ?? null)
      setMessages([])
    }
  }

  const handleShareThread = async (threadId: string) => {
    const thread = threads.find((item) => item.id === threadId)
    if (!thread) return

    const payload = `${thread.title}\n${thread.preview || 'Shared from Nexora AI'}`

    try {
      if (navigator.share) {
        await navigator.share({
          title: thread.title,
          text: payload,
        })
        return
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not share that chat.')
    }
  }

  const handleRenameThread = async (threadId: string, title: string) => {
    try {
      const updated = await chatService.renameThread(threadId, title)
      setThreads((prev) => prev.map((thread) => (thread.id === threadId ? { ...thread, ...updated } : thread)))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not rename that chat.')
    }
  }

  const scrollMessages = (direction: 'top' | 'bottom') => {
    if (direction === 'bottom') {
      shouldFollowLatestRef.current = true
      setShowJumpToLatest(false)
    }
    messagesRef.current?.scrollTo({ top: direction === 'top' ? 0 : messagesRef.current.scrollHeight, behavior: 'smooth' })
  }

  const keepLatestMessageVisible = () => {
    if (shouldFollowLatestRef.current && messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }
  }

  const handleMessagesScroll = () => {
    const container = messagesRef.current
    if (!container) return

    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight
    const isNearBottom = distanceFromBottom < 80
    shouldFollowLatestRef.current = isNearBottom
    setShowJumpToLatest(!isNearBottom)
  }

  useEffect(() => {
    if (!messagesLoading) scrollMessages('bottom')
  }, [messages, messagesLoading])

  const handleSend = async (text: string, attachment?: { id: string; name: string }) => {
    setError(null)
    const documentId = attachment?.id
    const documentName = attachment?.name
    let threadId = activeId
    if (!threadId) {
      try {
        const thread = await chatService.createThread(text.slice(0, 60), projectId)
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
      documentId,
      documentName,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimisticUserMsg])
    setSending(true)
    try {
      const assistantMsg = await chatService.sendMessage(threadId, text, documentId)
      setMessages((prev) => [...prev, assistantMsg])
      setAnimatedMessageIds((prev) => new Set(prev).add(assistantMsg.id))
      loadThreads(threadId)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send that message.')
    } finally {
      setSending(false)
    }
  }

  const handleResendMessage = async (messageId: string, newContent: string) => {
    if (!activeId) return
    
    setError(null)
    setSending(true)
    try {
      // Find the message index
      const messageIndex = messages.findIndex((m) => m.id === messageId)
      if (messageIndex === -1) return
      
      const originalMsg = messages[messageIndex]
      const documentId = originalMsg?.documentId
      
      // Update message with edited content and remove all messages after it
      setMessages((prev) => {
        // Update the message at the index with new content
        const updated = [...prev.slice(0, messageIndex + 1)]
        updated[messageIndex] = { ...updated[messageIndex], content: newContent }
        return updated
      })
      
      // Send the new message with the edited content
      const assistantMsg = await chatService.sendMessage(activeId, newContent, documentId)
      
      // Add the new response
      setMessages((prev) => [...prev, assistantMsg])
      setAnimatedMessageIds((prev) => new Set(prev).add(assistantMsg.id))
      loadThreads(activeId)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not resend that message.')
    } finally {
      setSending(false)
    }
  }

  const activeThread = threads.find((thread) => thread.id === activeId)
  const creditsExhausted = Boolean(user && !user.isSuperuser && user.credits <= 0)
  const setCanvasPrompt = (prompt: string) => setComposerPrompt(`${prompt} `)

  return (
    <div className="relative flex w-full min-w-0 flex-col lg:flex-row">
      <div className="order-first flex min-w-0 flex-1 flex-col border-b border-border bg-ink/80 backdrop-blur lg:absolute lg:left-72 lg:right-0 lg:top-0 lg:z-20">
        <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-nova-soft text-nova shadow-[0_0_20px_rgba(124,92,252,0.16)]"><Sparkles size={17} /></div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[0.62rem] font-mono uppercase tracking-[0.16em] text-signal"><span className="h-1.5 w-1.5 rounded-full bg-signal" /> Nexora AI <span className="text-text-faint">•</span> Ready</div>
              <p className="truncate text-sm font-medium text-text">{project?.name || activeThread?.title || 'Chat workspace'}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-white/[.03] px-2.5 py-1.5 text-[0.65rem] text-text-faint sm:flex"><Zap size={12} className="text-ember" /> {user ? `${user.credits.toLocaleString('en-IN')} credits` : 'Credits unavailable'}</span>
            <button type="button" onClick={handleNewThread} className="inline-flex items-center gap-1.5 rounded-lg border border-nova/30 bg-nova-soft px-2.5 py-1.5 text-xs text-nova hover:bg-nova/20"><Plus size={13} /> <span className="hidden sm:inline">New chat</span></button>
            <button type="button" onClick={() => setContextOpen((value) => !value)} className="rounded-lg p-2 text-text-faint hover:bg-white/5 hover:text-text" aria-label="Open chat context"><MoreHorizontal size={17} /></button>
          </div>
        </div>
        {contextOpen && <div className="border-t border-border px-4 py-3 md:px-6"><div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 text-[0.68rem] text-text-faint"><span className="font-mono uppercase tracking-wider text-signal">Context</span><span className="rounded-full border border-white/10 bg-white/[.03] px-2.5 py-1">Project: {project?.name || 'Workspace'}</span><span className="rounded-full border border-white/10 bg-white/[.03] px-2.5 py-1">Documents: {contextDocuments.length}</span><span className="rounded-full border border-white/10 bg-white/[.03] px-2.5 py-1">Agents available: {contextAgents.length}</span><span className="rounded-full border border-white/10 bg-white/[.03] px-2.5 py-1">Workflows: ready when needed</span></div></div>}
      </div>
      <div className="flex items-center justify-between border-b border-border px-4 py-2 lg:hidden">
        <span className="flex items-center gap-2 text-xs text-text-faint">
          <History size={14} className="text-nova" /> Chat history
        </span>
        <button
          type="button"
          onClick={() => setMobileHistoryOpen(true)}
          className="rounded-lg border border-border px-2.5 py-1.5 text-xs text-text hover:bg-white/5"
        >
          Open
        </button>
      </div>
      {mobileHistoryOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={() => setMobileHistoryOpen(false)}>
          <div
            className="h-full w-[min(88vw,320px)] border-r border-border bg-ink shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-medium text-text">Chat history</span>
              <button type="button" onClick={() => setMobileHistoryOpen(false)} aria-label="Close chat history">
                <X size={17} className="text-text-faint" />
              </button>
            </div>
            <ThreadList
              threads={threads}
              activeId={activeId}
              onSelect={(id: string) => {
                setActiveId(id)
                setMobileHistoryOpen(false)
              }}
              onDelete={handleDeleteThreadRequest}
              onRename={handleRenameThread}
              onTogglePin={handleTogglePin}
              onToggleArchive={handleToggleArchive}
              onShare={handleShareThread}
              onNewThread={handleNewThread}
              loading={threadsLoading}
            />
          </div>
        </div>
      )}
      <div className="hidden lg:block">
        <ThreadList
          threads={threads}
          activeId={activeId}
          onSelect={setActiveId}
          onDelete={handleDeleteThreadRequest}
          onRename={handleRenameThread}
          onTogglePin={handleTogglePin}
          onToggleArchive={handleToggleArchive}
          onShare={handleShareThread}
          onNewThread={handleNewThread}
          loading={threadsLoading}
        />
      </div>

      {deleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b16]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-ember">Delete chat</p>
                <h3 className="mt-1 font-display text-xl font-semibold text-text">{deleteDialog.title}</h3>
              </div>
              <button type="button" onClick={() => setDeleteDialog(null)} className="rounded-lg p-2 text-text-faint hover:bg-white/5 hover:text-text" aria-label="Close delete dialog">
                <X size={18} />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-text-faint">
              This chat will be permanently deleted from your history. This action cannot be undone.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteDialog(null)}
                className="inline-flex items-center justify-center rounded-xl border border-border bg-surface-2 px-4 py-2 text-sm text-text hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteThread(deleteDialog.id)}
                className="inline-flex items-center justify-center rounded-xl border border-ember/40 bg-ember/10 px-4 py-2 text-sm text-ember hover:bg-ember/15"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col h-[calc(100dvh-9rem)] sm:h-[calc(100dvh-5rem)] lg:h-[calc(100vh-4rem)] lg:pt-16">
        <div ref={messagesRef} onScroll={handleMessagesScroll} className="chat-scroll relative flex-1 overflow-y-auto px-4 md:px-6 py-6">
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="flex items-center justify-between gap-2 text-xs text-text-faint">
              <span className="flex items-center gap-2">
                <Sparkles size={12} className="text-signal" />
                {activeId ? 'Chatting with Nexora' : 'Start a new conversation'}
              </span>
            </div>
            {error && (
              error.includes('Not enough credits') ? (
                <div className="flex items-start gap-3 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember" role="alert">
                  <Zap size={17} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">You’re out of credits</p>
                    <p className="mt-1 text-xs leading-5 text-ember/80">Add credits to continue chatting with Nexora.</p>
                    <a href="/app/billing" className="mt-2 inline-flex text-xs font-semibold underline underline-offset-2 hover:text-white">View billing</a>
                  </div>
                  <button type="button" onClick={() => setError(null)} className="shrink-0 text-ember/70 hover:text-ember" aria-label="Dismiss credit warning"><X size={15} /></button>
                </div>
              ) : <p className="text-sm text-ember">{error}</p>
            )}
            {messagesLoading && <div className="space-y-3"><div className="h-4 w-2/5 animate-pulse rounded bg-white/10" /><div className="h-20 w-4/5 animate-pulse rounded-2xl bg-white/5" /></div>}
            {!messagesLoading && messages.length === 0 && <IntelligenceCanvas onPrompt={setCanvasPrompt} projectName={project?.name} documents={contextDocuments.length} agents={contextAgents.length} />}
            {messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                animate={animatedMessageIds.has(m.id)}
                onResend={m.role === 'user' ? (content) => handleResendMessage(m.id, content) : undefined}
                onContentProgress={animatedMessageIds.has(m.id) ? keepLatestMessageVisible : undefined}
              />
            ))}
            {sending && <div className="flex items-center gap-2 rounded-xl border border-signal/15 bg-signal/5 px-3 py-2 text-xs text-text-muted"><Activity size={14} className="animate-pulse text-signal" /> Nexora is preparing your response</div>}
          </div>
          <div className="sticky bottom-2 ml-auto flex w-fit flex-col gap-1 rounded-lg border border-border bg-surface/90 p-1 shadow-lg backdrop-blur">
            {showJumpToLatest && (
              <button
                type="button"
                onClick={() => scrollMessages('bottom')}
                className="flex h-8 w-8 items-center justify-center rounded-md bg-nova text-white shadow-[0_4px_14px_rgba(124,92,252,0.35)] hover:bg-nova-dim"
                aria-label="Jump to latest message"
                title="Jump to latest message"
              >
                <ArrowDown size={15} />
              </button>
            )}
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
        {/* Context bar is currently hidden. */}
        {creditsExhausted && <CreditWarning />}
        <Composer projectId={projectId} onSend={handleSend} initialPrompt={composerPrompt} disabled={sending || creditsExhausted} />
      </div>
    </div>
  )
}

function CreditWarning() {
  return (
    <div className="mx-auto mb-2 flex w-[calc(100%-2rem)] max-w-3xl items-start gap-3 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 text-sm text-ember" role="alert">
      <Zap size={17} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">You’re out of credits</p>
        <p className="mt-1 text-xs leading-5 text-ember/80">Add credits to continue chatting with Nexora.</p>
        <a href="/app/billing" className="mt-2 inline-flex text-xs font-semibold underline underline-offset-2 hover:text-white">View billing</a>
      </div>
    </div>
  )
}

function IntelligenceCanvas({ onPrompt, projectName, documents, agents }: { onPrompt: (prompt: string) => void; projectName?: string; documents: number; agents: number }) {
  const actions = [
    ['Research something', 'Find sources and turn them into a clear answer', Search, 'Research'],
    ['Analyze a document', 'Ask questions of your project knowledge', FileText, 'Analyze this document'],
    ['Write content', 'Draft a polished message, outline, or plan', Sparkles, 'Write a polished draft'],
    ['Build or code', 'Turn an idea into an implementation', Bot, 'Help me build this'],
    ['Create an image', 'Explore a visual direction', Upload, 'Create a visual concept'],
    ['Plan a project', 'Break a goal into a practical path', Workflow, 'Plan this project'],
  ] as const
  return <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_50%_0%,#7c5cfc1c,transparent_42%),#141923] p-5 shadow-[0_16px_60px_-30px_rgba(124,92,252,0.5)] md:p-8"><div className="mx-auto max-w-xl text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-signal/20 bg-signal/10 text-signal"><Sparkles size={25} /></div><p className="mt-5 text-xs font-mono uppercase tracking-[0.2em] text-signal">Start here</p><h2 className="mt-2 font-display text-3xl font-semibold text-white">What would you like to do?</h2><p className="mt-2 text-sm leading-6 text-text-faint">Pick a direction and Nexora will add it to your chat composer. Nothing is sent until you choose to go ahead.</p><div className="mt-6 grid gap-2 text-left sm:grid-cols-2">{actions.map(([label, detail, Icon, prompt]) => <button type="button" key={label} onClick={() => onPrompt(prompt)} className="group rounded-xl border border-white/10 bg-white/[.03] p-3 transition-all hover:-translate-y-0.5 hover:border-nova/50 hover:bg-nova/10"><div className="flex items-center gap-2"><Icon size={15} className="text-nova" /><span className="text-xs font-medium text-white">{label}</span></div><p className="mt-2 text-[0.68rem] leading-4 text-text-faint">{detail}</p></button>)}</div><div className="mt-6 flex flex-wrap justify-center gap-2 text-[0.65rem] text-text-faint"><span>Project: {projectName || 'Workspace'}</span><span>·</span><span>{documents} documents</span><span>·</span><span>{agents} agents available</span></div></div></div>
}

/* Context strip retained in history; re-enable when a compact context strip is needed. */
