import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  activateAdminTenant,
  createAdminTenant,
  deleteAdminTenant,
  listAdminPlans,
  listAdminTenants,
  suspendAdminTenant,
  updateAdminTenant,
  updateAdminTenantSubscription,
  type AdminPlan,
  type AdminTenant,
} from '../../services/platformAdmin'
import { useAuth } from '../../hooks/useAuth'
import { useFeedback } from '../../hooks/useFeedback'
import { homePathFor } from '../../app/homePath'
import { apiErrorMessage } from '../../services/apiError'
import Button from '../../components/ui/Button'
import { FilterBar, FilterSelect, SearchField } from '../../components/ui/FilterBar'
import {
  FieldInput,
  FieldSelect,
  FormBanner,
  emailMessage,
  isValidEmail,
  requiredMessage,
} from '../../components/ui/FormField'
import Modal from '../../components/ui/Modal'
import Pagination, { DEFAULT_PAGE_SIZE, paginate } from '../../components/ui/Pagination'
import { IconBuilding, IconCredit, IconUsers } from '../../components/icons'

type SortKey = 'name' | 'users' | 'created' | 'status'
type ModalMode = 'create' | 'edit' | 'subscription' | null

function statusTone(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'active':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    case 'trialing':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    case 'past_due':
      return 'bg-[#FFF7ED] text-[#C2410C] ring-[#FED7AA]'
    case 'suspended':
      return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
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

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

const emptyCreate = {
  company_name: '',
  owner_name: '',
  owner_email: '',
  owner_password: 'password',
  timezone: 'Asia/Dubai',
  default_currency: 'AED',
  locale: 'en',
  plan_code: 'starter',
  subscription_status: 'trialing',
  trial_days: 14,
}

export default function TenantsPage() {
  const { user } = useAuth()
  const { success, confirm } = useFeedback()
  const [tenants, setTenants] = useState<AdminTenant[]>([])
  const [plans, setPlans] = useState<AdminPlan[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [tenantStatus, setTenantStatus] = useState<'all' | 'active' | 'suspended' | 'inactive'>('all')
  const [billingStatus, setBillingStatus] = useState<'all' | 'trialing' | 'active' | 'other'>('all')
  const [planFilter, setPlanFilter] = useState('all')
  const [sortKey, setSortKey] = useState<SortKey>('created')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [modal, setModal] = useState<ModalMode>(null)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [createForm, setCreateForm] = useState(emptyCreate)
  const [editForm, setEditForm] = useState({
    name: '',
    timezone: '',
    default_currency: '',
    locale: '',
    status: 'active',
  })
  const [subForm, setSubForm] = useState({
    plan_code: '',
    status: 'active',
    trial_days: 0,
    reset_ai_usage: false,
  })

  const load = useCallback(async () => {
    if (!user?.is_platform_admin) return
    setLoading(true)
    setError('')
    try {
      const [tenantRows, planRows] = await Promise.all([listAdminTenants(), listAdminPlans()])
      setTenants(tenantRows)
      setPlans(planRows)
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load tenants.'))
    } finally {
      setLoading(false)
    }
  }, [user?.is_platform_admin])

  useEffect(() => {
    void load()
  }, [load])

  const planOptions = useMemo(() => {
    const names = new Set<string>()
    for (const tenant of tenants) {
      if (tenant.subscription?.plan?.name) names.add(tenant.subscription.plan.name)
    }
    return [...names].sort((a, b) => a.localeCompare(b))
  }, [tenants])

  const stats = useMemo(() => {
    const active = tenants.filter((t) => t.status === 'active').length
    const suspended = tenants.filter((t) => t.status === 'suspended').length
    const users = tenants.reduce((sum, t) => sum + (t.users_count ?? 0), 0)
    const trialing = tenants.filter((t) => t.subscription?.status === 'trialing').length
    return { total: tenants.length, active, suspended, users, trialing }
  }, [tenants])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = tenants.filter((tenant) => {
      if (tenantStatus !== 'all' && tenant.status !== tenantStatus) return false

      const billing = (tenant.subscription?.status ?? '').toLowerCase()
      if (billingStatus === 'trialing' && billing !== 'trialing') return false
      if (billingStatus === 'active' && billing !== 'active') return false
      if (billingStatus === 'other' && (billing === 'trialing' || billing === 'active')) return false

      if (planFilter !== 'all' && (tenant.subscription?.plan?.name ?? '') !== planFilter) return false

      if (!q) return true
      return (
        tenant.name.toLowerCase().includes(q) ||
        tenant.slug.toLowerCase().includes(q) ||
        (tenant.uuid ?? '').toLowerCase().includes(q) ||
        (tenant.subscription?.plan?.name ?? '').toLowerCase().includes(q) ||
        (tenant.timezone ?? '').toLowerCase().includes(q)
      )
    })

    rows.sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name)
      if (sortKey === 'users') return (b.users_count ?? 0) - (a.users_count ?? 0)
      if (sortKey === 'status') return a.status.localeCompare(b.status)
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0
      return bTime - aTime
    })

    return rows
  }, [tenants, query, tenantStatus, billingStatus, planFilter, sortKey])

  useEffect(() => {
    setPage(1)
  }, [query, tenantStatus, billingStatus, planFilter, sortKey])

  const pageData = useMemo(
    () => paginate(filtered, page, DEFAULT_PAGE_SIZE),
    [filtered, page],
  )

  const selected = useMemo(
    () => tenants.find((tenant) => tenant.id === selectedId) ?? null,
    [tenants, selectedId],
  )

  useEffect(() => {
    if (selectedId && !filtered.some((tenant) => tenant.id === selectedId)) {
      setSelectedId(null)
    }
  }, [filtered, selectedId])

  function openCreate() {
    setFormError('')
    setFieldErrors({})
    setCreateForm({
      ...emptyCreate,
      plan_code: plans.find((p) => p.is_active !== false)?.code ?? plans[0]?.code ?? 'starter',
    })
    setModal('create')
  }

  function openEdit(tenant: AdminTenant) {
    setFormError('')
    setFieldErrors({})
    setEditForm({
      name: tenant.name,
      timezone: tenant.timezone ?? 'UTC',
      default_currency: tenant.default_currency ?? 'AED',
      locale: tenant.locale ?? 'en',
      status: tenant.status,
    })
    setModal('edit')
  }

  function openSubscription(tenant: AdminTenant) {
    setFormError('')
    setFieldErrors({})
    setSubForm({
      plan_code: tenant.subscription?.plan?.code ?? plans[0]?.code ?? '',
      status: tenant.subscription?.status ?? 'active',
      trial_days: 0,
      reset_ai_usage: false,
    })
    setModal('subscription')
  }

  function validateCreate() {
    const next: Record<string, string> = {}
    if (!createForm.company_name.trim()) next.company_name = requiredMessage('Company name')
    if (!createForm.plan_code) next.plan_code = requiredMessage('Plan')
    if (!createForm.owner_name.trim()) next.owner_name = requiredMessage('Owner name')
    if (!createForm.owner_email.trim()) next.owner_email = requiredMessage('Owner email')
    else if (!isValidEmail(createForm.owner_email)) next.owner_email = emailMessage('Owner email')
    if (!createForm.owner_password) next.owner_password = requiredMessage('Owner password')
    else if (createForm.owner_password.length < 8) {
      next.owner_password = 'Password must be at least 8 characters.'
    }
    if (!createForm.subscription_status) {
      next.subscription_status = requiredMessage('Subscription status')
    }
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  function validateEdit() {
    const next: Record<string, string> = {}
    if (!editForm.name.trim()) next.name = requiredMessage('Name')
    if (!editForm.status) next.status = requiredMessage('Status')
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  function validateSubscription() {
    const next: Record<string, string> = {}
    if (!subForm.plan_code) next.plan_code = requiredMessage('Plan')
    if (!subForm.status) next.status = requiredMessage('Billing status')
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    setFormError('')
    if (!validateCreate()) return
    setSaving(true)
    try {
      const tenant = await createAdminTenant({
        ...createForm,
        trial_days: Number(createForm.trial_days),
      })
      setTenants((prev) => [tenant, ...prev])
      setSelectedId(tenant.id)
      setModal(null)
      success({ title: 'Tenant created', message: `${tenant.name} is ready.` })
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Unable to create tenant.'))
    } finally {
      setSaving(false)
    }
  }

  async function onEdit(e: FormEvent) {
    e.preventDefault()
    if (!selected) return
    setFormError('')
    if (!validateEdit()) return
    setSaving(true)
    try {
      const tenant = await updateAdminTenant(selected.id, {
        ...editForm,
        default_currency: editForm.default_currency.toUpperCase(),
      })
      setTenants((prev) => prev.map((row) => (row.id === tenant.id ? { ...row, ...tenant } : row)))
      setModal(null)
      success({ title: 'Tenant updated', message: `${tenant.name} saved.` })
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Unable to update tenant.'))
    } finally {
      setSaving(false)
    }
  }

  async function onSubscription(e: FormEvent) {
    e.preventDefault()
    if (!selected) return
    setFormError('')
    if (!validateSubscription()) return
    setSaving(true)
    try {
      const trialDays = Number(subForm.trial_days) || 0
      const tenant = await updateAdminTenantSubscription(selected.id, {
        plan_code: subForm.plan_code,
        status: subForm.status,
        trial_ends_at:
          trialDays > 0
            ? new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000).toISOString()
            : undefined,
        reset_ai_usage: subForm.reset_ai_usage,
      })
      setTenants((prev) => prev.map((row) => (row.id === tenant.id ? { ...row, ...tenant } : row)))
      setModal(null)
      success({ title: 'Plan updated', message: `Subscription for ${tenant.name} changed.` })
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Unable to update subscription.'))
    } finally {
      setSaving(false)
    }
  }

  async function onSuspend(tenant: AdminTenant) {
    const ok = await confirm({
      title: 'Suspend tenant?',
      message: `${tenant.name} users will lose workspace access until reactivated.`,
      confirmLabel: 'Suspend',
      tone: 'danger',
    })
    if (!ok) return
    try {
      const updated = await suspendAdminTenant(tenant.id)
      setTenants((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)))
      success({ title: 'Suspended', message: `${tenant.name} is suspended.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to suspend tenant.'))
    }
  }

  async function onActivate(tenant: AdminTenant) {
    try {
      const updated = await activateAdminTenant(tenant.id)
      setTenants((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)))
      success({ title: 'Activated', message: `${tenant.name} is active again.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to activate tenant.'))
    }
  }

  async function onDelete(tenant: AdminTenant) {
    const ok = await confirm({
      title: 'Delete tenant permanently?',
      message: `This deletes ${tenant.name}, its users, and related workspace data. This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteAdminTenant(tenant.id)
      setTenants((prev) => prev.filter((row) => row.id !== tenant.id))
      if (selectedId === tenant.id) setSelectedId(null)
      success({ title: 'Deleted', message: `${tenant.name} removed.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to delete tenant.'))
    }
  }

  if (!user?.is_platform_admin) {
    return <Navigate to={homePathFor(user)} replace />
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#065F46] px-6 py-7 sm:px-8">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_18%_20%,#34D399_0,transparent_42%),radial-gradient(circle_at_82%_0%,#60A5FA_0,transparent_35%)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                Platform · Tenants
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Tenants</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Add, edit, suspend, and assign plans for every workspace on Aureon.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/platform/dashboard">
                <Button variant="onDarkSolid">Dashboard</Button>
              </Link>
              <Link to="/app/platform/plans">
                <Button variant="onDark">
                  <IconCredit className="h-4 w-4" />
                  Plans
                </Button>
              </Link>
              <Button onClick={openCreate}>Add tenant</Button>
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
        <StatCard icon={<IconBuilding className="h-5 w-5" />} label="Total workspaces" value={stats.total} />
        <StatCard icon={<IconBuilding className="h-5 w-5" />} label="Active" value={stats.active} />
        <StatCard icon={<IconUsers className="h-5 w-5" />} label="Workspace users" value={stats.users} />
        <StatCard icon={<IconCredit className="h-5 w-5" />} label="Suspended / trial" value={`${stats.suspended} / ${stats.trialing}`} />
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm xl:col-span-8">
          <div className="border-b border-[#E5E7EB] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Workspace directory</h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                {filtered.length} match{filtered.length === 1 ? '' : 'es'} · click a row for actions
              </p>
            </div>

            <FilterBar className="mt-4">
              <SearchField
                value={query}
                onChange={setQuery}
                placeholder="Search name, slug, UUID, plan, timezone…"
                aria-label="Search tenants"
              />
              <FilterSelect
                value={tenantStatus}
                onChange={(value) => setTenantStatus(value as typeof tenantStatus)}
                aria-label="Tenant status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="inactive">Inactive</option>
              </FilterSelect>
              <FilterSelect
                value={billingStatus}
                onChange={(value) => setBillingStatus(value as typeof billingStatus)}
                aria-label="Billing status"
              >
                <option value="all">All billing</option>
                <option value="trialing">Trialing</option>
                <option value="active">Paid / active</option>
                <option value="other">Other billing</option>
              </FilterSelect>
              <FilterSelect
                value={planFilter}
                onChange={setPlanFilter}
                aria-label="Plan filter"
              >
                <option value="all">All plans</option>
                {planOptions.map((plan) => (
                  <option key={plan} value={plan}>
                    {plan}
                  </option>
                ))}
              </FilterSelect>
              <FilterSelect
                value={sortKey}
                onChange={(value) => setSortKey(value as SortKey)}
                aria-label="Sort tenants"
              >
                <option value="created">Newest</option>
                <option value="name">Name</option>
                <option value="users">Users</option>
                <option value="status">Status</option>
              </FilterSelect>
            </FilterBar>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-medium">Workspace</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Users</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-[#64748B]">
                      Loading tenants…
                    </td>
                  </tr>
                ) : pageData.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-[#64748B]">
                      {tenants.length === 0
                        ? 'No tenants yet. Add the first workspace.'
                        : 'No tenants match your filters.'}
                    </td>
                  </tr>
                ) : (
                  pageData.items.map((tenant) => {
                    const activeRow = selectedId === tenant.id
                    return (
                      <tr
                        key={tenant.id}
                        className={[
                          'cursor-pointer border-b border-[#E5E7EB] last:border-0 transition',
                          activeRow ? 'bg-[#ECFDF5]/70' : 'hover:bg-[#F8FAFC]',
                        ].join(' ')}
                        onClick={() => setSelectedId(tenant.id)}
                      >
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-[#0F172A]">{tenant.name}</div>
                          <div className="text-xs text-[#94A3B8]">
                            {tenant.slug}
                            {tenant.default_currency ? ` · ${tenant.default_currency}` : ''}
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
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="px-5 pb-4">
            <Pagination page={pageData.page} total={pageData.total} onChange={setPage} />
          </div>
        </div>

        <aside className="xl:col-span-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:sticky xl:top-24">
            {!selected ? (
              <div className="py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                  <IconBuilding className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-[#0F172A]">Tenant details</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select a workspace to edit, change plan, suspend, or delete.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                      Selected tenant
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0F172A]">
                      {selected.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#64748B]">{selected.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge tone={statusTone(selected.status)}>{formatLabel(selected.status)}</Badge>
                  <Badge tone={statusTone(selected.subscription?.status)}>
                    Billing · {formatLabel(selected.subscription?.status)}
                  </Badge>
                </div>

                <dl className="space-y-3 text-sm">
                  <Detail label="UUID" value={selected.uuid ?? '—'} mono />
                  <Detail label="Timezone" value={selected.timezone ?? '—'} />
                  <Detail label="Locale" value={selected.locale ?? '—'} />
                  <Detail label="Currency" value={selected.default_currency ?? '—'} />
                  <Detail label="Users" value={String(selected.users_count ?? 0)} />
                  <Detail label="Created" value={formatDate(selected.created_at)} />
                </dl>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
                  <h3 className="text-sm font-semibold text-[#0F172A]">Subscription</h3>
                  <dl className="mt-3 space-y-2.5 text-sm">
                    <Detail label="Plan" value={selected.subscription?.plan?.name ?? '—'} />
                    <Detail label="Plan code" value={selected.subscription?.plan?.code ?? '—'} mono />
                    <Detail
                      label="AI used"
                      value={
                        selected.subscription?.ai_requests_used != null
                          ? String(selected.subscription.ai_requests_used)
                          : '—'
                      }
                    />
                    <Detail label="Trial ends" value={formatDate(selected.subscription?.trial_ends_at)} />
                  </dl>
                </div>

                <div className="grid gap-2">
                  <Button onClick={() => openEdit(selected)} fullWidth>
                    Edit tenant
                  </Button>
                  <Button variant="secondary" onClick={() => openSubscription(selected)} fullWidth>
                    Change plan / billing
                  </Button>
                  {selected.status === 'active' ? (
                    <Button variant="secondary" onClick={() => void onSuspend(selected)} fullWidth>
                      Suspend
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={() => void onActivate(selected)} fullWidth>
                      Activate
                    </Button>
                  )}
                  <Link to={`/app/settings/rbac?tenant=${selected.id}`} className="block">
                    <Button variant="secondary" fullWidth>
                      Manage owner RBAC
                    </Button>
                  </Link>
                  <Button variant="dangerSoft" onClick={() => void onDelete(selected)} fullWidth>
                    Delete tenant
                  </Button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </section>

      <Modal
        open={modal === 'create'}
        title="Add tenant"
        description="Provision a workspace with an owner account and starting plan."
        onClose={() => !saving && setModal(null)}
        wide
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onCreate(e)}>
          <FormBanner message={formError} />
          <div className="grid gap-x-3 gap-y-1 sm:grid-cols-2">
            <FieldInput
              label="Company name"
              required
              error={fieldErrors.company_name}
              value={createForm.company_name}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, company_name: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, company_name: '' }))
              }}
            />
            <FieldSelect
              label="Plan"
              required
              error={fieldErrors.plan_code}
              value={createForm.plan_code}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, plan_code: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, plan_code: '' }))
              }}
            >
              {plans.map((plan) => (
                <option key={plan.id} value={plan.code}>
                  {plan.name} ({plan.code})
                </option>
              ))}
            </FieldSelect>
            <FieldInput
              label="Owner name"
              required
              error={fieldErrors.owner_name}
              value={createForm.owner_name}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, owner_name: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, owner_name: '' }))
              }}
            />
            <FieldInput
              label="Owner email"
              required
              type="email"
              error={fieldErrors.owner_email}
              value={createForm.owner_email}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, owner_email: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, owner_email: '' }))
              }}
            />
            <FieldInput
              label="Owner password"
              required
              type="password"
              error={fieldErrors.owner_password}
              value={createForm.owner_password}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, owner_password: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, owner_password: '' }))
              }}
            />
            <FieldSelect
              label="Subscription status"
              required
              error={fieldErrors.subscription_status}
              value={createForm.subscription_status}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, subscription_status: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, subscription_status: '' }))
              }}
            >
              <option value="trialing">Trialing</option>
              <option value="active">Active</option>
              <option value="past_due">Past due</option>
              <option value="canceled">Canceled</option>
            </FieldSelect>
            <FieldInput
              label="Timezone"
              value={createForm.timezone}
              onChange={(e) => setCreateForm((f) => ({ ...f, timezone: e.target.value }))}
            />
            <FieldInput
              label="Currency"
              maxLength={3}
              value={createForm.default_currency}
              onChange={(e) =>
                setCreateForm((f) => ({ ...f, default_currency: e.target.value.toUpperCase() }))
              }
            />
            <FieldInput
              label="Locale"
              value={createForm.locale}
              onChange={(e) => setCreateForm((f) => ({ ...f, locale: e.target.value }))}
            />
            <FieldInput
              label="Trial days"
              type="number"
              min={0}
              value={createForm.trial_days}
              onChange={(e) =>
                setCreateForm((f) => ({ ...f, trial_days: Number(e.target.value) }))
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Creating…' : 'Create tenant'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={modal === 'edit'}
        title="Edit tenant"
        description="Update workspace identity and operational status."
        onClose={() => !saving && setModal(null)}
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onEdit(e)}>
          <FormBanner message={formError} />
          <FieldInput
            label="Name"
            required
            error={fieldErrors.name}
            value={editForm.name}
            onChange={(e) => {
              setEditForm((f) => ({ ...f, name: e.target.value }))
              setFieldErrors((prev) => ({ ...prev, name: '' }))
            }}
          />
          <FieldSelect
            label="Status"
            required
            error={fieldErrors.status}
            value={editForm.status}
            onChange={(e) => {
              setEditForm((f) => ({ ...f, status: e.target.value }))
              setFieldErrors((prev) => ({ ...prev, status: '' }))
            }}
          >
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="inactive">Inactive</option>
          </FieldSelect>
          <FieldInput
            label="Timezone"
            value={editForm.timezone}
            onChange={(e) => setEditForm((f) => ({ ...f, timezone: e.target.value }))}
          />
          <FieldInput
            label="Currency"
            maxLength={3}
            value={editForm.default_currency}
            onChange={(e) =>
              setEditForm((f) => ({ ...f, default_currency: e.target.value.toUpperCase() }))
            }
          />
          <FieldInput
            label="Locale"
            value={editForm.locale}
            onChange={(e) => setEditForm((f) => ({ ...f, locale: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={modal === 'subscription'}
        title="Change plan / billing"
        description="Update the tenant subscription plan and billing status."
        onClose={() => !saving && setModal(null)}
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onSubscription(e)}>
          <FormBanner message={formError} />
          <FieldSelect
            label="Plan"
            required
            error={fieldErrors.plan_code}
            value={subForm.plan_code}
            onChange={(e) => {
              setSubForm((f) => ({ ...f, plan_code: e.target.value }))
              setFieldErrors((prev) => ({ ...prev, plan_code: '' }))
            }}
          >
            {plans.map((plan) => (
              <option key={plan.id} value={plan.code}>
                {plan.name} ({plan.code})
                {plan.is_active === false ? ' · inactive' : ''}
              </option>
            ))}
          </FieldSelect>
          <FieldSelect
            label="Billing status"
            required
            error={fieldErrors.status}
            value={subForm.status}
            onChange={(e) => {
              setSubForm((f) => ({ ...f, status: e.target.value }))
              setFieldErrors((prev) => ({ ...prev, status: '' }))
            }}
          >
            <option value="trialing">Trialing</option>
            <option value="active">Active</option>
            <option value="past_due">Past due</option>
            <option value="canceled">Canceled</option>
          </FieldSelect>
          <FieldInput
            label="Trial days"
            hint="Optional"
            type="number"
            min={0}
            value={subForm.trial_days}
            onChange={(e) => setSubForm((f) => ({ ...f, trial_days: Number(e.target.value) }))}
          />
          <label className="mb-3 flex min-h-[1.25rem] items-center gap-2 text-sm text-[#334155]">
            <input
              type="checkbox"
              checked={subForm.reset_ai_usage}
              onChange={(e) => setSubForm((f) => ({ ...f, reset_ai_usage: e.target.checked }))}
            />
            Reset AI usage counter
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Updating…' : 'Update subscription'}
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
}: {
  icon: ReactNode
  label: string
  value: number | string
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
    </article>
  )
}

function Badge({ children, tone }: { children: ReactNode; tone: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${tone}`}
    >
      {children}
    </span>
  )
}

function Detail({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-[#94A3B8]">{label}</dt>
      <dd
        className={`min-w-0 break-all text-right font-medium text-[#0F172A] ${
          mono ? 'font-mono text-xs' : ''
        }`}
      >
        {value}
      </dd>
    </div>
  )
}
