import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { approveAction, fetchActions, rejectAction } from '../../services/ai'
import { apiErrorMessage } from '../../services/apiError'
import type { AiAction } from '../../types/ai'
import { useAuth } from '../../hooks/useAuth'
import { useFeedback } from '../../hooks/useFeedback'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import { FieldTextarea, FormBanner } from '../../components/ui/FormField'
import { FilterBar, FilterSelect, SearchField } from '../../components/ui/FilterBar'
import Pagination, { DEFAULT_PAGE_SIZE, paginate } from '../../components/ui/Pagination'
import {
  IconAlert,
  IconBot,
  IconCheck,
  IconClipboard,
  IconLightning,
  IconSpark,
} from '../../components/icons'

type StatusFilter = 'awaiting_approval' | 'completed' | 'rejected' | 'all' | 'other'
type DecisionMode = 'approve' | 'reject'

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

function formatMoney(amount?: number, currency = 'USD') {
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
    case 'executing':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

function statusLabel(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'awaiting_approval':
      return 'Awaiting approval'
    default:
      return (status ?? 'unknown').replace(/_/g, ' ')
  }
}

function matchesStatusFilter(action: AiAction, filter: StatusFilter) {
  if (filter === 'all') return true
  if (filter === 'other') {
    return !['awaiting_approval', 'completed', 'rejected'].includes(action.status)
  }
  return action.status === filter
}

export default function ApprovalsPage() {
  const { hasPermission } = useAuth()
  const { success } = useFeedback()
  const [actions, setActions] = useState<AiAction[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('awaiting_approval')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [decisionOpen, setDecisionOpen] = useState(false)
  const [decisionMode, setDecisionMode] = useState<DecisionMode>('approve')
  const [decisionTarget, setDecisionTarget] = useState<AiAction | null>(null)
  const [decisionNote, setDecisionNote] = useState('')
  const [decisionError, setDecisionError] = useState('')
  const [saving, setSaving] = useState(false)

  const canManage = hasPermission('ai.actions.approve')

  const load = useCallback(async () => {
    if (!canManage) return
    setLoading(true)
    setError('')
    try {
      const rows = await fetchActions()
      setActions(rows)
      setSelectedId((current) => {
        if (current && rows.some((row) => row.id === current)) return current
        const pending = rows.find((row) => row.status === 'awaiting_approval')
        return pending?.id ?? rows[0]?.id ?? null
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load approvals. Need ai.actions.approve.'))
    } finally {
      setLoading(false)
    }
  }, [canManage])

  useEffect(() => {
    void load()
  }, [load])

  const stats = useMemo(() => {
    const pending = actions.filter((a) => a.status === 'awaiting_approval').length
    const completed = actions.filter((a) => a.status === 'completed').length
    const rejected = actions.filter((a) => a.status === 'rejected').length
    return {
      pending,
      completed,
      rejected,
      total: actions.length,
    }
  }, [actions])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return actions.filter((action) => {
      if (!matchesStatusFilter(action, statusFilter)) return false
      if (!q) return true
      const haystack = [
        actionLabel(action.action_type),
        action.status,
        action.payload?.message_preview ?? '',
        String(action.payload?.recipient_count ?? ''),
        ...(action.payload?.recipients ?? []).flatMap((r) => [
          r.customer ?? '',
          r.whatsapp ?? '',
          ...(r.invoice_numbers ?? []),
        ]),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [actions, query, statusFilter])

  useEffect(() => {
    setPage(1)
  }, [query, statusFilter])

  const paged = useMemo(
    () => paginate(filtered, page, DEFAULT_PAGE_SIZE),
    [filtered, page],
  )

  const selected =
    actions.find((action) => action.id === selectedId) ??
    filtered[0] ??
    null

  function openDecision(action: AiAction, mode: DecisionMode) {
    setDecisionTarget(action)
    setDecisionMode(mode)
    setDecisionNote('')
    setDecisionError('')
    setDecisionOpen(true)
  }

  async function submitDecision(e: FormEvent) {
    e.preventDefault()
    if (!decisionTarget) return
    setDecisionError('')
    setSaving(true)
    setBusyId(decisionTarget.id)
    try {
      const note = decisionNote.trim() || undefined
      if (decisionMode === 'approve') {
        await approveAction(decisionTarget.id, note ?? 'Approved from Approvals page')
        success({
          title: 'Approved',
          message: 'Action was approved and executed.',
        })
      } else {
        await rejectAction(decisionTarget.id, note ?? 'Rejected from Approvals page')
        success({
          title: 'Rejected',
          message: 'Action was rejected and will not run.',
        })
      }
      setDecisionOpen(false)
      setDecisionTarget(null)
      await load()
    } catch (err) {
      setDecisionError(
        apiErrorMessage(
          err,
          decisionMode === 'approve' ? 'Approve failed.' : 'Reject failed.',
        ),
      )
    } finally {
      setSaving(false)
      setBusyId(null)
    }
  }

  if (!canManage) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
          <IconClipboard className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Approvals</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">ai.actions.approve</code> permission to review
          AI write-actions.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#065F46] px-6 py-7 sm:px-8">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_18%_20%,#34D399_0,transparent_42%),radial-gradient(circle_at_82%_0%,#60A5FA_0,transparent_35%)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                Operations · Approvals
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Approvals</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                AI write-actions waiting for human approval before execution. Review WhatsApp
                reminders and other planned actions, then approve or reject.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/operations/automations">
                <Button variant="onDarkSolid">
                  <IconBot className="h-4 w-4" />
                  Automations
                </Button>
              </Link>
              <Button variant="onDark" onClick={() => void load()} disabled={loading}>
                {loading ? 'Refreshing…' : 'Refresh'}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {error ? (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {error}{' '}
          <button type="button" className="font-semibold underline" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<IconAlert className="h-5 w-5" />}
          label="Awaiting approval"
          value={stats.pending}
          hint="Needs your decision"
          emphasize={stats.pending > 0}
        />
        <StatCard
          icon={<IconCheck className="h-5 w-5" />}
          label="Completed"
          value={stats.completed}
          hint="Approved & executed"
        />
        <StatCard
          icon={<IconLightning className="h-5 w-5" />}
          label="Rejected"
          value={stats.rejected}
          hint="Blocked from sending"
        />
        <StatCard
          icon={<IconClipboard className="h-5 w-5" />}
          label="In inbox"
          value={stats.total}
          hint="Last 50 actions"
        />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <FilterBar>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search actions, customers, or message preview…"
            aria-label="Search approvals"
          />
          <FilterSelect
            value={statusFilter}
            onChange={(value) => setStatusFilter(value as StatusFilter)}
            aria-label="Filter by status"
          >
            <option value="awaiting_approval">Awaiting approval</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
            <option value="other">Other statuses</option>
            <option value="all">All actions</option>
          </FilterSelect>
        </FilterBar>
        {stats.pending > 0 && statusFilter !== 'awaiting_approval' ? (
          <button
            type="button"
            className="mt-3 text-sm font-semibold text-[#065F46] hover:underline"
            onClick={() => setStatusFilter('awaiting_approval')}
          >
            Show {stats.pending} pending item{stats.pending === 1 ? '' : 's'}
          </button>
        ) : null}
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {loading ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center text-sm text-[#64748B] shadow-sm">
              Loading approvals…
            </div>
          ) : paged.items.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                <IconCheck className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0F172A]">
                {statusFilter === 'awaiting_approval' ? 'Inbox clear' : 'No matching actions'}
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {statusFilter === 'awaiting_approval'
                  ? 'No AI write-actions are waiting for approval. Run an automation to plan WhatsApp reminders.'
                  : 'Try another status filter or clear your search.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link to="/app/operations/automations">
                  <Button variant="secondary">Open automations</Button>
                </Link>
                {statusFilter !== 'all' ? (
                  <Button variant="secondary" onClick={() => setStatusFilter('all')}>
                    View all actions
                  </Button>
                ) : null}
              </div>
            </div>
          ) : (
            paged.items.map((action) => {
              const active = selected?.id === action.id
              const pending = action.status === 'awaiting_approval'
              return (
                <article
                  key={action.id}
                  className={[
                    'cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition',
                    active
                      ? 'border-[#10B981] ring-2 ring-[#10B981]/20'
                      : 'border-[#E5E7EB] hover:border-[#10B981]/40',
                  ].join(' ')}
                  onClick={() => setSelectedId(action.id)}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold capitalize tracking-tight text-[#0F172A]">
                          {actionLabel(action.action_type)}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(action.status)}`}
                        >
                          {statusLabel(action.status)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#64748B]">
                        #{action.id} ·{' '}
                        {`${action.payload?.recipient_count ?? 0} ${(action.payload?.recipient_count ?? 0) === 1 ? 'recipient' : 'recipients'}`}
                        {action.payload?.total_outstanding != null
                          ? ` · ${formatMoney(action.payload.total_outstanding, action.payload.currency ?? 'USD')} outstanding`
                          : ''}
                        {' · '}
                        {formatDate(action.created_at)}
                      </p>
                    </div>
                    {pending ? (
                      <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="sm"
                          disabled={busyId === action.id}
                          onClick={() => openDecision(action, 'approve')}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="dangerSoft"
                          disabled={busyId === action.id}
                          onClick={() => openDecision(action, 'reject')}
                        >
                          Reject
                        </Button>
                      </div>
                    ) : null}
                  </div>

                  {action.payload?.message_preview ? (
                    <p className="mt-3 line-clamp-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm text-[#334155]">
                      “{action.payload.message_preview}”
                    </p>
                  ) : null}
                </article>
              )
            })
          )}
          <Pagination page={paged.page} total={paged.total} onChange={setPage} />
        </div>

        <aside className="space-y-6 xl:col-span-5">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:sticky xl:top-24">
            {!selected ? (
              <div className="py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                  <IconClipboard className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold">Action details</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select an item to review payload, recipients, and decide.
                </p>
              </div>
            ) : (
              <ActionDetail
                action={selected}
                busy={busyId === selected.id}
                onApprove={() => openDecision(selected, 'approve')}
                onReject={() => openDecision(selected, 'reject')}
              />
            )}
          </article>
        </aside>
      </section>

      <Modal
        open={decisionOpen}
        title={decisionMode === 'approve' ? 'Approve action' : 'Reject action'}
        description={
          decisionMode === 'approve'
            ? 'Optional note is stored with the approval. Approving executes the write-action.'
            : 'Optional note is stored with the rejection. The action will not execute.'
        }
        onClose={() => !saving && setDecisionOpen(false)}
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void submitDecision(e)}>
          <FormBanner message={decisionError} />
          {decisionTarget ? (
            <div className="mb-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-sm text-[#475569]">
              <div className="font-semibold capitalize text-[#0F172A]">
                {actionLabel(decisionTarget.action_type)} #{decisionTarget.id}
              </div>
              <div className="mt-0.5 text-xs">
                {decisionTarget.payload?.recipient_count ?? 0} recipients
                {decisionTarget.payload?.message_preview
                  ? ` · “${decisionTarget.payload.message_preview.slice(0, 80)}${decisionTarget.payload.message_preview.length > 80 ? '…' : ''}”`
                  : ''}
              </div>
            </div>
          ) : null}
          <FieldTextarea
            label="Decision note"
            hint="Optional — visible in the action history"
            value={decisionNote}
            onChange={(e) => setDecisionNote(e.target.value)}
            placeholder={
              decisionMode === 'approve'
                ? 'e.g. Reviewed overdue list — send reminders'
                : 'e.g. Wrong recipients — re-run after cleanup'
            }
          />
          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setDecisionOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={decisionMode === 'approve' ? 'primary' : 'danger'}
              disabled={saving}
            >
              {saving
                ? decisionMode === 'approve'
                  ? 'Approving…'
                  : 'Rejecting…'
                : decisionMode === 'approve'
                  ? 'Approve & execute'
                  : 'Reject'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function ActionDetail({
  action,
  busy,
  onApprove,
  onReject,
}: {
  action: AiAction
  busy: boolean
  onApprove: () => void
  onReject: () => void
}) {
  const pending = action.status === 'awaiting_approval'
  const recipients = action.payload?.recipients ?? []
  const currency = action.payload?.currency ?? 'USD'

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
          Selected action
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold capitalize tracking-tight text-[#0F172A]">
            {actionLabel(action.action_type)}
          </h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(action.status)}`}
          >
            {statusLabel(action.status)}
          </span>
        </div>
        <p className="mt-1 text-sm text-[#64748B]">
          #{action.id} · Created {formatDate(action.created_at)}
          {action.executed_at ? ` · Executed ${formatDate(action.executed_at)}` : ''}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MiniStat label="Recipients" value={String(action.payload?.recipient_count ?? recipients.length)} />
        <MiniStat
          label="Outstanding"
          value={formatMoney(action.payload?.total_outstanding, currency)}
        />
      </div>

      {action.payload?.message_preview ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
          <h3 className="text-sm font-semibold text-[#0F172A]">Message preview</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#334155]">
            “{action.payload.message_preview}”
          </p>
        </div>
      ) : null}

      <div>
        <h3 className="text-sm font-semibold text-[#0F172A]">Recipients</h3>
        {recipients.length === 0 ? (
          <p className="mt-2 text-sm text-[#64748B]">No recipient details on this action.</p>
        ) : (
          <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
            {recipients.map((recipient, index) => (
              <li
                key={`${recipient.customer ?? 'r'}-${index}`}
                className="rounded-xl border border-[#E5E7EB] px-3 py-2.5"
              >
                <div className="text-sm font-semibold text-[#0F172A]">
                  {recipient.customer || `Recipient ${index + 1}`}
                </div>
                <div className="mt-0.5 text-xs text-[#64748B]">
                  {recipient.whatsapp || 'No WhatsApp number'}
                  {recipient.invoice_numbers?.length
                    ? ` · ${recipient.invoice_numbers.join(', ')}`
                    : ''}
                  {recipient.balance_due != null
                    ? ` · ${formatMoney(recipient.balance_due, currency)}`
                    : ''}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {action.approval ? (
        <div className="rounded-xl border border-[#E5E7EB] px-3 py-3 text-sm text-[#475569]">
          <div className="font-semibold capitalize text-[#0F172A]">
            Decision · {action.approval.decision || 'recorded'}
          </div>
          <p className="mt-1 text-xs text-[#94A3B8]">
            {formatDate(action.approval.decided_at)}
            {action.approval.note ? ` · ${action.approval.note}` : ''}
          </p>
        </div>
      ) : null}

      {action.result ? (
        <div className="rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] p-4 text-sm text-[#065F46]">
          <div className="flex items-start gap-2">
            <IconSpark className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Execution result</p>
              <p className="mt-1 text-xs leading-relaxed">
                Driver: {String(action.result.driver ?? '—')}
                {action.result.sent != null ? ` · Sent ${action.result.sent}` : ''}
                {action.result.deliveries?.length
                  ? ` · ${action.result.deliveries.length} delivery record(s)`
                  : ''}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {action.error && action.status !== 'awaiting_approval' ? (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B91C1C]">
          {action.error}
        </div>
      ) : null}

      {pending ? (
        <div className="grid gap-2">
          <Button disabled={busy} onClick={onApprove} fullWidth>
            {busy ? 'Working…' : 'Approve & execute'}
          </Button>
          <Button variant="dangerSoft" disabled={busy} onClick={onReject} fullWidth>
            Reject
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3 text-sm text-[#64748B]">
          This action is no longer awaiting approval. Switch the filter to{' '}
          <strong>Awaiting approval</strong> to review the queue.
        </div>
      )}
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">{label}</p>
      <p className="mt-1 text-sm font-bold text-[#0F172A]">{value}</p>
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  hint,
  emphasize,
}: {
  icon: ReactNode
  label: string
  value: number
  hint?: string
  emphasize?: boolean
}) {
  return (
    <article
      className={[
        'rounded-2xl border bg-white p-5 shadow-sm',
        emphasize ? 'border-[#FDE68A] ring-1 ring-[#FDE68A]/60' : 'border-[#E5E7EB]',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#ECFDF5] text-[#065F46]">
          {icon}
        </span>
        <span className="text-2xl font-bold tracking-tight text-[#0F172A]">{value}</span>
      </div>
      <p className="mt-3 text-sm font-semibold text-[#0F172A]">{label}</p>
      {hint ? <p className="mt-0.5 text-xs text-[#94A3B8]">{hint}</p> : null}
    </article>
  )
}
