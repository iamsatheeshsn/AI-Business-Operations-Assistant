import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  createAdminPlan,
  deleteAdminPlan,
  listAdminPlans,
  listAdminTenants,
  updateAdminPlan,
  type AdminPlan,
  type AdminTenant,
} from '../../services/platformAdmin'
import { useAuth } from '../../hooks/useAuth'
import { useFeedback } from '../../hooks/useFeedback'
import { homePathFor } from '../../app/homePath'
import { apiErrorMessage } from '../../services/apiError'
import Button from '../../components/ui/Button'
import { FilterBar, SearchField } from '../../components/ui/FilterBar'
import {
  FieldInput,
  FormBanner,
  requiredMessage,
} from '../../components/ui/FormField'
import Modal from '../../components/ui/Modal'
import {
  IconBuilding,
  IconCredit,
  IconSpark,
  IconTeam,
  IconUsers,
} from '../../components/icons'

const FEATURE_KEYS = [
  'crm',
  'finance',
  'ai_chat',
  'whatsapp_actions',
  'rag_documents',
  'priority_support',
] as const

type PlanForm = {
  code: string
  name: string
  max_users: number
  ai_requests_monthly: number
  price_monthly: number
  currency: string
  is_active: boolean
  features: Record<string, boolean>
}

function featureLabel(key: string) {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function money(plan: AdminPlan) {
  const amount = Number(plan.price_monthly)
  if (!Number.isFinite(amount) || amount <= 0) {
    return plan.code === 'enterprise' ? 'Custom' : 'Free'
  }
  return `${plan.currency} ${amount.toLocaleString()}`
}

function emptyForm(): PlanForm {
  return {
    code: '',
    name: '',
    max_users: 10,
    ai_requests_monthly: 5000,
    price_monthly: 0,
    currency: 'AED',
    is_active: true,
    features: Object.fromEntries(FEATURE_KEYS.map((key) => [key, key !== 'priority_support'])),
  }
}

function formFromPlan(plan: AdminPlan): PlanForm {
  const features = Object.fromEntries(FEATURE_KEYS.map((key) => [key, false]))
  for (const feature of plan.features ?? []) {
    features[feature.key] = Boolean(feature.enabled)
  }
  return {
    code: plan.code,
    name: plan.name,
    max_users: plan.max_users,
    ai_requests_monthly: plan.ai_requests_monthly,
    price_monthly: Number(plan.price_monthly) || 0,
    currency: plan.currency,
    is_active: plan.is_active !== false,
    features,
  }
}

export default function PlansPage() {
  const { user } = useAuth()
  const { success, confirm } = useFeedback()
  const [plans, setPlans] = useState<AdminPlan[]>([])
  const [tenants, setTenants] = useState<AdminTenant[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [priceFilter, setPriceFilter] = useState<'all' | 'free' | 'paid' | 'custom'>('all')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [compareIds, setCompareIds] = useState<number[]>([])
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [form, setForm] = useState<PlanForm>(emptyForm)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [editingId, setEditingId] = useState<number | null>(null)

  const load = useCallback(async () => {
    if (!user?.is_platform_admin) return
    setLoading(true)
    setError('')
    try {
      const [planRows, tenantRows] = await Promise.all([listAdminPlans(), listAdminTenants()])
      setPlans(planRows)
      setTenants(tenantRows)
      setSelectedId((current) => current ?? planRows[0]?.id ?? null)
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load plans.'))
    } finally {
      setLoading(false)
    }
  }, [user?.is_platform_admin])

  useEffect(() => {
    void load()
  }, [load])

  const adoption = useMemo(() => {
    const byCode = new Map<string, number>()
    for (const tenant of tenants) {
      const code = tenant.subscription?.plan?.code
      if (code) byCode.set(code, (byCode.get(code) ?? 0) + 1)
    }
    for (const plan of plans) {
      if (plan.subscriptions_count != null) {
        byCode.set(plan.code, plan.subscriptions_count)
      }
    }
    return byCode
  }, [tenants, plans])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return plans
      .filter((plan) => {
        const price = Number(plan.price_monthly)
        const custom = plan.code === 'enterprise' && price <= 0
        if (priceFilter === 'free' && !(price <= 0 && !custom)) return false
        if (priceFilter === 'paid' && !(price > 0)) return false
        if (priceFilter === 'custom' && !custom) return false
        if (!q) return true
        const featureText = (plan.features ?? []).map((f) => f.key).join(' ')
        return (
          plan.name.toLowerCase().includes(q) ||
          plan.code.toLowerCase().includes(q) ||
          featureText.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => Number(a.price_monthly) - Number(b.price_monthly) || a.name.localeCompare(b.name))
  }, [plans, query, priceFilter])

  const selected = useMemo(
    () => plans.find((plan) => plan.id === selectedId) ?? filtered[0] ?? null,
    [plans, selectedId, filtered],
  )

  const comparePlans = useMemo(
    () => plans.filter((plan) => compareIds.includes(plan.id)).slice(0, 3),
    [plans, compareIds],
  )

  const featureKeys = useMemo(() => {
    const keys = new Set<string>()
    for (const plan of comparePlans.length ? comparePlans : plans) {
      for (const feature of plan.features ?? []) keys.add(feature.key)
    }
    return [...keys]
  }, [comparePlans, plans])

  const stats = useMemo(() => {
    const paid = plans.filter((p) => Number(p.price_monthly) > 0).length
    const free = plans.filter((p) => Number(p.price_monthly) <= 0 && p.code !== 'enterprise').length
    const maxAi = plans.reduce((max, p) => Math.max(max, p.ai_requests_monthly ?? 0), 0)
    return { total: plans.length, paid, free, maxAi }
  }, [plans])

  function toggleCompare(id: number) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 3) return [...prev.slice(1), id]
      return [...prev, id]
    })
  }

  function openCreate() {
    setFormError('')
    setFieldErrors({})
    setEditingId(null)
    setForm(emptyForm())
    setModal('create')
  }

  function openEdit(plan: AdminPlan) {
    setFormError('')
    setFieldErrors({})
    setEditingId(plan.id)
    setForm(formFromPlan(plan))
    setModal('edit')
  }

  function payloadFromForm() {
    return {
      code: form.code.trim().toLowerCase(),
      name: form.name.trim(),
      max_users: Number(form.max_users),
      ai_requests_monthly: Number(form.ai_requests_monthly),
      price_monthly: Number(form.price_monthly),
      currency: form.currency.trim().toUpperCase(),
      is_active: form.is_active,
      features: FEATURE_KEYS.map((key) => ({
        key,
        enabled: Boolean(form.features[key]),
      })),
    }
  }

  function validatePlan() {
    const next: Record<string, string> = {}
    if (modal === 'create' && !form.code.trim()) next.code = requiredMessage('Code')
    else if (modal === 'create' && !/^[a-z0-9_-]+$/i.test(form.code.trim())) {
      next.code = 'Use letters, numbers, dashes, or underscores.'
    }
    if (!form.name.trim()) next.name = requiredMessage('Name')
    if (Number.isNaN(Number(form.max_users)) || Number(form.max_users) < 1) {
      next.max_users = 'Enter at least 1 user.'
    }
    if (Number.isNaN(Number(form.ai_requests_monthly)) || Number(form.ai_requests_monthly) < 0) {
      next.ai_requests_monthly = 'Must be 0 or greater.'
    }
    if (Number.isNaN(Number(form.price_monthly)) || Number(form.price_monthly) < 0) {
      next.price_monthly = 'Must be 0 or greater.'
    }
    if (!form.currency.trim()) next.currency = requiredMessage('Currency')
    else if (form.currency.trim().length !== 3) next.currency = 'Use a 3-letter currency code.'
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setFormError('')
    if (!validatePlan()) return
    setSaving(true)
    try {
      const payload = payloadFromForm()
      if (modal === 'create') {
        const plan = await createAdminPlan(payload)
        setPlans((prev) => [...prev, plan].sort((a, b) => Number(a.price_monthly) - Number(b.price_monthly)))
        setSelectedId(plan.id)
        success({ title: 'Plan created', message: `${plan.name} added to the catalog.` })
      } else if (editingId != null) {
        const plan = await updateAdminPlan(editingId, payload)
        setPlans((prev) => prev.map((row) => (row.id === plan.id ? plan : row)))
        success({ title: 'Plan updated', message: `${plan.name} saved.` })
      }
      setModal(null)
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Unable to save plan.'))
    } finally {
      setSaving(false)
    }
  }

  async function onDeactivate(plan: AdminPlan) {
    try {
      const updated = await updateAdminPlan(plan.id, { is_active: false })
      setPlans((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
      success({ title: 'Plan deactivated', message: `${plan.name} is inactive.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to deactivate plan.'))
    }
  }

  async function onActivate(plan: AdminPlan) {
    try {
      const updated = await updateAdminPlan(plan.id, { is_active: true })
      setPlans((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
      success({ title: 'Plan activated', message: `${plan.name} is active.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to activate plan.'))
    }
  }

  async function onDelete(plan: AdminPlan) {
    const ok = await confirm({
      title: 'Delete plan?',
      message:
        (plan.subscriptions_count ?? 0) > 0
          ? 'This plan has subscriptions and cannot be deleted. Deactivate it instead.'
          : `Permanently delete ${plan.name} from the catalog?`,
      confirmLabel: (plan.subscriptions_count ?? 0) > 0 ? 'Deactivate' : 'Delete',
      tone: 'danger',
    })
    if (!ok) return

    if ((plan.subscriptions_count ?? 0) > 0) {
      await onDeactivate(plan)
      return
    }

    try {
      await deleteAdminPlan(plan.id)
      setPlans((prev) => prev.filter((row) => row.id !== plan.id))
      if (selectedId === plan.id) setSelectedId(null)
      success({ title: 'Deleted', message: `${plan.name} removed.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to delete plan. Deactivate if it has subscriptions.'))
    }
  }

  if (!user?.is_platform_admin) {
    return <Navigate to={homePathFor(user)} replace />
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#065F46] px-6 py-7 sm:px-8">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_18%_20%,#34D399_0,transparent_42%),radial-gradient(circle_at_80%_0%,#60A5FA_0,transparent_35%)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                Platform · Plans
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Plans</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Create and maintain the subscription catalog tenants can be assigned to.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/platform/dashboard">
                <Button variant="onDarkSolid">Dashboard</Button>
              </Link>
              <Link to="/app/platform/tenants">
                <Button variant="onDark">
                  <IconBuilding className="h-4 w-4" />
                  Tenants
                </Button>
              </Link>
              <Button onClick={openCreate}>Add plan</Button>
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
        <StatCard icon={<IconCredit className="h-5 w-5" />} label="Catalog plans" value={stats.total} />
        <StatCard icon={<IconSpark className="h-5 w-5" />} label="Paid plans" value={stats.paid} />
        <StatCard icon={<IconTeam className="h-5 w-5" />} label="Free plans" value={stats.free} />
        <StatCard
          icon={<IconUsers className="h-5 w-5" />}
          label="Highest AI quota"
          value={stats.maxAi ? `${(stats.maxAi / 1000).toLocaleString()}k` : '—'}
          hint="Requests / month"
        />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <FilterBar>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search plan name, code, or feature…"
            aria-label="Search plans"
          />
          {(
            [
              ['all', 'All'],
              ['free', 'Free'],
              ['paid', 'Paid'],
              ['custom', 'Custom'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setPriceFilter(value)}
              className={[
                'ui-filter-chip',
                priceFilter === value ? 'ui-filter-chip--active' : 'ui-filter-chip--idle',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
          {compareIds.length > 0 ? (
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="ml-auto text-xs font-semibold text-[#059669] hover:underline"
            >
              Clear compare ({compareIds.length})
            </button>
          ) : (
            <p className="ml-auto text-xs text-[#94A3B8]">Select up to 3 plans to compare features</p>
          )}
        </FilterBar>
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="grid items-stretch gap-4 pt-2 md:grid-cols-2 xl:col-span-8 xl:grid-cols-3">
          {loading ? (
            <div className="col-span-full rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center text-sm text-[#64748B] shadow-sm">
              Loading subscription catalog…
            </div>
          ) : filtered.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center text-sm text-[#64748B] shadow-sm">
              {plans.length === 0 ? 'No plans yet. Add the first plan.' : 'No plans match your filters.'}
            </div>
          ) : (
            filtered.map((plan, index) => {
              const adopted = adoption.get(plan.code) ?? 0
              const active = selected?.id === plan.id
              const comparing = compareIds.includes(plan.id)
              const featured = index === 1 || plan.code === 'professional'
              const priceLabel = money(plan)

              return (
                <article
                  key={plan.id}
                  className={[
                    'relative flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm transition',
                    active ? 'border-[#10B981] ring-2 ring-[#10B981]/20' : 'border-[#E5E7EB]',
                    plan.is_active === false ? 'opacity-75' : '',
                  ].join(' ')}
                >
                  {featured && plan.is_active !== false ? (
                    <span className="absolute -top-2.5 left-5 rounded-full bg-[#065F46] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                      Popular
                    </span>
                  ) : null}
                  {plan.is_active === false ? (
                    <span className="absolute -top-2.5 right-5 rounded-full bg-[#64748B] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                      Inactive
                    </span>
                  ) : null}

                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => setSelectedId(plan.id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">{plan.name}</h2>
                        <p className="mt-1 font-mono text-xs text-[#94A3B8]">{plan.code}</p>
                      </div>
                      <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857]">
                        {adopted} tenant{adopted === 1 ? '' : 's'}
                      </span>
                    </div>

                    <p className="mt-5 text-3xl font-bold tracking-tight text-[#0F172A]">
                      {priceLabel}
                      {priceLabel !== 'Custom' && priceLabel !== 'Free' ? (
                        <span className="text-sm font-medium text-[#94A3B8]"> / mo</span>
                      ) : null}
                    </p>

                    <ul className="mt-5 space-y-2 text-sm text-[#475569]">
                      <li className="flex items-center gap-2">
                        <IconUsers className="h-4 w-4 text-[#059669]" />
                        Up to {plan.max_users.toLocaleString()} users
                      </li>
                      <li className="flex items-center gap-2">
                        <IconSpark className="h-4 w-4 text-[#059669]" />
                        {plan.ai_requests_monthly.toLocaleString()} AI requests / mo
                      </li>
                      <li className="flex items-center gap-2">
                        <IconCredit className="h-4 w-4 text-[#059669]" />
                        {(plan.features ?? []).filter((f) => f.enabled).length} enabled features
                      </li>
                    </ul>
                  </button>

                  <div className="mt-5 flex shrink-0 gap-2 border-t border-[#E5E7EB] pt-4">
                    <Button size="sm" className="min-w-0 flex-1" onClick={() => openEdit(plan)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant={comparing ? 'primary' : 'secondary'}
                      className="min-w-0 flex-1"
                      onClick={() => toggleCompare(plan.id)}
                    >
                      {comparing ? 'Added' : 'Compare'}
                    </Button>
                  </div>
                </article>
              )
            })
          )}
        </div>

        <aside className="space-y-6 xl:col-span-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:sticky xl:top-24">
            {!selected ? (
              <div className="py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                  <IconCredit className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold">Plan details</h2>
                <p className="mt-1 text-sm text-[#64748B]">Select a plan card to manage it.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                    Selected plan
                  </p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0F172A]">
                    {selected.name}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-[#94A3B8]">{selected.code}</p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
                  <p className="text-3xl font-bold text-[#0F172A]">
                    {money(selected)}
                    {money(selected) !== 'Custom' && money(selected) !== 'Free' ? (
                      <span className="text-sm font-medium text-[#94A3B8]"> / month</span>
                    ) : null}
                  </p>
                  <dl className="mt-4 space-y-2 text-sm">
                    <Row label="Max users" value={selected.max_users.toLocaleString()} />
                    <Row
                      label="AI requests"
                      value={`${selected.ai_requests_monthly.toLocaleString()} / mo`}
                    />
                    <Row label="Adoption" value={`${adoption.get(selected.code) ?? 0} tenants`} />
                    <Row
                      label="Status"
                      value={selected.is_active === false ? 'Inactive' : 'Active'}
                    />
                  </dl>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">Included features</h3>
                  <ul className="mt-3 space-y-2">
                    {(selected.features ?? []).length === 0 ? (
                      <li className="text-sm text-[#64748B]">No feature flags loaded for this plan.</li>
                    ) : (
                      (selected.features ?? []).map((feature) => (
                        <li
                          key={feature.key}
                          className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
                        >
                          <span className="font-medium text-[#0F172A]">
                            {featureLabel(feature.key)}
                          </span>
                          <span
                            className={
                              feature.enabled
                                ? 'rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#047857]'
                                : 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#64748B]'
                            }
                          >
                            {feature.enabled ? 'Enabled' : 'Off'}
                          </span>
                        </li>
                      ))
                    )}
                  </ul>
                </div>

                <div className="grid gap-2">
                  <Button onClick={() => openEdit(selected)} fullWidth>
                    Edit plan
                  </Button>
                  {selected.is_active === false ? (
                    <Button variant="secondary" onClick={() => void onActivate(selected)} fullWidth>
                      Activate plan
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={() => void onDeactivate(selected)} fullWidth>
                      Deactivate plan
                    </Button>
                  )}
                  <Button variant="dangerSoft" onClick={() => void onDelete(selected)} fullWidth>
                    Delete plan
                  </Button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </section>

      {comparePlans.length >= 2 ? (
        <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
          <div className="border-b border-[#E5E7EB] px-5 py-4">
            <h2 className="text-base font-semibold text-[#0F172A]">Feature comparison</h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Side-by-side view of {comparePlans.length} selected plans
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-medium">Capability</th>
                  {comparePlans.map((plan) => (
                    <th key={plan.id} className="px-5 py-3 font-medium text-[#0F172A]">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#E5E7EB]">
                  <td className="px-5 py-3 text-[#64748B]">Price / month</td>
                  {comparePlans.map((plan) => (
                    <td key={plan.id} className="px-5 py-3 font-semibold">
                      {money(plan)}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-[#E5E7EB]">
                  <td className="px-5 py-3 text-[#64748B]">Max users</td>
                  {comparePlans.map((plan) => (
                    <td key={plan.id} className="px-5 py-3">
                      {plan.max_users.toLocaleString()}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-[#E5E7EB]">
                  <td className="px-5 py-3 text-[#64748B]">AI requests / mo</td>
                  {comparePlans.map((plan) => (
                    <td key={plan.id} className="px-5 py-3">
                      {plan.ai_requests_monthly.toLocaleString()}
                    </td>
                  ))}
                </tr>
                {featureKeys.map((key) => (
                  <tr key={key} className="border-b border-[#E5E7EB] last:border-0">
                    <td className="px-5 py-3 text-[#64748B]">{featureLabel(key)}</td>
                    {comparePlans.map((plan) => {
                      const feature = (plan.features ?? []).find((f) => f.key === key)
                      const on = Boolean(feature?.enabled)
                      return (
                        <td key={plan.id} className="px-5 py-3">
                          <span
                            className={
                              on
                                ? 'font-semibold text-[#047857]'
                                : 'font-medium text-[#94A3B8]'
                            }
                          >
                            {on ? 'Yes' : '—'}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <Modal
        open={modal !== null}
        title={modal === 'create' ? 'Add plan' : 'Edit plan'}
        description="Define pricing, quotas, and feature flags for tenant subscriptions."
        onClose={() => !saving && setModal(null)}
        wide
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onSubmit(e)}>
          <FormBanner message={formError} />
          <div className="grid gap-x-3 gap-y-1 sm:grid-cols-2">
            <FieldInput
              label="Code"
              required
              error={fieldErrors.code}
              value={form.code}
              disabled={modal === 'edit'}
              onChange={(e) => {
                setForm((f) => ({ ...f, code: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, code: '' }))
              }}
            />
            <FieldInput
              label="Name"
              required
              error={fieldErrors.name}
              value={form.name}
              onChange={(e) => {
                setForm((f) => ({ ...f, name: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, name: '' }))
              }}
            />
            <FieldInput
              label="Max users"
              required
              type="number"
              min={1}
              error={fieldErrors.max_users}
              value={form.max_users}
              onChange={(e) => {
                setForm((f) => ({ ...f, max_users: Number(e.target.value) }))
                setFieldErrors((prev) => ({ ...prev, max_users: '' }))
              }}
            />
            <FieldInput
              label="AI requests / month"
              required
              type="number"
              min={0}
              error={fieldErrors.ai_requests_monthly}
              value={form.ai_requests_monthly}
              onChange={(e) => {
                setForm((f) => ({ ...f, ai_requests_monthly: Number(e.target.value) }))
                setFieldErrors((prev) => ({ ...prev, ai_requests_monthly: '' }))
              }}
            />
            <FieldInput
              label="Price monthly"
              required
              type="number"
              min={0}
              step="0.01"
              error={fieldErrors.price_monthly}
              value={form.price_monthly}
              onChange={(e) => {
                setForm((f) => ({ ...f, price_monthly: Number(e.target.value) }))
                setFieldErrors((prev) => ({ ...prev, price_monthly: '' }))
              }}
            />
            <FieldInput
              label="Currency"
              required
              maxLength={3}
              error={fieldErrors.currency}
              value={form.currency}
              onChange={(e) => {
                setForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))
                setFieldErrors((prev) => ({ ...prev, currency: '' }))
              }}
            />
          </div>

          <label className="mb-2 flex min-h-[1.25rem] items-center gap-2 text-sm text-[#334155]">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
            />
            Active (assignable to tenants)
          </label>

          <div className="pb-2">
            <p className="mb-2 text-sm font-semibold text-[#0F172A]">Features</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {FEATURE_KEYS.map((key) => (
                <label
                  key={key}
                  className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(form.features[key])}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        features: { ...f.features, [key]: e.target.checked },
                      }))
                    }
                  />
                  {featureLabel(key)}
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : modal === 'create' ? 'Create plan' : 'Save plan'}
            </Button>
          </div>
        </form>
      </Modal>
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
  value: string | number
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[#94A3B8]">{label}</dt>
      <dd className="font-medium text-[#0F172A]">{value}</dd>
    </div>
  )
}
