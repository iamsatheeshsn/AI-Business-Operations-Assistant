import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  approveAction,
  fetchActions,
  fetchConversation,
  fetchConversations,
  fetchSuggested,
  rejectAction,
  sendMessage,
  startConversation,
} from '../../services/ai'
import type {
  AiAction,
  AiConversation,
  AiMessage,
  ChatAgentInfo,
  ChatCitation,
  ChatResponse,
} from '../../types/ai'
import { apiErrorMessage } from '../../services/apiError'
import { homePathFor } from '../../app/homePath'
import { isPlatformOnlyUser } from '../../app/navigation'
import { useAuth } from '../../hooks/useAuth'
import { useFeedback } from '../../hooks/useFeedback'
import Button from '../../components/ui/Button'
import {
  IconAlert,
  IconBot,
  IconCheck,
  IconClipboard,
  IconDoc,
  IconLightning,
  IconPlus,
  IconSpark,
} from '../../components/icons'

const PIPELINE = ['Read', 'Analyze', 'Recommend', 'Approve', 'Execute'] as const

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatMoney(amount?: number, currency = 'AED') {
  if (amount == null || Number.isNaN(Number(amount))) return '—'
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(Number(amount))
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`
  }
}

function actionLabel(type?: string) {
  if (!type) return 'AI action'
  return type.replace(/_/g, ' ')
}

function statusTone(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'awaiting_approval':
      return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
    case 'completed':
    case 'approved':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    case 'rejected':
    case 'failed':
      return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

function statusLabel(status?: string) {
  if (status === 'awaiting_approval') return 'Awaiting approval'
  return (status ?? 'unknown').replace(/_/g, ' ')
}

/** Accepts 0–1 fractions or already-percent values. */
function formatConfidence(value: number) {
  const n = Number(value)
  if (Number.isNaN(n)) return '—'
  const pct = n <= 1 ? n * 100 : n
  return `${Math.round(pct)}%`
}

export default function AssistantPage() {
  const { user, hasPermission } = useAuth()
  const { confirm, success } = useFeedback()
  const [conversations, setConversations] = useState<AiConversation[]>([])
  const [activeId, setActiveId] = useState<number | null>(null)
  const [messages, setMessages] = useState<AiMessage[]>([])
  const [pendingAction, setPendingAction] = useState<AiAction | null>(null)
  const [awaitingActions, setAwaitingActions] = useState<AiAction[]>([])
  const [suggested, setSuggested] = useState<string[]>([])
  const [citations, setCitations] = useState<ChatCitation[]>([])
  const [agents, setAgents] = useState<ChatAgentInfo[]>([])
  const [intent, setIntent] = useState<ChatResponse['intent'] | null>(null)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadingChat, setLoadingChat] = useState(false)
  const [error, setError] = useState('')
  const [sidebarQuery, setSidebarQuery] = useState('')
  const scrollerRef = useRef<HTMLDivElement | null>(null)

  const canUseAi = Boolean(user && !isPlatformOnlyUser(user) && hasPermission('ai.chat'))
  const canApprove = hasPermission('ai.actions.approve')

  const visibleMessages = useMemo(
    () => messages.filter((message) => message.role === 'user' || message.role === 'assistant'),
    [messages],
  )

  const filteredConversations = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) => (c.title || `Chat #${c.id}`).toLowerCase().includes(q))
  }, [conversations, sidebarQuery])

  const refreshSidebar = useCallback(async () => {
    const [conversationRows, actionRows, suggestions] = await Promise.all([
      fetchConversations(),
      canApprove ? fetchActions('awaiting_approval').catch(() => []) : Promise.resolve([]),
      fetchSuggested().catch(() => []),
    ])
    setConversations(conversationRows)
    setAwaitingActions(actionRows)
    setSuggested(suggestions)
  }, [canApprove])

  useEffect(() => {
    if (!canUseAi) return
    void refreshSidebar().catch((err) =>
      setError(apiErrorMessage(err, 'Unable to load AI workspace.')),
    )
  }, [canUseAi, refreshSidebar])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [visibleMessages, pendingAction, citations, agents, busy, error])

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!canUseAi) {
    return <Navigate to={homePathFor(user)} replace />
  }

  function resetChat() {
    setActiveId(null)
    setMessages([])
    setPendingAction(null)
    setCitations([])
    setAgents([])
    setIntent(null)
    setError('')
  }

  async function openConversation(id: number) {
    setLoadingChat(true)
    setError('')
    try {
      const conversation = await fetchConversation(id)
      setActiveId(conversation.id)
      setMessages(conversation.messages ?? [])
      setPendingAction(null)
      const lastAssistant = [...(conversation.messages ?? [])]
        .reverse()
        .find((message) => message.role === 'assistant')
      const metaCitations =
        (lastAssistant?.meta?.citations as ChatCitation[] | undefined) ?? []
      setCitations(metaCitations)
      const metaAgents =
        (lastAssistant?.meta?.agents as ChatAgentInfo[] | undefined) ?? []
      setAgents(metaAgents)
      setIntent(null)
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to open conversation.'))
    } finally {
      setLoadingChat(false)
    }
  }

  async function applyChatResult(result: ChatResponse) {
    setActiveId(result.conversation.id)
    const conversation = await fetchConversation(result.conversation.id)
    setMessages(conversation.messages ?? [])
    setPendingAction(result.action)
    setCitations(result.citations ?? [])
    setAgents(result.agents ?? result.intent?.agents ?? [])
    setIntent(result.intent ?? null)
    await refreshSidebar()
  }

  async function ask(message: string) {
    if (!message.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const result = activeId
        ? await sendMessage(activeId, message.trim())
        : await startConversation(message.trim())
      setInput('')
      await applyChatResult(result)
    } catch (err) {
      setError(
        apiErrorMessage(
          err,
          'AI request failed. Check ai.chat permission and subscription quota.',
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    await ask(input)
  }

  async function onApprove(action: AiAction) {
    if (!canApprove) {
      setError('You need ai.actions.approve to approve write-actions.')
      return
    }
    const ok = await confirm({
      title: 'Approve & execute?',
      message:
        'This executes the planned write-action (e.g. WhatsApp reminder via the configured driver). Tools only — no direct SQL.',
      confirmLabel: 'Approve & execute',
    })
    if (!ok) return
    try {
      const updated = await approveAction(action.id, 'Approved from assistant')
      setPendingAction(updated)
      await refreshSidebar()
      success({ title: 'Action approved', message: 'The action was approved and executed.' })
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not approve action.'))
    }
  }

  async function onReject(action: AiAction) {
    if (!canApprove) {
      setError('You need ai.actions.approve to reject write-actions.')
      return
    }
    const ok = await confirm({
      title: 'Reject action?',
      message: 'The planned action will be rejected and will not execute.',
      confirmLabel: 'Reject',
      tone: 'danger',
    })
    if (!ok) return
    try {
      const updated = await rejectAction(action.id, 'Rejected from assistant')
      setPendingAction(updated)
      await refreshSidebar()
      success({ title: 'Action rejected', message: 'The action was rejected.' })
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not reject action.'))
    }
  }

  const activeTitle =
    conversations.find((c) => c.id === activeId)?.title ||
    (activeId ? `Chat #${activeId}` : 'New conversation')

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#065F46] px-6 py-6 sm:px-8">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_18%_20%,#34D399_0,transparent_42%),radial-gradient(circle_at_82%_0%,#60A5FA_0,transparent_35%)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                AI & Insights · Assistant
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                AI Business Assistant
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Read → analyze → recommend → approve → execute. Tools only — no direct SQL.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canApprove ? (
                <Link to="/app/operations/approvals">
                  <Button variant="onDarkSolid">
                    <IconClipboard className="h-4 w-4" />
                    Approvals
                    {awaitingActions.length ? (
                      <span className="rounded-full bg-[#065F46] px-1.5 py-0.5 text-[10px] text-white">
                        {awaitingActions.length}
                      </span>
                    ) : null}
                  </Button>
                </Link>
              ) : null}
              <Button variant="onDark" onClick={() => void refreshSidebar()}>
                Refresh
              </Button>
              <Button onClick={resetChat}>
                <IconPlus className="h-4 w-4" />
                New chat
              </Button>
            </div>
          </div>
          <ol className="relative mt-5 flex flex-wrap gap-2">
            {PIPELINE.map((step, index) => (
              <li
                key={step}
                className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/15"
              >
                <span className="grid h-5 w-5 place-items-center rounded-full bg-white/20 text-[10px]">
                  {index + 1}
                </span>
                {step}
                {index < PIPELINE.length - 1 ? (
                  <span className="text-white/40" aria-hidden>
                    →
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-4 xl:sticky xl:top-24">
          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#0F172A]">Conversations</h2>
              <span className="text-xs text-[#94A3B8]">{conversations.length}</span>
            </div>
            <input
              className="ui-input mt-3"
              placeholder="Search chats…"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              aria-label="Search conversations"
            />
            <div className="mt-3 max-h-[40vh] space-y-1 overflow-y-auto pr-1">
              {filteredConversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => void openConversation(conversation.id)}
                  className={[
                    'block w-full rounded-xl px-3 py-2.5 text-left transition',
                    activeId === conversation.id
                      ? 'bg-[#ECFDF5] text-[#065F46] ring-1 ring-[#A7F3D0]'
                      : 'hover:bg-[#F8FAFC]',
                  ].join(' ')}
                >
                  <div className="truncate text-sm font-semibold">
                    {conversation.title || `Chat #${conversation.id}`}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                    {formatDate(conversation.updated_at)}
                  </div>
                </button>
              ))}
              {!filteredConversations.length ? (
                <p className="px-1 py-4 text-center text-sm text-[#64748B]">
                  {conversations.length ? 'No chats match.' : 'No chats yet — ask a question.'}
                </p>
              ) : null}
            </div>
          </section>

          {canApprove ? (
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#0F172A]">Awaiting approval</h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                    awaitingActions.length
                      ? 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
                      : 'bg-[#F8FAFC] text-[#64748B] ring-[#E2E8F0]'
                  }`}
                >
                  {awaitingActions.length}
                </span>
              </div>
              <div className="mt-3 space-y-2">
                {awaitingActions.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    No write-actions waiting. Ask the assistant to plan a WhatsApp reminder.
                  </p>
                ) : (
                  awaitingActions.map((action) => (
                    <button
                      key={action.id}
                      type="button"
                      className="block w-full rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-left hover:border-[#10B981]/40"
                      onClick={() => setPendingAction(action)}
                    >
                      <div className="text-sm font-semibold capitalize text-[#0F172A]">
                        {actionLabel(action.action_type)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                        #{action.id} · {action.payload?.recipient_count ?? 0} recipients
                      </div>
                    </button>
                  ))
                )}
              </div>
              {awaitingActions.length ? (
                <Link
                  to="/app/operations/approvals"
                  className="mt-3 inline-flex text-xs font-semibold text-[#065F46] hover:underline"
                >
                  Open approvals inbox →
                </Link>
              ) : null}
            </section>
          ) : null}

          <section className="rounded-2xl border border-[#D1FAE5] bg-[#ECFDF5] p-4 text-sm text-[#065F46]">
            <div className="flex items-start gap-2">
              <IconSpark className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                The assistant calls registered tools only. It never runs SQL against your database
                directly.
              </p>
            </div>
          </section>
        </aside>

        <section className="flex min-h-[70vh] flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-[#0F172A]">{activeTitle}</h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                {intent
                  ? `Intent · ${intent.intent.replace(/_/g, ' ')}${
                      intent.tool ? ` · tool ${intent.tool.replace(/_/g, ' ')}` : ''
                    } · confidence ${formatConfidence(intent.confidence ?? 0)}`
                  : 'Tool-routed answers with human approval for write-actions'}
              </p>
            </div>
            {agents.length ? (
              <div className="flex flex-wrap gap-1.5">
                {agents.map((agent) => (
                  <span
                    key={agent.name}
                    className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857] ring-1 ring-[#A7F3D0]"
                  >
                    {agent.label}
                    {agent.confidence != null
                      ? ` · ${formatConfidence(agent.confidence)}`
                      : ''}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <div ref={scrollerRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {loadingChat ? (
              <p className="py-16 text-center text-sm text-[#64748B]">Loading conversation…</p>
            ) : !visibleMessages.length ? (
              <EmptyState suggested={suggested} busy={busy} onAsk={(item) => void ask(item)} />
            ) : (
              visibleMessages.map((message) => (
                <div
                  key={message.id}
                  className={[
                    'max-w-3xl whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm',
                    message.role === 'user'
                      ? 'ml-auto bg-[#065F46] text-white'
                      : 'border border-[#E5E7EB] bg-[#F8FAFC] text-[#0F172A]',
                  ].join(' ')}
                >
                  {message.role === 'assistant' ? (
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#047857]">
                      <IconBot className="h-3.5 w-3.5" />
                      Assistant
                    </div>
                  ) : null}
                  {message.content}
                </div>
              ))
            )}

            {busy ? (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3 text-sm text-[#64748B]">
                <IconLightning className="h-4 w-4 animate-pulse text-[#065F46]" />
                Analyzing with tools…
              </div>
            ) : null}

            {pendingAction ? (
              <ActionCard
                action={pendingAction}
                canApprove={canApprove}
                onApprove={() => void onApprove(pendingAction)}
                onReject={() => void onReject(pendingAction)}
              />
            ) : null}

            {citations.length ? (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <IconDoc className="h-4 w-4 text-[#065F46]" />
                  <h3 className="text-sm font-semibold text-[#0F172A]">Citations</h3>
                </div>
                <div className="mt-3 space-y-3">
                  {citations.map((citation) => (
                    <div
                      key={citation.id}
                      className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5 text-sm"
                    >
                      <div className="font-semibold text-[#0F172A]">
                        {citation.id}
                        {citation.document_title ? ` · ${citation.document_title}` : ''}
                      </div>
                      {citation.excerpt ? (
                        <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                          {citation.excerpt}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
                {error}
              </div>
            ) : null}
          </div>

          <form onSubmit={(e) => void onSubmit(e)} className="border-t border-[#E5E7EB] bg-[#FCFDFE] p-4">
            {suggested.length && visibleMessages.length ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {suggested.slice(0, 3).map((item) => (
                  <button
                    key={item}
                    type="button"
                    disabled={busy}
                    onClick={() => void ask(item)}
                    className="rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-semibold text-[#475569] hover:border-[#10B981]/40 hover:text-[#065F46] disabled:opacity-50"
                  >
                    {item}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="flex gap-3">
              <input
                className="ui-input"
                placeholder="Ask about overdue invoices, forecasts, policies…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={busy}
                aria-label="Message the assistant"
              />
              <Button type="submit" disabled={busy || !input.trim()}>
                {busy ? 'Thinking…' : 'Send'}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}

function EmptyState({
  suggested,
  busy,
  onAsk,
}: {
  suggested: string[]
  busy: boolean
  onAsk: (item: string) => void
}) {
  return (
    <div className="mx-auto max-w-2xl py-6 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
        <IconSpark className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-xl font-bold tracking-tight text-[#0F172A]">
        What would you like to know?
      </h3>
      <p className="mt-2 text-sm text-[#64748B]">
        Ask a business question. The assistant reads your data through tools, analyzes, recommends,
        and plans write-actions for approval.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {(suggested.length
          ? suggested
          : [
              'Which invoices are overdue?',
              'Give me a summary of my business today.',
              'Forecast next month revenue and churn risk.',
              'What is our leave policy?',
            ]
        ).map((item) => (
          <button
            key={item}
            type="button"
            disabled={busy}
            onClick={() => onAsk(item)}
            className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-left text-sm font-semibold text-[#0F172A] shadow-sm transition hover:border-[#10B981]/50 hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <span className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#047857]">
              <IconLightning className="h-3.5 w-3.5" />
              Suggested
            </span>
            {item}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-3 text-left sm:grid-cols-3">
        <HintCard
          icon={<IconBot className="h-4 w-4" />}
          title="Tools only"
          body="Queries go through registered tools — never raw SQL."
        />
        <HintCard
          icon={<IconAlert className="h-4 w-4" />}
          title="Human approval"
          body="WhatsApp and other write-actions wait for your OK."
        />
        <HintCard
          icon={<IconCheck className="h-4 w-4" />}
          title="Then execute"
          body="Approve to run via the configured driver (stub or live)."
        />
      </div>
    </div>
  )
}

function HintCard({
  icon,
  title,
  body,
}: {
  icon: ReactNode
  title: string
  body: string
}) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3">
      <div className="flex items-center gap-2 text-[#065F46]">
        {icon}
        <span className="text-sm font-semibold text-[#0F172A]">{title}</span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{body}</p>
    </div>
  )
}

function ActionCard({
  action,
  canApprove,
  onApprove,
  onReject,
}: {
  action: AiAction
  canApprove: boolean
  onApprove: () => void
  onReject: () => void
}) {
  const awaiting = action.status === 'awaiting_approval'
  const currency = action.payload?.currency ?? 'AED'
  const recipients = action.payload?.recipients ?? []

  return (
    <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB]/40 p-4 shadow-sm ring-1 ring-[#FDE68A]/50">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold capitalize text-[#0F172A]">
              {actionLabel(action.action_type)}
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(action.status)}`}
            >
              {statusLabel(action.status)}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#64748B]">
            #{action.id} · {action.payload?.recipient_count ?? recipients.length} recipients
            {action.payload?.total_outstanding != null
              ? ` · ${formatMoney(action.payload.total_outstanding, currency)} outstanding`
              : ''}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#B45309] ring-1 ring-[#FDE68A]">
          <IconAlert className="h-3.5 w-3.5" />
          Write-action
        </span>
      </div>

      {action.payload?.message_preview ? (
        <p className="mt-3 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#334155]">
          “{action.payload.message_preview}”
        </p>
      ) : null}

      {recipients.length ? (
        <ul className="mt-3 max-h-36 space-y-1.5 overflow-y-auto">
          {recipients.slice(0, 5).map((recipient, index) => (
            <li
              key={`${recipient.customer ?? 'r'}-${index}`}
              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#475569]"
            >
              <span className="font-semibold text-[#0F172A]">
                {recipient.customer || `Recipient ${index + 1}`}
              </span>
              {recipient.whatsapp ? ` · ${recipient.whatsapp}` : ''}
              {recipient.balance_due != null
                ? ` · ${formatMoney(recipient.balance_due, currency)}`
                : ''}
            </li>
          ))}
          {recipients.length > 5 ? (
            <li className="px-1 text-[11px] text-[#94A3B8]">
              +{recipients.length - 5} more recipients
            </li>
          ) : null}
        </ul>
      ) : null}

      {action.result?.sent != null ? (
        <p className="mt-3 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-sm text-[#047857]">
          Executed · sent {action.result.sent} via {action.result.driver ?? 'driver'}.
        </p>
      ) : null}

      {awaiting ? (
        canApprove ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={onApprove}>
              <IconCheck className="h-4 w-4" />
              Approve & execute
            </Button>
            <Button variant="dangerSoft" onClick={onReject}>
              Reject
            </Button>
            <Link to="/app/operations/approvals">
              <Button variant="secondary">Open in Approvals</Button>
            </Link>
          </div>
        ) : (
          <p className="mt-4 text-sm text-[#B45309]">
            This action needs a user with <code className="text-xs">ai.actions.approve</code>.
          </p>
        )
      ) : null}
    </div>
  )
}
