import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link, Navigate } from 'react-router-dom'
import api from '../../services/api'
import { fetchPlans, fetchTenant, updateTenant } from '../../services/auth'
import type { SubscriptionPlan, Tenant } from '../../types/auth'
import { useAuth } from '../../hooks/useAuth'
import { homePathFor } from '../../app/homePath'
import { hasRole, isPlatformOnlyUser } from '../../app/navigation'
import { apiErrorMessage, apiFieldErrors } from '../../services/apiError'
import { useFeedback } from '../../hooks/useFeedback'
import Button from '../../components/ui/Button'
import { FieldInput, FieldSelect, requiredMessage } from '../../components/ui/FormField'
import {
  IconBuilding,
  IconCredit,
  IconInvoice,
  IconSettings,
  IconShield,
  IconSpark,
  IconTeam,
  IconUsers,
} from '../../components/icons'

type HealthInfo = {
  status?: string
  app?: string
  phase?: number | string
  vector_store?: string
  whatsapp_driver?: string
}

type TenantLite = {
  id: number
  status?: string
  users_count?: number
  subscription?: { status?: string }
}

const TIMEZONES = [
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Riyadh',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Los_Angeles',
  'UTC',
]

const CURRENCIES = ['AED', 'USD', 'EUR', 'GBP', 'INR', 'SAR']

const LOCALES = [
  { value: 'en', label: 'English (en)' },
  { value: 'ar', label: 'Arabic (ar)' },
  { value: 'fr', label: 'French (fr)' },
  { value: 'de', label: 'German (de)' },
  { value: 'hi', label: 'Hindi (hi)' },
]

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const inner = (payload as { data: unknown }).data
    if (Array.isArray(inner)) return inner as T[]
  }
  return []
}

function localeLabel(code: string) {
  return LOCALES.find((item) => item.value === code)?.label ?? code
}

function formatSampleMoney(currency: string, locale: string) {
  try {
    return new Intl.NumberFormat(locale || 'en', {
      style: 'currency',
      currency: currency || 'AED',
      minimumFractionDigits: 2,
    }).format(4725)
  } catch {
    return `${currency} 4,725.00`
  }
}

function formatSampleDate(timezone: string, locale: string) {
  try {
    return new Intl.DateTimeFormat(locale || 'en', {
      timeZone: timezone || 'UTC',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date())
  } catch {
    return new Date().toLocaleString()
  }
}

export default function GeneralSettingsPage() {
  const { user } = useAuth()
  const allowed = Boolean(user?.is_platform_admin || hasRole(user, 'owner'))

  if (!allowed) {
    return <Navigate to={homePathFor(user)} replace />
  }

  if (isPlatformOnlyUser(user)) {
    return <PlatformGeneralSettings />
  }

  return <TenantGeneralSettings />
}

function PlatformGeneralSettings() {
  const { user } = useAuth()
  const [health, setHealth] = useState<HealthInfo | null>(null)
  const [tenants, setTenants] = useState<TenantLite[]>([])
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [healthRes, tenantRes, planRows] = await Promise.all([
        api.get<HealthInfo>('/health'),
        api.get('/admin/tenants'),
        fetchPlans(),
      ])
      setHealth(healthRes.data)
      setTenants(unwrapList<TenantLite>(tenantRes.data.data ?? tenantRes.data))
      setPlans(Array.isArray(planRows) ? planRows : unwrapList<SubscriptionPlan>(planRows))
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load platform configuration.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const stats = useMemo(() => {
    const active = tenants.filter((t) => t.status === 'active').length
    const users = tenants.reduce((sum, t) => sum + (t.users_count ?? 0), 0)
    const trialing = tenants.filter((t) => t.subscription?.status === 'trialing').length
    return { active, users, trialing, plans: plans.length, total: tenants.length }
  }, [tenants, plans])

  return (
    <div className="space-y-6">
      <Hero
        eyebrow="Settings · General"
        title="Platform settings"
        description="Global platform configuration. Tenant-specific settings are managed by each Owner."
        actions={
          <>
            <Link to="/app/settings/rbac">
              <Button variant="onDarkSolid">
                <IconShield className="h-4 w-4" />
                RBAC
              </Button>
            </Link>
            <Link to="/app/platform/dashboard">
              <Button variant="onDark">Dashboard</Button>
            </Link>
            <Button variant="onDark" onClick={() => void load()} disabled={loading}>
              {loading ? 'Refreshing…' : 'Refresh'}
            </Button>
          </>
        }
      />

      {error ? (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {error}{' '}
          <button type="button" className="font-semibold underline" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<IconBuilding className="h-5 w-5" />} label="Active tenants" value={stats.active} />
        <StatCard icon={<IconUsers className="h-5 w-5" />} label="Workspace users" value={stats.users} />
        <StatCard icon={<IconCredit className="h-5 w-5" />} label="Catalog plans" value={stats.plans} />
        <StatCard icon={<IconSpark className="h-5 w-5" />} label="On trial" value={stats.trialing} />
      </section>

      <section className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#ECFDF5] text-[#065F46]">
                <IconSettings className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">Application</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Core identity and runtime status for the Aureon platform.
                </p>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <Detail label="Application" value={health?.app ?? 'Aureon'} />
              <Detail label="Your role" value="Super Admin" />
              <Detail label="Signed in as" value={user?.email ?? '—'} />
              <Detail
                label="API health"
                value={loading ? 'Checking…' : (health?.status ?? 'unknown').toUpperCase()}
                tone={(health?.status ?? '') === 'ok' ? 'good' : 'muted'}
              />
              <Detail label="Product phase" value={String(health?.phase ?? '—')} />
              <Detail label="Tenants on platform" value={String(stats.total)} />
            </dl>
          </article>

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">Integrations</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Active drivers from server configuration. Change these in backend environment variables.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <IntegrationCard
                title="Vector store"
                value={health?.vector_store ?? '—'}
                hint="Used for document RAG embeddings retrieval"
              />
              <IntegrationCard
                title="WhatsApp driver"
                value={health?.whatsapp_driver ?? '—'}
                hint="stub for local demos · cloud for Meta API"
              />
            </div>
          </article>
        </div>

        <aside className="space-y-6 xl:col-span-5">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-[#0F172A]">What Super Admin manages</h2>
            <ul className="mt-4 space-y-2 text-sm text-[#475569]">
              <li className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5">
                Platform dashboard, tenants directory, and plan catalog
              </li>
              <li className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5">
                Platform RBAC model and role-pack documentation
              </li>
              <li className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5">
                Global integration posture (vector store, WhatsApp driver)
              </li>
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-[#94A3B8]">
              Company name, timezone, currency, and locale are tenant settings. Each Owner edits those
              under Settings → General inside their workspace.
            </p>
          </article>

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-[#0F172A]">Quick links</h2>
            <ul className="mt-3 space-y-1.5">
              <QuickLink to="/app/platform/dashboard" title="Platform dashboard" desc="Health and adoption overview" />
              <QuickLink to="/app/platform/tenants" title="Tenants" desc="Inspect every workspace" />
              <QuickLink to="/app/platform/plans" title="Plans" desc="Subscription catalog" />
              <QuickLink to="/app/settings/rbac" title="RBAC" desc="Access model and role packs" />
              <QuickLink to="/app/account/profile" title="Profile" desc="Your Super Admin account" />
            </ul>
          </article>
        </aside>
      </section>
    </div>
  )
}

function TenantGeneralSettings() {
  const { user, setUser, hasPermission } = useAuth()
  const { success, confirm } = useFeedback()
  const canEdit = hasPermission('tenant.update')

  const [tenant, setTenant] = useState<Tenant | null>(user?.tenant ?? null)
  const [form, setForm] = useState({
    name: user?.tenant?.name ?? '',
    timezone: user?.tenant?.timezone ?? 'Asia/Dubai',
    default_currency: user?.tenant?.default_currency ?? 'AED',
    locale: user?.tenant?.locale ?? 'en',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setFormError('')
    try {
      const next = await fetchTenant()
      setTenant(next)
      setForm({
        name: next.name ?? '',
        timezone: next.timezone ?? 'Asia/Dubai',
        default_currency: next.default_currency ?? 'AED',
        locale: next.locale ?? 'en',
      })
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Unable to load workspace settings.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const dirty = useMemo(() => {
    if (!tenant) return false
    return (
      form.name.trim() !== (tenant.name ?? '') ||
      form.timezone !== (tenant.timezone ?? '') ||
      form.default_currency !== (tenant.default_currency ?? '') ||
      form.locale !== (tenant.locale ?? '')
    )
  }, [form, tenant])

  const previewMoney = useMemo(
    () => formatSampleMoney(form.default_currency, form.locale),
    [form.default_currency, form.locale],
  )
  const previewDate = useMemo(
    () => formatSampleDate(form.timezone, form.locale),
    [form.timezone, form.locale],
  )

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!canEdit) return

    const nextErrors: Record<string, string> = {}
    if (!form.name.trim()) nextErrors.name = requiredMessage('Company name')
    if (!form.timezone) nextErrors.timezone = requiredMessage('Timezone')
    if (!form.default_currency) nextErrors.default_currency = requiredMessage('Currency')
    if (!form.locale) nextErrors.locale = requiredMessage('Locale')
    setErrors(nextErrors)
    setFormError('')
    if (Object.keys(nextErrors).length) return

    if (!dirty) {
      success({ title: 'No changes', message: 'Workspace settings are already up to date.' })
      return
    }

    const ok = await confirm({
      title: 'Save workspace defaults?',
      message:
        'These values drive invoices, timestamps, and localization across the workspace.',
      confirmLabel: 'Save changes',
    })
    if (!ok) return

    setBusy(true)
    try {
      const updated = await updateTenant({
        name: form.name.trim(),
        timezone: form.timezone,
        default_currency: form.default_currency.toUpperCase(),
        locale: form.locale,
      })
      setTenant(updated)
      setForm({
        name: updated.name,
        timezone: updated.timezone,
        default_currency: updated.default_currency,
        locale: updated.locale,
      })
      if (user) {
        setUser({ ...user, tenant: { ...(user.tenant ?? updated), ...updated } })
      }
      success({ title: 'Settings saved', message: 'Workspace defaults were updated successfully.' })
    } catch (err) {
      const fieldErrors = apiFieldErrors(err)
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors)
      else setFormError(apiErrorMessage(err, 'Unable to save workspace settings.'))
    } finally {
      setBusy(false)
    }
  }

  function onReset() {
    if (!tenant) return
    setForm({
      name: tenant.name,
      timezone: tenant.timezone,
      default_currency: tenant.default_currency,
      locale: tenant.locale,
    })
    setErrors({})
    setFormError('')
  }

  return (
    <div className="space-y-6">
      <Hero
        eyebrow="Settings · General"
        title="General settings"
        description="Workspace defaults for your tenant. These values drive invoices, timestamps, and localization."
        actions={
          <>
            <Link to="/app/settings/rbac">
              <Button variant="onDarkSolid">
                <IconShield className="h-4 w-4" />
                RBAC
              </Button>
            </Link>
            <Link to="/app/management/team">
              <Button variant="onDark">
                <IconTeam className="h-4 w-4" />
                Team
              </Button>
            </Link>
            <Link to="/app/system/subscription">
              <Button variant="onDark">
                <IconCredit className="h-4 w-4" />
                Subscription
              </Button>
            </Link>
            <Button variant="onDark" onClick={() => void load()} disabled={loading || busy}>
              {loading ? 'Refreshing…' : 'Refresh'}
            </Button>
          </>
        }
      />

      {formError && !loading ? (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {formError}{' '}
          <button type="button" className="font-semibold underline" onClick={() => void load()}>
            Retry
          </button>
        </div>
      ) : null}

      {!canEdit ? (
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
          You can view these settings. Editing requires{' '}
          <code className="text-xs">tenant.update</code>.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<IconBuilding className="h-5 w-5" />}
          label="Company"
          value={form.name.trim() || '—'}
        />
        <StatCard
          icon={<IconSettings className="h-5 w-5" />}
          label="Timezone"
          value={form.timezone || '—'}
        />
        <StatCard
          icon={<IconInvoice className="h-5 w-5" />}
          label="Currency"
          value={form.default_currency || '—'}
        />
        <StatCard
          icon={<IconSpark className="h-5 w-5" />}
          label="Locale"
          value={localeLabel(form.locale)}
        />
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm sm:p-6 xl:col-span-7">
          <div className="mb-6 border-b border-[#E5E7EB] pb-5">
            <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">Workspace defaults</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              {canEdit
                ? 'Update company identity and regional preferences.'
                : 'Read-only view of workspace defaults.'}
              {loading ? ' Loading latest values…' : ''}
            </p>
          </div>

          <form onSubmit={(e) => void onSubmit(e)} className="space-y-1" noValidate>
            <FieldInput
              label="Company name"
              required
              value={form.name}
              disabled={!canEdit || loading || busy}
              error={errors.name}
              hint="Shown in the sidebar footer and workspace branding."
              onChange={(e) => {
                setForm((prev) => ({ ...prev, name: e.target.value }))
                setErrors((prev) => ({ ...prev, name: '' }))
              }}
            />

            <FieldSelect
              label="Timezone"
              required
              value={form.timezone}
              disabled={!canEdit || loading || busy}
              error={errors.timezone}
              hint="Used for invoice due dates and activity timestamps."
              onChange={(e) => {
                setForm((prev) => ({ ...prev, timezone: e.target.value }))
                setErrors((prev) => ({ ...prev, timezone: '' }))
              }}
            >
              {!TIMEZONES.includes(form.timezone) && form.timezone ? (
                <option value={form.timezone}>{form.timezone}</option>
              ) : null}
              {TIMEZONES.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </FieldSelect>

            <div className="grid gap-1 md:grid-cols-2 md:gap-x-4">
              <FieldSelect
                label="Default currency"
                required
                value={form.default_currency}
                disabled={!canEdit || loading || busy}
                error={errors.default_currency}
                hint="ISO code used for finance totals."
                onChange={(e) => {
                  setForm((prev) => ({
                    ...prev,
                    default_currency: e.target.value.toUpperCase(),
                  }))
                  setErrors((prev) => ({ ...prev, default_currency: '' }))
                }}
              >
                {!CURRENCIES.includes(form.default_currency) && form.default_currency ? (
                  <option value={form.default_currency}>{form.default_currency}</option>
                ) : null}
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </FieldSelect>

              <FieldSelect
                label="Locale"
                required
                value={form.locale}
                disabled={!canEdit || loading || busy}
                error={errors.locale}
                hint="Formats dates and currency samples."
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, locale: e.target.value }))
                  setErrors((prev) => ({ ...prev, locale: '' }))
                }}
              >
                {!LOCALES.some((item) => item.value === form.locale) && form.locale ? (
                  <option value={form.locale}>{form.locale}</option>
                ) : null}
                {LOCALES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </FieldSelect>
            </div>

            {canEdit ? (
              <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-5">
                <Button type="submit" disabled={busy || loading}>
                  {busy ? 'Saving…' : 'Save changes'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy || !dirty}
                  onClick={onReset}
                >
                  Reset
                </Button>
                {!dirty ? (
                  <span className="text-xs text-[#94A3B8]">No unsaved changes</span>
                ) : (
                  <span className="text-xs font-medium text-[#059669]">Unsaved changes</span>
                )}
              </div>
            ) : null}
          </form>
        </div>

        <aside className="space-y-6 xl:col-span-5">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#0F172A]">Live preview</h3>
            <p className="mt-1 text-sm text-[#64748B]">
              How amounts and timestamps may appear with the current defaults.
            </p>
            <dl className="mt-4 space-y-3">
              <Detail label="Sample invoice total" value={previewMoney} />
              <Detail label="Sample timestamp" value={previewDate} />
              <Detail label="Workspace name" value={form.name.trim() || '—'} />
            </dl>
          </article>

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#0F172A]">Workspace profile</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <Detail label="Slug" value={tenant?.slug ?? user?.tenant?.slug ?? '—'} mono />
              <Detail label="Status" value={tenant?.status ?? user?.tenant?.status ?? '—'} />
              <Detail
                label="Plan"
                value={
                  tenant?.subscription?.plan?.name ??
                  user?.tenant?.subscription?.plan?.name ??
                  '—'
                }
              />
              <Detail
                label="Billing"
                value={
                  tenant?.subscription?.status ?? user?.tenant?.subscription?.status ?? '—'
                }
              />
            </dl>
          </article>

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#0F172A]">Related</h3>
            <ul className="mt-3 space-y-1.5">
              <QuickLink
                to="/app/management/finance/invoices"
                title="Invoices"
                desc="Currency appears on finance documents"
              />
              <QuickLink to="/app/settings/rbac" title="RBAC" desc="Roles and sidebar access" />
              <QuickLink
                to="/app/system/subscription"
                title="Subscription"
                desc="Plan limits and feature flags"
              />
              <QuickLink to="/app/management/team" title="Team" desc="Workspace members and seats" />
            </ul>
          </article>
        </aside>
      </section>
    </div>
  )
}

function Hero({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string
  title: string
  description: string
  actions: ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
      <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#065F46] px-6 py-7 sm:px-8">
        <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_18%_20%,#34D399_0,transparent_42%),radial-gradient(circle_at_82%_0%,#60A5FA_0,transparent_35%)]" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{eyebrow}</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-white/75">{description}</p>
          </div>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
      </div>
    </section>
  )
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string | number
}) {
  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#ECFDF5] text-[#065F46]">
          {icon}
        </span>
      </div>
      <p className="mt-3 truncate text-xl font-bold tracking-tight text-[#0F172A]">{value}</p>
      <p className="mt-1 text-sm font-semibold text-[#0F172A]">{label}</p>
    </article>
  )
}

function Detail({
  label,
  value,
  mono = false,
  tone = 'muted',
}: {
  label: string
  value: string
  mono?: boolean
  tone?: 'muted' | 'good'
}) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-[#94A3B8]">{label}</dt>
      <dd
        className={[
          'mt-1 break-all font-semibold',
          mono ? 'font-mono text-xs' : 'text-sm',
          tone === 'good' ? 'text-[#047857]' : 'text-[#0F172A]',
        ].join(' ')}
      >
        {value}
      </dd>
    </div>
  )
}

function IntegrationCard({
  title,
  value,
  hint,
}: {
  title: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] px-4 py-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">{title}</div>
      <div className="mt-1 text-base font-bold capitalize text-[#0F172A]">{value}</div>
      <p className="mt-1 text-xs text-[#64748B]">{hint}</p>
    </div>
  )
}

function QuickLink({ to, title, desc }: { to: string; title: string; desc: string }) {
  return (
    <li>
      <Link
        to={to}
        className="block rounded-xl border border-transparent px-3 py-2.5 transition hover:border-[#E5E7EB] hover:bg-[#F8FAFC]"
      >
        <span className="block text-sm font-semibold text-[#0F172A]">{title}</span>
        <span className="block text-xs text-[#64748B]">{desc}</span>
      </Link>
    </li>
  )
}
