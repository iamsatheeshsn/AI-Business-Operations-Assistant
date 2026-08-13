import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import { apiErrorMessage } from '../../services/apiError'
import { useAuth } from '../../hooks/useAuth'
import { useFeedback } from '../../hooks/useFeedback'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  FieldInput,
  FieldSelect,
  FormBanner,
  requiredMessage,
} from '../../components/ui/FormField'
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

type AutomationStep = {
  id?: number
  position: number
  step_type: 'delay' | 'condition' | 'action' | string
  config: Record<string, unknown>
}

type Automation = {
  id: number
  name: string
  trigger_type: string
  trigger_config?: Record<string, unknown>
  is_active: boolean
  last_run_at: string | null
  steps: AutomationStep[]
}

type AutomationRun = {
  id: number
  automation: string
  status: string
  context?: Record<string, unknown>
  result?: { steps?: Array<Record<string, unknown>> }
  error?: string | null
  started_at?: string
  finished_at?: string
}

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const inner = (payload as { data: unknown }).data
    if (Array.isArray(inner)) return inner as T[]
  }
  return []
}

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

function triggerLabel(type: string) {
  switch (type) {
    case 'invoice_overdue':
      return 'Invoice overdue'
    case 'manual':
      return 'Manual'
    default:
      return type.replace(/_/g, ' ')
  }
}

function stepTitle(step: AutomationStep) {
  if (step.step_type === 'delay') {
    const days = Number(step.config?.days ?? 0)
    return `Wait ${days} day${days === 1 ? '' : 's'}`
  }
  if (step.step_type === 'condition') {
    const field = String(step.config?.field ?? 'count')
    const op = String(step.config?.op ?? 'gte')
    const value = String(step.config?.value ?? 1)
    const opLabel = op === 'gte' ? '≥' : op === 'gt' ? '>' : '='
    return `If ${field} ${opLabel} ${value}`
  }
  if (step.step_type === 'action') {
    const action = String(step.config?.action ?? 'action')
    if (action === 'plan_whatsapp_reminder') return 'Plan WhatsApp reminder'
    if (action === 'send_whatsapp_stub') return 'Send WhatsApp (stub)'
    if (action === 'notify_log') return 'Notify log'
    return action.replace(/_/g, ' ')
  }
  return step.step_type
}

function stepDetail(step: AutomationStep) {
  if (step.step_type === 'delay') {
    return 'Scheduler cadence enforces the wait before the next evaluation.'
  }
  if (step.step_type === 'condition') {
    return 'Workflow continues only when the condition passes.'
  }
  if (step.step_type === 'action') {
    const action = String(step.config?.action ?? '')
    if (action === 'plan_whatsapp_reminder') {
      return step.config?.require_approval === false
        ? 'Creates a WhatsApp send plan without approval.'
        : 'Creates an approval item for WhatsApp reminders.'
    }
    if (action === 'notify_log') {
      return String(step.config?.message ?? 'Writes a notification to the run log.')
    }
  }
  return JSON.stringify(step.config)
}

function stepTone(type: string) {
  switch (type) {
    case 'delay':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    case 'condition':
      return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
    case 'action':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

function runTone(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'completed':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    case 'failed':
      return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
    case 'running':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

const OVERDUE_WHATSAPP_TEMPLATE = {
  name: 'Overdue invoice WhatsApp follow-up',
  trigger_type: 'invoice_overdue',
  trigger_config: { min_days_overdue: 1 },
  is_active: true,
  steps: [
    { step_type: 'delay', config: { days: 3 } },
    { step_type: 'condition', config: { field: 'count', op: 'gte', value: 1 } },
    {
      step_type: 'action',
      config: { action: 'plan_whatsapp_reminder', require_approval: true },
    },
    {
      step_type: 'action',
      config: {
        action: 'notify_log',
        message: 'Notify Finance Manager: overdue reminders awaiting approval.',
      },
    },
  ],
}

export default function AutomationsPage() {
  const { hasPermission } = useAuth()
  const { confirm, success } = useFeedback()
  const [automations, setAutomations] = useState<Automation[]>([])
  const [runs, setRuns] = useState<AutomationRun[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all')
  const [page, setPage] = useState(1)
  const [runsPage, setRunsPage] = useState(1)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [expandedRunId, setExpandedRunId] = useState<number | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    name: OVERDUE_WHATSAPP_TEMPLATE.name,
    trigger_type: OVERDUE_WHATSAPP_TEMPLATE.trigger_type,
    min_days_overdue: 1,
    delay_days: 3,
    condition_value: 1,
    require_approval: true,
    notify_message: 'Notify Finance Manager: overdue reminders awaiting approval.',
  })

  const canManage = hasPermission('ai.actions.approve')

  const load = useCallback(async () => {
    if (!canManage) return
    setLoading(true)
    setError('')
    try {
      const [automationRes, runsRes] = await Promise.all([
        api.get('/automations'),
        api.get('/automations/runs'),
      ])
      const rows = unwrapList<Automation>(automationRes.data.data ?? automationRes.data)
      const runRows = unwrapList<AutomationRun>(runsRes.data.data ?? runsRes.data)
      setAutomations(rows)
      setRuns(runRows)
      setSelectedId((current) => current ?? rows[0]?.id ?? null)
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load automations. Need ai.actions.approve.'))
    } finally {
      setLoading(false)
    }
  }, [canManage])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return automations.filter((automation) => {
      if (statusFilter === 'active' && !automation.is_active) return false
      if (statusFilter === 'paused' && automation.is_active) return false
      if (!q) return true
      return (
        automation.name.toLowerCase().includes(q) ||
        automation.trigger_type.toLowerCase().includes(q) ||
        automation.steps.some((step) => stepTitle(step).toLowerCase().includes(q))
      )
    })
  }, [automations, query, statusFilter])

  useEffect(() => {
    setPage(1)
  }, [query, statusFilter])

  const paged = useMemo(
    () => paginate(filtered, page, DEFAULT_PAGE_SIZE),
    [filtered, page],
  )
  const pagedRuns = useMemo(() => paginate(runs, runsPage, DEFAULT_PAGE_SIZE), [runs, runsPage])

  const selected =
    automations.find((automation) => automation.id === selectedId) ??
    filtered[0] ??
    null

  const stats = useMemo(() => {
    const active = automations.filter((a) => a.is_active).length
    const completed = runs.filter((r) => r.status === 'completed').length
    const failed = runs.filter((r) => r.status === 'failed').length
    return {
      total: automations.length,
      active,
      paused: automations.length - active,
      runs: runs.length,
      completed,
      failed,
    }
  }, [automations, runs])

  async function runNow(automation: Automation) {
    const ok = await confirm({
      title: 'Run automation now?',
      message: `Evaluate “${automation.name}”. Write actions (WhatsApp) still require approval before sending.`,
      confirmLabel: 'Run now',
    })
    if (!ok) return

    setBusyId(automation.id)
    setError('')
    try {
      const { data } = await api.post(`/automations/${automation.id}/run`)
      await load()
      if (data.run) {
        setExpandedRunId(data.run.id)
        success({
          title: 'Automation ran',
          message:
            data.message ??
            'Workflow evaluated. Check Approvals if WhatsApp reminders were planned.',
        })
      } else {
        success({
          title: 'No match',
          message:
            data.message ??
            'Trigger did not match (for example, no overdue invoices). Nothing was executed.',
        })
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to run automation.'))
    } finally {
      setBusyId(null)
    }
  }

  async function toggleActive(automation: Automation) {
    const next = !automation.is_active
    const ok = await confirm({
      title: next ? 'Activate automation?' : 'Pause automation?',
      message: next
        ? `Activate “${automation.name}” so scheduled evaluations can fire.`
        : `Pause “${automation.name}”? It will stop matching triggers until reactivated.`,
      confirmLabel: next ? 'Activate' : 'Pause',
      tone: next ? 'primary' : 'danger',
    })
    if (!ok) return

    setBusyId(automation.id)
    setError('')
    try {
      const { data } = await api.patch(`/automations/${automation.id}`, { is_active: next })
      await load()
      success({
        title: next ? 'Activated' : 'Paused',
        message: data.message ?? 'Status updated.',
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to update automation status.'))
    } finally {
      setBusyId(null)
    }
  }

  function openCreate(useTemplate = true) {
    setFormError('')
    setFieldErrors({})
    if (useTemplate) {
      setForm({
        name: OVERDUE_WHATSAPP_TEMPLATE.name,
        trigger_type: OVERDUE_WHATSAPP_TEMPLATE.trigger_type,
        min_days_overdue: 1,
        delay_days: 3,
        condition_value: 1,
        require_approval: true,
        notify_message: 'Notify Finance Manager: overdue reminders awaiting approval.',
      })
    }
    setCreateOpen(true)
  }

  function validateCreate() {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = requiredMessage('Name')
    if (!form.trigger_type) next.trigger_type = requiredMessage('Trigger')
    if (form.trigger_type === 'invoice_overdue' && Number(form.min_days_overdue) < 1) {
      next.min_days_overdue = 'Enter at least 1 day.'
    }
    if (Number(form.delay_days) < 0) next.delay_days = 'Must be 0 or greater.'
    if (Number(form.condition_value) < 1) next.condition_value = 'Enter at least 1.'
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    setFormError('')
    if (!validateCreate()) return
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        trigger_type: form.trigger_type,
        trigger_config:
          form.trigger_type === 'invoice_overdue'
            ? { min_days_overdue: Number(form.min_days_overdue) }
            : {},
        is_active: true,
        steps: [
          { step_type: 'delay', config: { days: Number(form.delay_days) } },
          {
            step_type: 'condition',
            config: { field: 'count', op: 'gte', value: Number(form.condition_value) },
          },
          {
            step_type: 'action',
            config: {
              action: 'plan_whatsapp_reminder',
              require_approval: form.require_approval,
            },
          },
          {
            step_type: 'action',
            config: {
              action: 'notify_log',
              message: form.notify_message.trim() || 'Automation completed.',
            },
          },
        ],
      }
      const { data } = await api.post('/automations', payload)
      const created = data.automation as Automation
      setCreateOpen(false)
      await load()
      setSelectedId(created.id)
      success({
        title: 'Workflow created',
        message: `${created.name} is ready. Run it to plan WhatsApp reminders.`,
      })
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Unable to create automation.'))
    } finally {
      setSaving(false)
    }
  }

  if (!canManage) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
          <IconBot className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Automations</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">ai.actions.approve</code> permission to manage
          workflows.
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
                Operations · Automations
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Automations</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Trigger → condition → action workflows. Demo: overdue invoices plan WhatsApp
                reminders that wait for approval before sending.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/operations/approvals">
                <Button variant="onDarkSolid">
                  <IconClipboard className="h-4 w-4" />
                  Approvals
                </Button>
              </Link>
              <Button variant="onDark" onClick={() => void load()} disabled={loading}>
                {loading ? 'Refreshing…' : 'Refresh'}
              </Button>
              <Button onClick={() => openCreate(true)}>
                <IconLightning className="h-4 w-4" />
                New workflow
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
        <StatCard icon={<IconBot className="h-5 w-5" />} label="Workflows" value={stats.total} />
        <StatCard icon={<IconCheck className="h-5 w-5" />} label="Active" value={stats.active} />
        <StatCard
          icon={<IconLightning className="h-5 w-5" />}
          label="Runs logged"
          value={stats.runs}
          hint={`${stats.completed} completed · ${stats.failed} failed`}
        />
        <StatCard
          icon={<IconAlert className="h-5 w-5" />}
          label="Paused"
          value={stats.paused}
          hint="Inactive workflows"
        />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <FilterBar>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search workflows, triggers, or steps…"
            aria-label="Search automations"
          />
          <FilterSelect
            value={statusFilter}
            onChange={(value) => setStatusFilter(value as typeof statusFilter)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
          </FilterSelect>
        </FilterBar>
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {loading ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center text-sm text-[#64748B] shadow-sm">
              Loading workflows…
            </div>
          ) : paged.items.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                <IconBot className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0F172A]">No workflows yet</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Create the overdue → WhatsApp reminder demo in one click.
              </p>
              <div className="mt-4">
                <Button onClick={() => openCreate(true)}>Create demo workflow</Button>
              </div>
            </div>
          ) : (
            paged.items.map((automation) => {
              const active = selected?.id === automation.id
              return (
                <article
                  key={automation.id}
                  className={[
                    'cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition',
                    active
                      ? 'border-[#10B981] ring-2 ring-[#10B981]/20'
                      : 'border-[#E5E7EB] hover:border-[#10B981]/40',
                  ].join(' ')}
                  onClick={() => setSelectedId(automation.id)}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                          {automation.name}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
                            automation.is_active
                              ? 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
                              : 'bg-[#F1F5F9] text-[#64748B] ring-[#E2E8F0]'
                          }`}
                        >
                          {automation.is_active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#64748B]">
                        Trigger · {triggerLabel(automation.trigger_type)}
                        {automation.trigger_type === 'invoice_overdue'
                          ? ` · ≥ ${Number(automation.trigger_config?.min_days_overdue ?? 1)} day(s) overdue`
                          : ''}
                        {' · '}
                        Last run {formatDate(automation.last_run_at)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === automation.id}
                        onClick={() => void toggleActive(automation)}
                      >
                        {automation.is_active ? 'Pause' : 'Activate'}
                      </Button>
                      <Button
                        size="sm"
                        disabled={busyId === automation.id}
                        onClick={() => void runNow(automation)}
                      >
                        {busyId === automation.id ? 'Running…' : 'Run now'}
                      </Button>
                    </div>
                  </div>

                  <WorkflowPipeline steps={automation.steps} trigger={automation.trigger_type} />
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
                  <IconBot className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold">Workflow details</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select a workflow to inspect trigger, steps, and actions.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                    Selected workflow
                  </p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0F172A]">
                    {selected.name}
                  </h2>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
                  <h3 className="text-sm font-semibold text-[#0F172A]">1. Trigger</h3>
                  <p className="mt-1 text-sm text-[#475569]">
                    {triggerLabel(selected.trigger_type)}
                    {selected.trigger_type === 'invoice_overdue'
                      ? ` when invoices are at least ${Number(selected.trigger_config?.min_days_overdue ?? 1)} day(s) past due with a balance.`
                      : ' — run on demand.'}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">2. Steps</h3>
                  <ol className="mt-3 space-y-2">
                    {selected.steps.map((step) => (
                      <li
                        key={`${step.position}-${step.step_type}`}
                        className="rounded-xl border border-[#E5E7EB] px-3 py-3"
                      >
                        <div className="flex items-center gap-2">
                          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#0F172A] text-[11px] font-bold text-white">
                            {step.position}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ${stepTone(step.step_type)}`}
                          >
                            {step.step_type}
                          </span>
                          <span className="text-sm font-semibold text-[#0F172A]">
                            {stepTitle(step)}
                          </span>
                        </div>
                        <p className="mt-1.5 pl-8 text-xs text-[#64748B]">{stepDetail(step)}</p>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] p-4 text-sm text-[#065F46]">
                  <div className="flex items-start gap-2">
                    <IconSpark className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      WhatsApp actions create an approval item. Review and approve them in{' '}
                      <Link to="/app/operations/approvals" className="font-semibold underline">
                        Approvals
                      </Link>
                      .
                    </p>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Button
                    disabled={busyId === selected.id}
                    onClick={() => void runNow(selected)}
                    fullWidth
                  >
                    {busyId === selected.id ? 'Running…' : 'Run now'}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={busyId === selected.id}
                    onClick={() => void toggleActive(selected)}
                    fullWidth
                  >
                    {selected.is_active ? 'Pause workflow' : 'Activate workflow'}
                  </Button>
                </div>
              </div>
            )}
          </article>
        </aside>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Recent runs</h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Evaluation history with step results for each workflow run
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E5E7EB]">
          {loading ? (
            <p className="px-5 py-10 text-center text-sm text-[#64748B]">Loading runs…</p>
          ) : pagedRuns.items.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#64748B]">
              No runs yet. Use <strong>Run now</strong> on a workflow to evaluate it.
            </p>
          ) : (
            pagedRuns.items.map((run) => {
              const open = expandedRunId === run.id
              const stepResults = run.result?.steps ?? []
              return (
                <div key={run.id} className="px-5 py-3.5">
                  <button
                    type="button"
                    className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
                    onClick={() => setExpandedRunId(open ? null : run.id)}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A]">
                        #{run.id} · {run.automation || 'Workflow'}
                      </div>
                      <div className="text-xs text-[#94A3B8]">
                        Started {formatDate(run.started_at)}
                        {run.context?.count != null
                          ? ` · ${String(run.context.count)} overdue matched`
                          : ''}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${runTone(run.status)}`}
                    >
                      {run.status}
                    </span>
                  </button>
                  {open ? (
                    <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-sm">
                      {run.error ? (
                        <p className="text-[#B91C1C]">{run.error}</p>
                      ) : stepResults.length === 0 ? (
                        <p className="text-[#64748B]">No step details recorded.</p>
                      ) : (
                        <ul className="space-y-2">
                          {stepResults.map((step, index) => (
                            <li
                              key={index}
                              className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#475569]"
                            >
                              <span className="font-semibold capitalize text-[#0F172A]">
                                {String(step.type ?? `step ${index + 1}`)}
                              </span>
                              {': '}
                              {step.passed === false
                                ? 'condition failed'
                                : step.status
                                  ? String(step.status)
                                  : step.passed === true
                                    ? 'passed'
                                    : 'ok'}
                              {step.action ? ` · ${String(step.action).replace(/_/g, ' ')}` : ''}
                              {step.message ? ` · ${String(step.message)}` : ''}
                              {step.reason ? ` · ${String(step.reason)}` : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}
                </div>
              )
            })
          )}
        </div>
        <div className="px-5 pb-4">
          <Pagination page={pagedRuns.page} total={pagedRuns.total} onChange={setRunsPage} />
        </div>
      </section>

      <Modal
        open={createOpen}
        title="New automation workflow"
        description="Build a trigger → delay → condition → action flow. The overdue WhatsApp template is pre-filled."
        onClose={() => !saving && setCreateOpen(false)}
        wide
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onCreate(e)}>
          <FormBanner message={formError} />
          <div className="grid gap-x-3 gap-y-1 sm:grid-cols-2">
            <FieldInput
              label="Name"
              required
              className="sm:col-span-2"
              error={fieldErrors.name}
              value={form.name}
              onChange={(e) => {
                setForm((f) => ({ ...f, name: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, name: '' }))
              }}
            />
            <FieldSelect
              label="Trigger"
              required
              error={fieldErrors.trigger_type}
              value={form.trigger_type}
              onChange={(e) => {
                setForm((f) => ({ ...f, trigger_type: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, trigger_type: '' }))
              }}
            >
              <option value="invoice_overdue">Invoice overdue</option>
              <option value="manual">Manual</option>
            </FieldSelect>
            <FieldInput
              label="Min days overdue"
              required={form.trigger_type === 'invoice_overdue'}
              type="number"
              min={1}
              error={fieldErrors.min_days_overdue}
              value={form.min_days_overdue}
              disabled={form.trigger_type !== 'invoice_overdue'}
              onChange={(e) => {
                setForm((f) => ({ ...f, min_days_overdue: Number(e.target.value) }))
                setFieldErrors((prev) => ({ ...prev, min_days_overdue: '' }))
              }}
            />
            <FieldInput
              label="Delay (days)"
              required
              type="number"
              min={0}
              error={fieldErrors.delay_days}
              value={form.delay_days}
              onChange={(e) => {
                setForm((f) => ({ ...f, delay_days: Number(e.target.value) }))
                setFieldErrors((prev) => ({ ...prev, delay_days: '' }))
              }}
            />
            <FieldInput
              label="Condition: overdue count ≥"
              required
              type="number"
              min={1}
              error={fieldErrors.condition_value}
              value={form.condition_value}
              onChange={(e) => {
                setForm((f) => ({ ...f, condition_value: Number(e.target.value) }))
                setFieldErrors((prev) => ({ ...prev, condition_value: '' }))
              }}
            />
            <FieldInput
              label="Notify message"
              className="sm:col-span-2"
              value={form.notify_message}
              onChange={(e) => setForm((f) => ({ ...f, notify_message: e.target.value }))}
            />
          </div>

          <label className="mb-2 flex min-h-[1.25rem] items-center gap-2 text-sm text-[#334155]">
            <input
              type="checkbox"
              checked={form.require_approval}
              onChange={(e) => setForm((f) => ({ ...f, require_approval: e.target.checked }))}
            />
            Require approval before WhatsApp send
          </label>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
            Pipeline: <strong>Trigger</strong> → Wait {form.delay_days}d → If count ≥{' '}
            {form.condition_value} → Plan WhatsApp
            {form.require_approval ? ' (approval)' : ''} → Notify log
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Creating…' : 'Create workflow'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function WorkflowPipeline({
  steps,
  trigger,
}: {
  steps: AutomationStep[]
  trigger: string
}) {
  const nodes = [
    { key: 'trigger', label: 'Trigger', detail: triggerLabel(trigger), tone: 'bg-[#0F172A] text-white' },
    ...steps.map((step) => ({
      key: `s-${step.position}`,
      label: step.step_type,
      detail: stepTitle(step),
      tone: stepTone(step.step_type),
    })),
  ]

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {nodes.map((node, index) => (
        <div key={node.key} className="flex items-center gap-2">
          {index > 0 ? (
            <span className="text-[#94A3B8]" aria-hidden>
              →
            </span>
          ) : null}
          <div
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold capitalize ring-1 ${
              node.key === 'trigger' ? 'bg-[#0F172A] text-white ring-[#0F172A]' : node.tone
            }`}
          >
            <div className="opacity-80">{node.label}</div>
            <div className="mt-0.5 font-bold normal-case tracking-tight">{node.detail}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode
  label: string
  value: number
  hint?: string
}) {
  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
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
