import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import api from '../../services/api'
import { fetchPlans } from '../../services/auth'
import type { SubscriptionPlan } from '../../types/auth'
import { useAuth } from '../../hooks/useAuth'
import { homePathFor } from '../../app/homePath'
import { apiErrorMessage } from '../../services/apiError'
import Button from '../../components/ui/Button'
import { FilterBar, SearchField } from '../../components/ui/FilterBar'
import {
  IconBuilding,
  IconCredit,
  IconSettings,
  IconShield,
  IconTeam,
  IconUsers,
} from '../../components/icons'

type TenantRow = {
  id: number
  name: string
  slug: string
  status: string
  users_count?: number
  timezone?: string
  default_currency?: string
  subscription?: {
    status?: string
    plan?: { name?: string; code?: string; ai_requests_monthly?: number }
  }
  created_at?: string
}

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const inner = (payload as { data: unknown }).data
    if (Array.isArray(inner)) return inner as T[]
  }
  return []
}

function statusTone(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'active':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    case 'trialing':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    case 'past_due':
      return 'bg-[#FFF7ED] text-[#C2410C] ring-[#FED7AA]'
    case 'canceled':
    case 'inactive':
      return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

function formatLabel(value?: string) {
  if (!value) return '—'
  return value.replace(/_/g, ' ')
}

function formatDate(value?: string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function PlatformDashboardPage() {
  const { user } = useAuth()
  const [tenants, setTenants] = useState<TenantRow[]>([])
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'trialing' | 'other'>('all')

  const load = useCallback(async () => {
    if (!user?.is_platform_admin) return
    setLoading(true)
    setError('')
    try {
      const [tenantRes, planRows] = await Promise.all([api.get('/admin/tenants'), fetchPlans()])
      setTenants(unwrapList<TenantRow>(tenantRes.data.data ?? tenantRes.data))
      setPlans(planRows)
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load platform overview.'))
    } finally {
      setLoading(false)
    }
  }, [user?.is_platform_admin])

  useEffect(() => {
    void load()
  }, [load])

  const stats = useMemo(() => {
    const active = tenants.filter((t) => t.status === 'active').length
    const inactive = tenants.length - active
    const users = tenants.reduce((sum, t) => sum + (t.users_count ?? 0), 0)
    const trialing = tenants.filter((t) => t.subscription?.status === 'trialing').length
    const paid = tenants.filter((t) => t.subscription?.status === 'active').length
    const avgUsers = tenants.length ? Math.round((users / tenants.length) * 10) / 10 : 0
    return {
      total: tenants.length,
      active,
      inactive,
      users,
      trialing,
      paid,
      plans: plans.length,
      avgUsers,
    }
  }, [tenants, plans])

  const planMix = useMemo(() => {
    const counts = new Map<string, number>()
    for (const tenant of tenants) {
      const key = tenant.subscription?.plan?.name ?? 'Unassigned'
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const total = tenants.length || 1
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count, pct: Math.round((count / total) * 100) }))
      .sort((a, b) => b.count - a.count)
  }, [tenants])

  const filteredTenants = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tenants.filter((tenant) => {
      const sub = (tenant.subscription?.status ?? '').toLowerCase()
      if (statusFilter === 'active' && tenant.status !== 'active') return false
      if (statusFilter === 'trialing' && sub !== 'trialing') return false
      if (statusFilter === 'other' && (tenant.status === 'active' || sub === 'trialing')) return false
      if (!q) return true
      return (
        tenant.name.toLowerCase().includes(q) ||
        tenant.slug.toLowerCase().includes(q) ||
        (tenant.subscription?.plan?.name ?? '').toLowerCase().includes(q)
      )
    })
  }, [tenants, query, statusFilter])

  if (!user?.is_platform_admin) {
    return <Navigate to={homePathFor(user)} replace />
  }

  const firstName = user?.name?.split(' ')[0] ?? 'Admin'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const healthLabel =
    stats.total === 0
      ? 'No tenants yet'
      : stats.active / stats.total >= 0.8
        ? 'Healthy'
        : stats.active / stats.total >= 0.5
          ? 'Watch'
          : 'Needs attention'

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#065F46] px-6 py-7 sm:px-8">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_15%_20%,#34D399_0,transparent_42%),radial-gradient(circle_at_85%_10%,#60A5FA_0,transparent_36%)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                Platform console
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                {greeting}, {firstName}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Overview of tenants, plans, and platform health for Aureon Super Admins.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white ring-1 ring-white/15">
                  Health · {healthLabel}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/15">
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
              <Link to="/app/platform/tenants">
                <Button>
                  <IconBuilding className="h-4 w-4" />
                  Manage tenants
                </Button>
              </Link>
              <Link to="/app/platform/plans">
                <Button variant="onDarkSolid">
                  <IconCredit className="h-4 w-4" />
                  View plans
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
          icon={<IconBuilding className="h-5 w-5" />}
          label="Active tenants"
          value={loading ? '—' : String(stats.active)}
          hint={`${stats.total} total · ${stats.inactive} inactive`}
        />
        <StatCard
          icon={<IconUsers className="h-5 w-5" />}
          label="Workspace users"
          value={loading ? '—' : String(stats.users)}
          hint={`Avg ${stats.avgUsers} users / tenant`}
        />
        <StatCard
          icon={<IconTeam className="h-5 w-5" />}
          label="On trial"
          value={loading ? '—' : String(stats.trialing)}
          hint={`${stats.paid} on paid/active billing`}
        />
        <StatCard
          icon={<IconCredit className="h-5 w-5" />}
          label="Catalog plans"
          value={loading ? '—' : String(stats.plans)}
          hint="Available in subscription catalog"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Tenants</h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                {filteredTenants.length} shown · search and filter without leaving the dashboard
              </p>
            </div>
            <Link
              to="/app/platform/tenants"
              className="text-sm font-semibold text-[#059669] hover:underline"
            >
              Open full list
            </Link>
          </div>

          <div className="border-b border-[#E5E7EB] px-5 py-3">
            <FilterBar>
              <SearchField
                value={query}
                onChange={setQuery}
                placeholder="Search name, slug, or plan…"
                aria-label="Search tenants"
              />
              {(
                [
                  ['all', 'All'],
                  ['active', 'Active'],
                  ['trialing', 'Trialing'],
                  ['other', 'Other'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatusFilter(value)}
                  className={[
                    'ui-filter-chip',
                    statusFilter === value ? 'ui-filter-chip--active' : 'ui-filter-chip--idle',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </FilterBar>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-medium">Workspace</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Subscription</th>
                  <th className="px-5 py-3 font-medium">Users</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-[#64748B]">
                      Loading platform data…
                    </td>
                  </tr>
                ) : filteredTenants.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-[#64748B]">
                      {tenants.length === 0
                        ? 'No tenants yet. New registrations will appear here.'
                        : 'No tenants match your search or filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredTenants.slice(0, 8).map((tenant) => (
                    <tr key={tenant.id} className="border-b border-[#E5E7EB] last:border-0 hover:bg-[#F8FAFC]/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-[#0F172A]">{tenant.name}</div>
                        <div className="text-xs text-[#94A3B8]">
                          {tenant.slug}
                          {tenant.default_currency ? ` · ${tenant.default_currency}` : ''}
                          {tenant.timezone ? ` · ${tenant.timezone}` : ''}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tone={statusTone(tenant.status)}>{formatLabel(tenant.status)}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[#0F172A]">
                          {tenant.subscription?.plan?.name ?? '—'}
                        </div>
                        <div className="mt-1">
                          <Badge tone={statusTone(tenant.subscription?.status)}>
                            {formatLabel(tenant.subscription?.status)}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium">{tenant.users_count ?? 0}</td>
                      <td className="px-5 py-3.5 text-[#64748B]">{formatDate(tenant.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {!loading && filteredTenants.length > 8 ? (
            <div className="border-t border-[#E5E7EB] px-5 py-3 text-center text-sm text-[#64748B]">
              Showing 8 of {filteredTenants.length}.{' '}
              <Link to="/app/platform/tenants" className="font-semibold text-[#059669] hover:underline">
                View all tenants
              </Link>
            </div>
          ) : null}
        </div>

        <div className="space-y-6 xl:col-span-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-[#0F172A]">Plan mix</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">How workspaces are distributed across plans.</p>
            <div className="mt-5 space-y-3">
              {loading ? (
                <p className="text-sm text-[#64748B]">Loading…</p>
              ) : planMix.length === 0 ? (
                <p className="text-sm text-[#64748B]">No subscription data yet.</p>
              ) : (
                planMix.map((row) => (
                  <div key={row.name}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-[#0F172A]">{row.name}</span>
                      <span className="text-[#64748B]">
                        {row.count} · {row.pct}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
                      <div
                        className="h-full rounded-full bg-[#065F46]"
                        style={{ width: `${Math.max(row.pct, 4)}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0F172A]">Catalog snapshot</h2>
              <Link to="/app/platform/plans" className="text-xs font-semibold text-[#059669] hover:underline">
                All plans
              </Link>
            </div>
            <ul className="mt-4 space-y-3">
              {loading ? (
                <li className="text-sm text-[#64748B]">Loading…</li>
              ) : plans.length === 0 ? (
                <li className="text-sm text-[#64748B]">No plans in catalog.</li>
              ) : (
                plans.slice(0, 3).map((plan) => (
                  <li
                    key={plan.id}
                    className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A]">{plan.name}</div>
                        <div className="text-xs text-[#94A3B8]">{plan.code}</div>
                      </div>
                      <div className="text-right text-sm font-semibold text-[#065F46]">
                        {plan.currency} {Number(plan.price_monthly).toLocaleString()}
                        <span className="block text-[11px] font-medium text-[#94A3B8]">/ month</span>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#64748B]">
                      <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-[#E5E7EB]">
                        {plan.max_users} users
                      </span>
                      <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-[#E5E7EB]">
                        {plan.ai_requests_monthly.toLocaleString()} AI / mo
                      </span>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-[#0F172A]">Quick actions</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">Jump to common Super Admin controls.</p>
            <ul className="mt-4 space-y-1.5">
              <QuickLink
                to="/app/platform/tenants"
                icon={<IconBuilding className="h-4 w-4" />}
                title="Tenants"
                desc="Review every workspace and subscription."
              />
              <QuickLink
                to="/app/platform/plans"
                icon={<IconCredit className="h-4 w-4" />}
                title="Plans"
                desc="Inspect pricing and AI quotas."
              />
              <QuickLink
                to="/app/settings/rbac"
                icon={<IconShield className="h-4 w-4" />}
                title="RBAC"
                desc="Platform access model reference."
              />
              <QuickLink
                to="/app/settings/general"
                icon={<IconSettings className="h-4 w-4" />}
                title="General"
                desc="Platform settings overview."
              />
              <QuickLink
                to="/app/account/profile"
                icon={<IconUsers className="h-4 w-4" />}
                title="Profile"
                desc="Update your Super Admin account."
              />
            </ul>
          </div>
        </div>
      </section>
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
  value: string
  hint: string
}) {
  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#ECFDF5] text-[#065F46]">
          {icon}
        </span>
        <span className="text-2xl font-bold tracking-tight text-[#0F172A]">{value}</span>
      </div>
      <p className="mt-3 text-sm font-semibold text-[#0F172A]">{label}</p>
      <p className="mt-0.5 text-xs text-[#94A3B8]">{hint}</p>
    </article>
  )
}

function Badge({ children, tone }: { children: ReactNode; tone: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${tone}`}>
      {children}
    </span>
  )
}

function QuickLink({
  to,
  icon,
  title,
  desc,
}: {
  to: string
  icon: ReactNode
  title: string
  desc: string
}) {
  return (
    <li>
      <Link
        to={to}
        className="flex items-start gap-3 rounded-xl border border-transparent px-3 py-2.5 transition hover:border-[#E5E7EB] hover:bg-[#F8FAFC]"
      >
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#ECFDF5] text-[#065F46]">
          {icon}
        </span>
        <span>
          <span className="block text-sm font-semibold text-[#0F172A]">{title}</span>
          <span className="block text-xs text-[#64748B]">{desc}</span>
        </span>
      </Link>
    </li>
  )
}
