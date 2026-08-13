import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { homePathFor } from '../../app/homePath'
import { isPlatformOnlyUser } from '../../app/navigation'
import { apiErrorMessage } from '../../services/apiError'
import { fetchCustomers, fetchInvoices, fetchOverdue, money } from '../../services/business'
import { fetchUsers, fetchSubscription } from '../../services/auth'
import { fetchActions } from '../../services/ai'
import { fetchDocuments } from '../../services/documents'
import api from '../../services/api'
import type { AiAction } from '../../types/ai'
import type { Customer, Invoice, OverdueSummary } from '../../types/business'
import type { AuthUser, Subscription } from '../../types/auth'
import type { KnowledgeDocument } from '../../types/documents'
import Button from '../../components/ui/Button'
import {
  IconAlert,
  IconBot,
  IconChart,
  IconClipboard,
  IconCredit,
  IconDoc,
  IconInvoice,
  IconSpark,
  IconTeam,
  IconUsers,
} from '../../components/icons'

type Automation = {
  id: number
  name: string
  trigger_type: string
  is_active: boolean
  last_run_at: string | null
}

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const inner = (payload as { data: unknown }).data
    if (Array.isArray(inner)) return inner as T[]
  }
  return []
}

function roleTitle(slug: string) {
  return slug.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function statusTone(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'active':
    case 'paid':
    case 'approved':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    case 'trialing':
    case 'pending':
    case 'sent':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    case 'overdue':
    case 'past_due':
      return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
    case 'partial':
    case 'draft':
      return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

export default function OverviewPage() {
  const { user, hasPermission } = useAuth()

  if (isPlatformOnlyUser(user)) {
    return <Navigate to={homePathFor(user)} replace />
  }

  return <TenantDashboard />
}

function TenantDashboard() {
  const { user, hasPermission } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [overdue, setOverdue] = useState<OverdueSummary | null>(null)
  const [team, setTeam] = useState<AuthUser[]>([])
  const [actions, setActions] = useState<AiAction[]>([])
  const [automations, setAutomations] = useState<Automation[]>([])
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([])
  const [subscription, setSubscription] = useState<Subscription | null>(
    user?.tenant?.subscription ?? null,
  )

  const canCustomers = hasPermission('crm.customers.view')
  const canFinance = hasPermission('finance.invoices.view')
  const canUsers = hasPermission('users.view')
  const canApprovals = hasPermission('ai.actions.approve')
  const canDocs = hasPermission('ai.documents.manage')
  const canAi = hasPermission('ai.chat')
  const canBilling = hasPermission('billing.view')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const tasks: Array<Promise<void>> = []

      if (canCustomers) {
        tasks.push(
          fetchCustomers()
            .then((rows) => setCustomers(rows))
            .catch(() => setCustomers([])),
        )
      }
      if (canFinance) {
        tasks.push(
          fetchInvoices()
            .then((rows) => setInvoices(rows))
            .catch(() => setInvoices([])),
        )
        tasks.push(
          fetchOverdue()
            .then((summary) => setOverdue(summary))
            .catch(() => setOverdue(null)),
        )
      }
      if (canUsers) {
        tasks.push(
          fetchUsers()
            .then((rows) => setTeam(unwrapList<AuthUser>(rows)))
            .catch(() => setTeam([])),
        )
      }
      if (canApprovals) {
        tasks.push(
          fetchActions('awaiting_approval')
            .then((rows) => setActions(Array.isArray(rows) ? rows : unwrapList<AiAction>(rows)))
            .catch(() => setActions([])),
        )
        tasks.push(
          api
            .get('/automations')
            .then((res) => setAutomations(unwrapList<Automation>(res.data.data ?? res.data)))
            .catch(() => setAutomations([])),
        )
      }
      if (canDocs) {
        tasks.push(
          fetchDocuments()
            .then((rows) => setDocuments(Array.isArray(rows) ? rows : []))
            .catch(() => setDocuments([])),
        )
      }
      if (canBilling) {
        tasks.push(
          fetchSubscription()
            .then((sub) => setSubscription(sub))
            .catch(() => setSubscription(user?.tenant?.subscription ?? null)),
        )
      }

      await Promise.all(tasks)
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load dashboard.'))
    } finally {
      setLoading(false)
    }
  }, [
    canApprovals,
    canBilling,
    canCustomers,
    canDocs,
    canFinance,
    canUsers,
    user?.tenant?.subscription,
  ])

  useEffect(() => {
    void load()
  }, [load])

  const firstName = user?.name?.split(' ')[0] ?? 'there'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const currency = user?.tenant?.default_currency ?? overdue?.currency ?? 'AED'

  const invoiceStats = useMemo(() => {
    const open = invoices.filter((inv) =>
      ['sent', 'partial', 'overdue'].includes((inv.status ?? '').toLowerCase()),
    )
    const paid = invoices.filter((inv) => (inv.status ?? '').toLowerCase() === 'paid')
    const openTotal = open.reduce((sum, inv) => sum + Number(inv.balance_due || 0), 0)
    return {
      total: invoices.length,
      open: open.length,
      paid: paid.length,
      openTotal,
    }
  }, [invoices])

  const aiQuota = subscription?.plan?.ai_requests_monthly ?? 0
  const aiUsed = subscription?.ai_requests_used ?? 0
  const aiRemaining =
    subscription?.ai_requests_remaining ??
    (aiQuota > 0 ? Math.max(aiQuota - aiUsed, 0) : null)
  const aiPct = aiQuota > 0 ? Math.min(100, Math.round((aiUsed / aiQuota) * 100)) : 0

  const pendingActions = actions.filter((a) =>
    ['pending', 'awaiting_approval'].includes((a.status ?? '').toLowerCase()),
  )
  const activeAutomations = automations.filter((a) => a.is_active)
  const recentInvoices = useMemo(
    () =>
      [...invoices]
        .sort((a, b) => String(b.issue_date).localeCompare(String(a.issue_date)))
        .slice(0, 5),
    [invoices],
  )
  const overdueRows = (overdue?.data ?? []).slice(0, 5)

  const quickActions = [
    canAi
      ? {
          label: 'Ask AI',
          desc: 'Get a brief or answer from your data',
          to: '/app/ai/assistant',
          icon: <IconSpark className="h-5 w-5" />,
          primary: true,
        }
      : null,
    canFinance
      ? {
          label: 'Overdue invoices',
          desc: `${overdue?.count ?? 0} need attention`,
          to: '/app/management/finance/overdue',
          icon: <IconAlert className="h-5 w-5" />,
        }
      : null,
    canApprovals
      ? {
          label: 'Approvals',
          desc: `${pendingActions.length} pending`,
          to: '/app/operations/approvals',
          icon: <IconClipboard className="h-5 w-5" />,
        }
      : null,
    canCustomers
      ? {
          label: 'Customers',
          desc: `${customers.length} in CRM`,
          to: '/app/management/customers',
          icon: <IconUsers className="h-5 w-5" />,
        }
      : null,
    canFinance
      ? {
          label: 'Invoices',
          desc: `${invoiceStats.total} total`,
          to: '/app/management/finance/invoices',
          icon: <IconInvoice className="h-5 w-5" />,
        }
      : null,
    canFinance
      ? {
          label: 'Forecasts',
          desc: 'Revenue, cash, churn',
          to: '/app/ai/forecasts',
          icon: <IconChart className="h-5 w-5" />,
        }
      : null,
    canApprovals
      ? {
          label: 'Automations',
          desc: `${activeAutomations.length} active`,
          to: '/app/operations/automations',
          icon: <IconBot className="h-5 w-5" />,
        }
      : null,
    canDocs
      ? {
          label: 'Documents',
          desc: `${documents.length} indexed`,
          to: '/app/ai/documents',
          icon: <IconDoc className="h-5 w-5" />,
        }
      : null,
    canUsers
      ? {
          label: 'Team',
          desc: `${team.length} members`,
          to: '/app/management/team',
          icon: <IconTeam className="h-5 w-5" />,
        }
      : null,
    canBilling
      ? {
          label: 'Subscription',
          desc: subscription?.plan?.name ?? 'Plan',
          to: '/app/system/subscription',
          icon: <IconCredit className="h-5 w-5" />,
        }
      : null,
  ].filter(Boolean) as Array<{
    label: string
    desc: string
    to: string
    icon: ReactNode
    primary?: boolean
  }>

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#065F46] px-6 py-7 sm:px-8">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_18%_20%,#34D399_0,transparent_42%),radial-gradient(circle_at_82%_0%,#60A5FA_0,transparent_35%)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                Workspace · Dashboard
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                {greeting}, {firstName}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Operations snapshot for {user?.tenant?.name ?? 'your workspace'} — finance, AI,
                automations, and team activity in one place.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(user?.roles ?? []).map((role) => (
                  <span
                    key={role}
                    className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/20"
                  >
                    {roleTitle(role)}
                  </span>
                ))}
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/80 ring-1 ring-white/15">
                  {new Date().toLocaleDateString(undefined, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canAi ? (
                <Link to="/app/ai/assistant">
                  <Button>
                    <IconSpark className="h-4 w-4" />
                    Ask AI
                  </Button>
                </Link>
              ) : null}
              {canFinance ? (
                <Link to="/app/management/finance/overdue">
                  <Button variant="onDarkSolid">
                    <IconAlert className="h-4 w-4" />
                    Overdue
                  </Button>
                </Link>
              ) : null}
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
        <KpiCard
          icon={<IconUsers className="h-5 w-5" />}
          label="Customers"
          value={canCustomers ? String(customers.length) : '—'}
          hint={canCustomers ? 'Active CRM contacts' : 'No access'}
          to={canCustomers ? '/app/management/customers' : undefined}
          loading={loading && canCustomers}
        />
        <KpiCard
          icon={<IconInvoice className="h-5 w-5" />}
          label="Open invoices"
          value={canFinance ? String(invoiceStats.open) : '—'}
          hint={
            canFinance
              ? `${money(invoiceStats.openTotal, currency)} outstanding`
              : 'No access'
          }
          to={canFinance ? '/app/management/finance/invoices' : undefined}
          loading={loading && canFinance}
        />
        <KpiCard
          icon={<IconAlert className="h-5 w-5" />}
          label="Overdue"
          value={canFinance ? String(overdue?.count ?? 0) : '—'}
          hint={
            canFinance
              ? `${money(overdue?.total_outstanding ?? 0, currency)} past due`
              : 'No access'
          }
          to={canFinance ? '/app/management/finance/overdue' : undefined}
          tone={(overdue?.count ?? 0) > 0 ? 'danger' : 'default'}
          loading={loading && canFinance}
        />
        <KpiCard
          icon={<IconClipboard className="h-5 w-5" />}
          label="Pending approvals"
          value={canApprovals ? String(pendingActions.length) : '—'}
          hint={
            canApprovals
              ? `${activeAutomations.length} automations active`
              : 'No access'
          }
          to={canApprovals ? '/app/operations/approvals' : undefined}
          loading={loading && canApprovals}
        />
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">AI usage this cycle</h2>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  {subscription?.plan?.name
                    ? `${subscription.plan.name} · ${subscription.status ?? 'n/a'}`
                    : 'Subscription quota'}
                </p>
              </div>
              {canBilling ? (
                <Link
                  to="/app/system/subscription"
                  className="text-xs font-semibold text-[#059669] hover:underline"
                >
                  Manage plan
                </Link>
              ) : null}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <Metric label="Used" value={String(aiUsed)} />
              <Metric
                label="Remaining"
                value={aiRemaining != null ? String(aiRemaining) : '—'}
              />
              <Metric
                label="Monthly quota"
                value={aiQuota ? aiQuota.toLocaleString() : '—'}
              />
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-xs text-[#64748B]">
                <span>Quota utilization</span>
                <span className="font-semibold text-[#0F172A]">{aiPct}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#F1F5F9]">
                <div
                  className={`h-full rounded-full transition-all ${
                    aiPct >= 90 ? 'bg-[#DC2626]' : aiPct >= 70 ? 'bg-[#F59E0B]' : 'bg-[#065F46]'
                  }`}
                  style={{ width: `${aiPct}%` }}
                />
              </div>
            </div>
          </article>

          {canFinance ? (
            <article className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    {(overdue?.count ?? 0) > 0 ? 'Overdue invoices' : 'Recent invoices'}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    {(overdue?.count ?? 0) > 0
                      ? 'Highest-priority collections'
                      : 'Latest billing activity'}
                  </p>
                </div>
                <Link
                  to={
                    (overdue?.count ?? 0) > 0
                      ? '/app/management/finance/overdue'
                      : '/app/management/finance/invoices'
                  }
                >
                  <Button size="sm" variant="secondary">
                    View all
                  </Button>
                </Link>
              </div>

              {(overdue?.count ?? 0) > 0 ? (
                <InvoiceTable
                  rows={overdueRows}
                  currency={currency}
                  empty="No overdue invoices."
                  loading={loading}
                />
              ) : (
                <InvoiceTable
                  rows={recentInvoices}
                  currency={currency}
                  empty="No invoices yet."
                  loading={loading}
                />
              )}
            </article>
          ) : (
            <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold text-[#0F172A]">Finance</h2>
              <p className="mt-2 text-sm text-[#64748B]">
                Invoice and overdue data requires finance access.
              </p>
            </article>
          )}

          {canApprovals ? (
            <article className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A]">Pending approvals</h2>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    AI and automation actions waiting for review
                  </p>
                </div>
                <Link to="/app/operations/approvals">
                  <Button size="sm" variant="secondary">
                    Open inbox
                  </Button>
                </Link>
              </div>
              <ul className="divide-y divide-[#E5E7EB]">
                {loading ? (
                  <li className="px-5 py-10 text-center text-sm text-[#64748B]">Loading…</li>
                ) : pendingActions.length === 0 ? (
                  <li className="px-5 py-10 text-center text-sm text-[#64748B]">
                    No pending approvals. You&apos;re clear.
                  </li>
                ) : (
                  pendingActions.slice(0, 5).map((action) => (
                    <li key={action.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold capitalize text-[#0F172A]">
                          {action.action_type?.replace(/_/g, ' ') || `Action #${action.id}`}
                        </div>
                        <div className="truncate text-xs text-[#94A3B8]">
                          {action.payload?.message_preview || formatDate(action.created_at)}
                        </div>
                      </div>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(action.status)}`}
                      >
                        {action.status}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </article>
          ) : null}
        </div>

        <aside className="space-y-6 xl:col-span-4">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-[#0F172A]">Quick actions</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Jump to the tools available for your role.
            </p>
            <div className="mt-4 grid gap-2">
              {quickActions.length === 0 ? (
                <p className="text-sm text-[#64748B]">No quick actions for this role.</p>
              ) : (
                quickActions.map((action) => (
                  <Link
                    key={action.to}
                    to={action.to}
                    className={[
                      'flex items-center gap-3 rounded-xl border px-3 py-3 transition',
                      action.primary
                        ? 'border-[#065F46] bg-[#ECFDF5] hover:bg-[#D1FAE5]'
                        : 'border-[#E5E7EB] hover:border-[#10B981]/50 hover:bg-[#F8FAFC]',
                    ].join(' ')}
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#065F46] shadow-sm ring-1 ring-[#E5E7EB]">
                      {action.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#0F172A]">
                        {action.label}
                      </span>
                      <span className="block text-xs text-[#64748B]">{action.desc}</span>
                    </span>
                  </Link>
                ))
              )}
            </div>
          </article>

          {canApprovals ? (
            <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#0F172A]">Automations</h2>
                <Link
                  to="/app/operations/automations"
                  className="text-xs font-semibold text-[#059669] hover:underline"
                >
                  Manage
                </Link>
              </div>
              <ul className="mt-4 space-y-2">
                {loading ? (
                  <li className="py-6 text-center text-sm text-[#64748B]">Loading…</li>
                ) : automations.length === 0 ? (
                  <li className="py-6 text-center text-sm text-[#64748B]">No automations configured.</li>
                ) : (
                  automations.slice(0, 4).map((automation) => (
                    <li
                      key={automation.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E7EB] px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#0F172A]">
                          {automation.name}
                        </div>
                        <div className="text-xs text-[#94A3B8]">
                          {automation.trigger_type.replace(/_/g, ' ')}
                          {automation.last_run_at
                            ? ` · last ${formatDate(automation.last_run_at)}`
                            : ''}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                          automation.is_active
                            ? 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
                            : 'bg-[#F1F5F9] text-[#64748B] ring-[#E2E8F0]'
                        }`}
                      >
                        {automation.is_active ? 'Active' : 'Paused'}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </article>
          ) : null}

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-[#0F172A]">Workspace</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <Row label="Company" value={user?.tenant?.name ?? '—'} />
              <Row label="Timezone" value={user?.tenant?.timezone ?? '—'} />
              <Row label="Currency" value={user?.tenant?.default_currency ?? '—'} />
              <Row label="Locale" value={user?.tenant?.locale ?? '—'} />
              <Row
                label="Team"
                value={canUsers ? `${team.length} users` : 'Restricted'}
              />
              <Row
                label="Knowledge"
                value={canDocs ? `${documents.length} docs` : 'Restricted'}
              />
            </dl>
            {hasPermission('tenant.update') ? (
              <Link to="/app/settings/general" className="mt-4 block">
                <Button variant="secondary" fullWidth>
                  Workspace settings
                </Button>
              </Link>
            ) : null}
          </article>
        </aside>
      </section>
    </div>
  )
}

function KpiCard({
  icon,
  label,
  value,
  hint,
  to,
  tone = 'default',
  loading,
}: {
  icon: ReactNode
  label: string
  value: string
  hint: string
  to?: string
  tone?: 'default' | 'danger'
  loading?: boolean
}) {
  const body = (
    <article
      className={[
        'rounded-2xl border bg-white p-5 shadow-sm transition',
        tone === 'danger' ? 'border-[#FECACA]' : 'border-[#E5E7EB]',
        to ? 'hover:border-[#10B981]/60 hover:shadow-md' : '',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={[
            'grid h-10 w-10 place-items-center rounded-xl',
            tone === 'danger' ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'bg-[#ECFDF5] text-[#065F46]',
          ].join(' ')}
        >
          {icon}
        </span>
        <span className="text-2xl font-bold tracking-tight text-[#0F172A]">
          {loading ? '…' : value}
        </span>
      </div>
      <p className="mt-3 text-sm font-semibold text-[#0F172A]">{label}</p>
      <p className="mt-0.5 text-xs text-[#94A3B8]">{hint}</p>
    </article>
  )

  if (!to) return body
  return <Link to={to}>{body}</Link>
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3">
      <div className="text-xs text-[#94A3B8]">{label}</div>
      <div className="mt-1 text-lg font-bold tracking-tight text-[#0F172A]">{value}</div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#F1F5F9] pb-2 last:border-0">
      <dt className="text-[#94A3B8]">{label}</dt>
      <dd className="text-right font-medium text-[#0F172A]">{value}</dd>
    </div>
  )
}

function InvoiceTable({
  rows,
  currency,
  empty,
  loading,
}: {
  rows: Invoice[]
  currency: string
  empty: string
  loading?: boolean
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-[#64748B]">
          <tr>
            <th className="px-5 py-3 font-medium">Invoice</th>
            <th className="px-5 py-3 font-medium">Customer</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 font-medium text-right">Balance</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={4} className="px-5 py-10 text-center text-[#64748B]">
                Loading invoices…
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-5 py-10 text-center text-[#64748B]">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((invoice) => (
              <tr key={invoice.id} className="border-b border-[#E5E7EB] last:border-0">
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">{invoice.number}</div>
                  <div className="text-xs text-[#94A3B8]">Due {formatDate(invoice.due_date)}</div>
                </td>
                <td className="px-5 py-3.5 text-[#475569]">
                  {invoice.customer?.name ?? `Customer #${invoice.customer_id}`}
                </td>
                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(invoice.status)}`}
                  >
                    {invoice.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right font-semibold text-[#0F172A]">
                  {money(invoice.balance_due, invoice.currency || currency)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
