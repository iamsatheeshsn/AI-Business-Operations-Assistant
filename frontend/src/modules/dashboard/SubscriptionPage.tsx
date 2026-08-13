import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'
import { fetchPlans, fetchSubscription, fetchUsers } from '../../services/auth'
import type { PlanFeature, Subscription, SubscriptionPlan } from '../../types/auth'
import { apiErrorMessage } from '../../services/apiError'
import { useAuth } from '../../hooks/useAuth'
import Button from '../../components/ui/Button'
import {
  IconBot,
  IconCheck,
  IconCredit,
  IconDoc,
  IconSpark,
  IconTeam,
  IconUsers,
} from '../../components/icons'

const FEATURE_META: Record<
  string,
  { label: string; description: string; to?: string }
> = {
  crm: {
    label: 'CRM',
    description: 'Customers and relationship workflows.',
    to: '/app/management/customers',
  },
  finance: {
    label: 'Finance',
    description: 'Invoices, payments, and overdue aging.',
    to: '/app/management/finance/invoices',
  },
  ai_chat: {
    label: 'AI chat',
    description: 'Assistant tools and business Q&A.',
    to: '/app/ai/assistant',
  },
  whatsapp_actions: {
    label: 'WhatsApp actions',
    description: 'Approved outbound WhatsApp automations.',
    to: '/app/operations/automations',
  },
  rag_documents: {
    label: 'RAG documents',
    description: 'Document index used by AI retrieval.',
    to: '/app/ai/documents',
  },
  priority_support: {
    label: 'Priority support',
    description: 'Expedited support for enterprise workspaces.',
  },
}

const ALL_FEATURE_KEYS = [
  'crm',
  'finance',
  'ai_chat',
  'whatsapp_actions',
  'rag_documents',
  'priority_support',
] as const

function featureLabel(key: string) {
  return FEATURE_META[key]?.label ?? key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function planPrice(plan?: SubscriptionPlan | null) {
  if (!plan) return '—'
  const amount = Number(plan.price_monthly)
  if (!Number.isFinite(amount) || amount <= 0) {
    return plan.code === 'enterprise' ? 'Custom' : 'Free'
  }
  return `${plan.currency} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}/mo`
}

function statusTone(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'active':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    case 'trialing':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    case 'past_due':
    case 'canceled':
    case 'cancelled':
      return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

function clampPercent(value: number) {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, value))
}

function featureEnabled(plan: SubscriptionPlan | null | undefined, key: string) {
  return Boolean((plan?.features ?? []).find((f) => f.key === key)?.enabled)
}

function unwrapPlanFeatures(plan: SubscriptionPlan): PlanFeature[] {
  const features = plan.features
  if (!features) return []
  if (Array.isArray(features)) return features
  return []
}

export default function SubscriptionPage() {
  const { user, hasPermission } = useAuth()
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [userCount, setUserCount] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null)

  const canView = hasPermission('billing.view')
  const canManage = hasPermission('billing.manage')
  const canViewUsers = hasPermission('users.view')

  const load = useCallback(async () => {
    if (!canView) return
    setLoading(true)
    setError('')
    try {
      const [current, catalog, users] = await Promise.all([
        fetchSubscription(),
        fetchPlans(),
        canViewUsers ? fetchUsers().catch(() => null) : Promise.resolve(null),
      ])
      const planRows = Array.isArray(catalog) ? catalog : []
      setSubscription(current)
      setPlans(
        planRows.map((plan) => ({
          ...plan,
          features: unwrapPlanFeatures(plan),
        })),
      )
      if (Array.isArray(users)) {
        setUserCount(users.length)
      } else if (users && typeof users === 'object' && 'data' in users) {
        const inner = (users as { data: unknown }).data
        setUserCount(Array.isArray(inner) ? inner.length : null)
      } else {
        setUserCount(null)
      }
      setSelectedPlanId((currentId) => {
        if (currentId && planRows.some((plan) => plan.id === currentId)) return currentId
        return current.plan?.id ?? planRows[0]?.id ?? null
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load subscription. Check billing.view permission.'))
    } finally {
      setLoading(false)
    }
  }, [canView, canViewUsers])

  useEffect(() => {
    void load()
  }, [load])

  const currentPlan = subscription?.plan ?? null
  const orderedPlans = useMemo(() => {
    const order = ['starter', 'professional', 'enterprise']
    return [...plans].sort((a, b) => {
      const ai = order.indexOf(a.code)
      const bi = order.indexOf(b.code)
      if (ai !== bi) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
      return a.max_users - b.max_users
    })
  }, [plans])

  const selectedPlan =
    orderedPlans.find((plan) => plan.id === selectedPlanId) ??
    currentPlan ??
    orderedPlans[0] ??
    null

  const aiQuota = currentPlan?.ai_requests_monthly ?? 0
  const aiUsed = subscription?.ai_requests_used ?? 0
  const aiRemaining =
    subscription?.ai_requests_remaining ??
    (aiQuota > 0 ? Math.max(0, aiQuota - aiUsed) : 0)
  const aiPercent = aiQuota > 0 ? clampPercent((aiUsed / aiQuota) * 100) : 0

  const maxUsers = currentPlan?.max_users ?? 0
  const seatsUsed = userCount ?? 0
  const seatPercent = maxUsers > 0 && userCount != null ? clampPercent((seatsUsed / maxUsers) * 100) : 0
  const seatsNearLimit = maxUsers > 0 && userCount != null && seatsUsed >= maxUsers

  const currentFeatures = useMemo(() => {
    const map = new Map((currentPlan?.features ?? []).map((f) => [f.key, f]))
    return ALL_FEATURE_KEYS.map((key) => {
      const row = map.get(key)
      return {
        key,
        enabled: Boolean(row?.enabled),
        limit_value: row?.limit_value ?? null,
      }
    })
  }, [currentPlan])

  if (!canView) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
          <IconCredit className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Subscription</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">billing.view</code> permission to view plan limits
          and feature flags.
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
                System · Billing
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Subscription</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Plan limits and feature flags that gate AI usage, team seats, documents, and
                WhatsApp actions across later phases.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/management/team">
                <Button variant="onDarkSolid">
                  <IconTeam className="h-4 w-4" />
                  Team seats
                </Button>
              </Link>
              <Link to="/app/ai/assistant">
                <Button variant="onDark">
                  <IconBot className="h-4 w-4" />
                  AI Assistant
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

      {seatsNearLimit ? (
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
          Team seats are at the plan limit ({seatsUsed}/{maxUsers}).{' '}
          <Link to="/app/management/team" className="font-semibold underline">
            Review team
          </Link>{' '}
          or upgrade to add more users.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<IconCredit className="h-5 w-5" />}
          label="Current plan"
          value={currentPlan?.name ?? (loading ? '…' : '—')}
          hint={subscription ? subscription.status : 'No subscription'}
        />
        <StatCard
          icon={<IconSpark className="h-5 w-5" />}
          label="AI requests used"
          value={aiQuota ? `${aiUsed.toLocaleString()} / ${aiQuota.toLocaleString()}` : String(aiUsed)}
          hint={`${aiRemaining.toLocaleString()} remaining this period`}
          emphasize={aiPercent >= 85}
        />
        <StatCard
          icon={<IconUsers className="h-5 w-5" />}
          label="Team seats"
          value={
            maxUsers
              ? userCount != null
                ? `${seatsUsed} / ${maxUsers}`
                : `— / ${maxUsers}`
              : '—'
          }
          hint={userCount == null ? 'Seat usage needs users.view' : 'Active workspace users'}
          emphasize={seatsNearLimit}
        />
        <StatCard
          icon={<IconCheck className="h-5 w-5" />}
          label="Enabled features"
          value={String(currentFeatures.filter((f) => f.enabled).length)}
          hint={`${ALL_FEATURE_KEYS.length} tracked flags`}
        />
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Current subscription</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Workspace billing for {user?.tenant?.name ?? 'this tenant'}.
                </p>
              </div>
              {subscription ? (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(subscription.status)}`}
                >
                  {subscription.status}
                </span>
              ) : null}
            </div>

            {loading && !subscription ? (
              <p className="mt-8 py-6 text-center text-sm text-[#64748B]">Loading subscription…</p>
            ) : !subscription ? (
              <p className="mt-8 py-6 text-center text-sm text-[#64748B]">
                No subscription is attached to this workspace.
              </p>
            ) : (
              <div className="mt-5 space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <MiniStat label="Plan" value={currentPlan?.name ?? '—'} />
                  <MiniStat label="Price" value={planPrice(currentPlan)} />
                  <MiniStat label="Starts" value={formatDate(subscription.starts_at)} />
                  <MiniStat
                    label={subscription.trial_ends_at ? 'Trial ends' : 'Ends'}
                    value={formatDate(subscription.trial_ends_at ?? subscription.ends_at)}
                  />
                </div>

                <UsageMeter
                  label="AI request quota"
                  valueLabel={`${aiUsed.toLocaleString()} used · ${aiRemaining.toLocaleString()} left`}
                  percent={aiPercent}
                  tone={aiPercent >= 85 ? 'warn' : 'ok'}
                />
                <UsageMeter
                  label="Team seats"
                  valueLabel={
                    userCount != null
                      ? `${seatsUsed} of ${maxUsers || '—'} seats`
                      : `${maxUsers || '—'} seat limit`
                  }
                  percent={seatPercent}
                  tone={seatsNearLimit ? 'warn' : 'ok'}
                />
              </div>
            )}
          </article>

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Feature flags</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Flags enforced by the plan gate for AI and product modules.
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-3">
              {currentFeatures.map((feature) => {
                const meta = FEATURE_META[feature.key]
                return (
                  <div
                    key={feature.key}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] px-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-[#0F172A]">{featureLabel(feature.key)}</p>
                        <span
                          className={[
                            'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1',
                            feature.enabled
                              ? 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
                              : 'bg-[#F1F5F9] text-[#64748B] ring-[#E2E8F0]',
                          ].join(' ')}
                        >
                          {feature.enabled ? 'Enabled' : 'Locked'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#64748B]">
                        {meta?.description ?? feature.key}
                        {feature.limit_value ? ` · Limit ${feature.limit_value}` : ''}
                      </p>
                    </div>
                    {meta?.to && feature.enabled ? (
                      <Link to={meta.to}>
                        <Button size="sm" variant="secondary">
                          Open
                        </Button>
                      </Link>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </article>
        </div>

        <aside className="space-y-6 xl:col-span-5">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:sticky xl:top-24">
            <h2 className="text-base font-semibold text-[#0F172A]">Plan catalog</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Compare available plans. Tenant upgrades are applied by platform admins.
            </p>

            {loading && orderedPlans.length === 0 ? (
              <p className="mt-8 py-6 text-center text-sm text-[#64748B]">Loading plans…</p>
            ) : orderedPlans.length === 0 ? (
              <p className="mt-8 py-6 text-center text-sm text-[#64748B]">No active plans found.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {orderedPlans.map((plan) => {
                  const active = selectedPlan?.id === plan.id
                  const current = currentPlan?.id === plan.id
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={[
                        'w-full rounded-2xl border p-4 text-left transition',
                        active
                          ? 'border-[#10B981] bg-[#ECFDF5]/40 ring-2 ring-[#10B981]/20'
                          : 'border-[#E5E7EB] bg-white hover:border-[#10B981]/40',
                      ].join(' ')}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-bold tracking-tight text-[#0F172A]">
                              {plan.name}
                            </h3>
                            {current ? (
                              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#047857]">
                                Current
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm text-[#64748B]">{planPrice(plan)}</p>
                        </div>
                        <div className="text-right text-xs text-[#94A3B8]">
                          <div>{plan.max_users} users</div>
                          <div>{plan.ai_requests_monthly.toLocaleString()} AI / mo</div>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {selectedPlan ? (
              <div className="mt-5 space-y-3 border-t border-[#E5E7EB] pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                  {selectedPlan.name} features
                </p>
                <ul className="space-y-2">
                  {ALL_FEATURE_KEYS.map((key) => {
                    const enabled = featureEnabled(selectedPlan, key)
                    return (
                      <li
                        key={key}
                        className="flex items-center justify-between gap-3 text-sm text-[#475569]"
                      >
                        <span>{featureLabel(key)}</span>
                        <span
                          className={
                            enabled
                              ? 'font-semibold text-[#047857]'
                              : 'font-semibold text-[#94A3B8]'
                          }
                        >
                          {enabled ? 'Included' : '—'}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ) : null}

            <div className="mt-5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3 text-sm text-[#475569]">
              {canManage
                ? 'You can view billing for this workspace. Plan changes are managed from the platform tenants console.'
                : 'Plan changes require a platform administrator or billing owner.'}
              {user?.is_platform_admin ? (
                <>
                  {' '}
                  <Link to="/app/platform/plans" className="font-semibold text-[#065F46] underline">
                    Open platform plans
                  </Link>
                </>
              ) : null}
            </div>
          </article>

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#0F172A]">AI & product gates</h3>
            <p className="mt-1 text-sm text-[#64748B]">
              These modules check plan feature flags before use.
            </p>
            <div className="mt-4 grid gap-2">
              <Link to="/app/ai/assistant">
                <Button variant="secondary" fullWidth>
                  <IconBot className="h-4 w-4" />
                  AI Assistant
                </Button>
              </Link>
              <Link to="/app/ai/documents">
                <Button variant="secondary" fullWidth>
                  <IconDoc className="h-4 w-4" />
                  Documents (RAG)
                </Button>
              </Link>
              <Link to="/app/management/team">
                <Button variant="secondary" fullWidth>
                  <IconTeam className="h-4 w-4" />
                  Team seats
                </Button>
              </Link>
            </div>
          </article>
        </aside>
      </section>
    </div>
  )
}

function UsageMeter({
  label,
  valueLabel,
  percent,
  tone,
}: {
  label: string
  valueLabel: string
  percent: number
  tone: 'ok' | 'warn'
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[#0F172A]">{label}</p>
        <p className="text-xs text-[#64748B]">{valueLabel}</p>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#E2E8F0]">
        <div
          className={[
            'h-full rounded-full transition-all',
            tone === 'warn' ? 'bg-[#F59E0B]' : 'bg-[#059669]',
          ].join(' ')}
          style={{ width: `${clampPercent(percent)}%` }}
        />
      </div>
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
  value: string
  hint?: string
  emphasize?: boolean
}) {
  return (
    <article
      className={[
        'rounded-2xl border bg-white p-5 shadow-sm',
        emphasize ? 'border-[#FDE68A] ring-1 ring-[#FDE68A]/70' : 'border-[#E5E7EB]',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#ECFDF5] text-[#065F46]">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-xl font-bold tracking-tight text-[#0F172A]">{value}</p>
      <p className="mt-1 text-sm font-semibold text-[#0F172A]">{label}</p>
      {hint ? <p className="mt-0.5 text-xs text-[#94A3B8]">{hint}</p> : null}
    </article>
  )
}
