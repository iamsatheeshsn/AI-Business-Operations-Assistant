import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'
import {
  createCustomer,
  deleteCustomer,
  fetchCustomers,
  updateCustomer,
} from '../../services/business'
import type { Customer } from '../../types/business'
import { apiErrorMessage } from '../../services/apiError'
import { useAuth } from '../../hooks/useAuth'
import { useFeedback } from '../../hooks/useFeedback'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
  FormBanner,
  emailMessage,
  isValidEmail,
  requiredMessage,
} from '../../components/ui/FormField'
import { FilterBar, FilterSelect, SearchField } from '../../components/ui/FilterBar'
import Pagination, { DEFAULT_PAGE_SIZE, paginate } from '../../components/ui/Pagination'
import {
  IconAlert,
  IconCheck,
  IconPlus,
  IconUsers,
} from '../../components/icons'

type EditorMode = 'create' | 'edit'
type StatusFilter = 'all' | 'active' | 'inactive'

type CustomerForm = {
  name: string
  email: string
  phone: string
  whatsapp: string
  company_name: string
  status: 'active' | 'inactive'
  notes: string
}

const emptyForm: CustomerForm = {
  name: '',
  email: '',
  phone: '',
  whatsapp: '',
  company_name: '',
  status: 'active',
  notes: '',
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function statusTone(status?: string) {
  return (status ?? '').toLowerCase() === 'active'
    ? 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    : 'bg-[#F1F5F9] text-[#64748B] ring-[#E2E8F0]'
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export default function CustomersPage() {
  const { hasPermission } = useAuth()
  const { confirm, success } = useFeedback()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorMode, setEditorMode] = useState<EditorMode>('create')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState<CustomerForm>(emptyForm)

  const canView = hasPermission('crm.customers.view')
  const canManage = hasPermission('crm.customers.manage')

  const load = useCallback(async () => {
    if (!canView) return
    setLoading(true)
    setError('')
    try {
      const rows = await fetchCustomers({
        q: query.trim() || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
      })
      setCustomers(rows)
      setSelectedId((current) => {
        if (current && rows.some((row) => row.id === current)) return current
        return rows[0]?.id ?? null
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load customers. Check crm.customers.view permission.'))
    } finally {
      setLoading(false)
    }
  }, [canView, query, statusFilter])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load()
    }, 250)
    return () => window.clearTimeout(timer)
  }, [load])

  useEffect(() => {
    setPage(1)
  }, [query, statusFilter])

  const paged = useMemo(
    () => paginate(customers, page, DEFAULT_PAGE_SIZE),
    [customers, page],
  )

  const selected =
    customers.find((customer) => customer.id === selectedId) ??
    customers[0] ??
    null

  const stats = useMemo(() => {
    const active = customers.filter((c) => c.status === 'active').length
    const withWhatsapp = customers.filter((c) => Boolean(c.whatsapp)).length
    const invoices = customers.reduce((sum, c) => sum + (c.invoices_count ?? 0), 0)
    return {
      total: customers.length,
      active,
      inactive: customers.length - active,
      withWhatsapp,
      invoices,
    }
  }, [customers])

  function openCreate() {
    setEditorMode('create')
    setEditingId(null)
    setForm(emptyForm)
    setFormError('')
    setFieldErrors({})
    setEditorOpen(true)
  }

  function openEdit(customer: Customer) {
    setEditorMode('edit')
    setEditingId(customer.id)
    setForm({
      name: customer.name ?? '',
      email: customer.email ?? '',
      phone: customer.phone ?? '',
      whatsapp: customer.whatsapp ?? '',
      company_name: customer.company_name ?? '',
      status: customer.status === 'inactive' ? 'inactive' : 'active',
      notes: customer.notes ?? '',
    })
    setFormError('')
    setFieldErrors({})
    setEditorOpen(true)
  }

  function validateForm() {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = requiredMessage('Name')
    if (form.email.trim() && !isValidEmail(form.email)) next.email = emailMessage()
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  async function onSave(event: FormEvent) {
    event.preventDefault()
    if (!canManage) return
    setFormError('')
    if (!validateForm()) return

    const payload = {
      name: form.name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      whatsapp: form.whatsapp.trim() || null,
      company_name: form.company_name.trim() || null,
      status: form.status,
      notes: form.notes.trim() || null,
    }

    const ok = await confirm({
      title: editorMode === 'create' ? 'Create customer?' : 'Save customer changes?',
      message:
        editorMode === 'create'
          ? `Add “${payload.name}” to your CRM?`
          : `Update “${payload.name}”?`,
      confirmLabel: editorMode === 'create' ? 'Create' : 'Save',
    })
    if (!ok) return

    setSaving(true)
    try {
      if (editorMode === 'create') {
        const created = await createCustomer(payload)
        setEditorOpen(false)
        await load()
        setSelectedId(created.id)
        success({ title: 'Customer created', message: `${created.name} was added to CRM.` })
      } else if (editingId != null) {
        const updated = await updateCustomer(editingId, payload)
        setEditorOpen(false)
        await load()
        setSelectedId(updated.id)
        success({ title: 'Customer updated', message: `${updated.name} was saved.` })
      }
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save customer.'))
    } finally {
      setSaving(false)
    }
  }

  async function onToggleStatus(customer: Customer) {
    if (!canManage) return
    const nextStatus = customer.status === 'active' ? 'inactive' : 'active'
    const ok = await confirm({
      title: nextStatus === 'active' ? 'Activate customer?' : 'Mark customer inactive?',
      message:
        nextStatus === 'active'
          ? `Activate “${customer.name}”?`
          : `Mark “${customer.name}” inactive? Prefer this over delete when invoices exist.`,
      confirmLabel: nextStatus === 'active' ? 'Activate' : 'Mark inactive',
      tone: nextStatus === 'active' ? 'primary' : 'danger',
    })
    if (!ok) return

    setBusyId(customer.id)
    setError('')
    try {
      const updated = await updateCustomer(customer.id, { status: nextStatus })
      await load()
      setSelectedId(updated.id)
      success({
        title: nextStatus === 'active' ? 'Activated' : 'Marked inactive',
        message: `${updated.name} is now ${nextStatus}.`,
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update customer status.'))
    } finally {
      setBusyId(null)
    }
  }

  async function onDelete(customer: Customer) {
    if (!canManage) return
    const ok = await confirm({
      title: 'Delete customer?',
      message:
        (customer.invoices_count ?? 0) > 0
          ? `“${customer.name}” has invoices and usually cannot be deleted. Continue anyway?`
          : `Permanently delete “${customer.name}”?`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!ok) return

    setBusyId(customer.id)
    setError('')
    try {
      await deleteCustomer(customer.id)
      await load()
      success({ title: 'Customer deleted', message: `${customer.name} was removed.` })
    } catch (err) {
      setError(
        apiErrorMessage(
          err,
          'Customer could not be deleted. Mark inactive instead if invoices exist.',
        ),
      )
    } finally {
      setBusyId(null)
    }
  }

  if (!canView) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
          <IconUsers className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Customers</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">crm.customers.view</code> permission to view CRM
          contacts.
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
                Management · Customers
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Customers</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Tenant-scoped CRM contacts used by finance and AI tools — invoices, WhatsApp
                reminders, and churn risk.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/management/finance/invoices">
                <Button variant="onDarkSolid">Invoices</Button>
              </Link>
              <Button variant="onDark" onClick={() => void load()} disabled={loading}>
                {loading ? 'Refreshing…' : 'Refresh'}
              </Button>
              {canManage ? (
                <Button onClick={openCreate}>
                  <IconPlus className="h-4 w-4" />
                  Add customer
                </Button>
              ) : null}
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
        <StatCard icon={<IconUsers className="h-5 w-5" />} label="In view" value={stats.total} />
        <StatCard
          icon={<IconCheck className="h-5 w-5" />}
          label="Active"
          value={stats.active}
          hint={`${stats.inactive} inactive`}
        />
        <StatCard
          icon={<IconAlert className="h-5 w-5" />}
          label="With WhatsApp"
          value={stats.withWhatsapp}
          hint="Ready for reminder tools"
        />
        <StatCard
          icon={<IconCheck className="h-5 w-5" />}
          label="Linked invoices"
          value={stats.invoices}
          hint="Across filtered customers"
        />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <FilterBar>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search name, email, or company…"
            aria-label="Search customers"
          />
          <FilterSelect
            value={statusFilter}
            onChange={(value) => setStatusFilter(value as StatusFilter)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </FilterSelect>
        </FilterBar>
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {loading ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center text-sm text-[#64748B] shadow-sm">
              Loading customers…
            </div>
          ) : paged.items.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                <IconUsers className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0F172A]">
                {query || statusFilter !== 'all' ? 'No matching customers' : 'No customers yet'}
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {canManage
                  ? 'Add a contact so finance and AI tools can use them.'
                  : 'Ask an admin with crm.customers.manage to add contacts.'}
              </p>
              {canManage ? (
                <div className="mt-4">
                  <Button onClick={openCreate}>Add customer</Button>
                </div>
              ) : null}
            </div>
          ) : (
            paged.items.map((customer) => {
              const active = selected?.id === customer.id
              return (
                <article
                  key={customer.id}
                  className={[
                    'cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition',
                    active
                      ? 'border-[#10B981] ring-2 ring-[#10B981]/20'
                      : 'border-[#E5E7EB] hover:border-[#10B981]/40',
                  ].join(' ')}
                  onClick={() => setSelectedId(customer.id)}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-sm font-bold text-[#065F46]">
                        {initials(customer.name) || 'C'}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                            {customer.name}
                          </h2>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(customer.status)}`}
                          >
                            {customer.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#64748B]">
                          {customer.company_name || 'No company'} · {customer.email || 'No email'}
                        </p>
                        <p className="mt-0.5 text-xs text-[#94A3B8]">
                          WhatsApp {customer.whatsapp || '—'} · {customer.invoices_count ?? 0}{' '}
                          {(customer.invoices_count ?? 0) === 1 ? 'invoice' : 'invoices'}
                        </p>
                      </div>
                    </div>
                    {canManage ? (
                      <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyId === customer.id}
                          onClick={() => openEdit(customer)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyId === customer.id}
                          onClick={() => void onToggleStatus(customer)}
                        >
                          {customer.status === 'active' ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          size="sm"
                          variant="dangerSoft"
                          disabled={busyId === customer.id}
                          onClick={() => void onDelete(customer)}
                        >
                          Delete
                        </Button>
                      </div>
                    ) : null}
                  </div>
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
                  <IconUsers className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold">Customer details</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select a contact to review CRM details and WhatsApp readiness.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#ECFDF5] text-base font-bold text-[#065F46]">
                    {initials(selected.name) || 'C'}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                      Selected customer
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">
                        {selected.name}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(selected.status)}`}
                      >
                        {selected.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#64748B]">
                      #{selected.id} · Added {formatDate(selected.created_at)}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <MiniStat label="Company" value={selected.company_name || '—'} />
                  <MiniStat label="Invoices" value={String(selected.invoices_count ?? 0)} />
                  <MiniStat label="Email" value={selected.email || '—'} />
                  <MiniStat label="Phone" value={selected.phone || '—'} />
                  <MiniStat label="WhatsApp" value={selected.whatsapp || '—'} />
                  <MiniStat
                    label="AI / Finance"
                    value={selected.whatsapp ? 'Reminder-ready' : 'Needs WhatsApp'}
                  />
                </div>

                {selected.notes ? (
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3 text-sm text-[#475569]">
                    <div className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                      Notes
                    </div>
                    <p className="mt-1 whitespace-pre-wrap">{selected.notes}</p>
                  </div>
                ) : null}

                <div className="rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] p-4 text-sm text-[#065F46]">
                  Used by invoice workflows and AI tools (overdue WhatsApp reminders, churn scoring).
                  Keep WhatsApp numbers current for write-actions.
                </div>

                {canManage ? (
                  <div className="grid gap-2">
                    <Button
                      disabled={busyId === selected.id}
                      onClick={() => openEdit(selected)}
                      fullWidth
                    >
                      Edit customer
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={busyId === selected.id}
                      onClick={() => void onToggleStatus(selected)}
                      fullWidth
                    >
                      {selected.status === 'active' ? 'Mark inactive' : 'Activate'}
                    </Button>
                    <Button
                      variant="dangerSoft"
                      disabled={busyId === selected.id}
                      onClick={() => void onDelete(selected)}
                      fullWidth
                    >
                      Delete
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </article>
        </aside>
      </section>

      <Modal
        open={editorOpen}
        title={editorMode === 'create' ? 'Add customer' : 'Edit customer'}
        description="CRM contacts are tenant-scoped and available to finance and AI tools."
        onClose={() => !saving && setEditorOpen(false)}
        wide
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onSave(e)}>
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
            <FieldInput
              label="Company"
              value={form.company_name}
              onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))}
            />
            <FieldSelect
              label="Status"
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  status: e.target.value === 'inactive' ? 'inactive' : 'active',
                }))
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </FieldSelect>
            <FieldInput
              label="Email"
              type="email"
              error={fieldErrors.email}
              value={form.email}
              onChange={(e) => {
                setForm((f) => ({ ...f, email: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, email: '' }))
              }}
            />
            <FieldInput
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
            <FieldInput
              label="WhatsApp"
              className="sm:col-span-2"
              hint="Include country code for reminder tools (e.g. +9715…)"
              value={form.whatsapp}
              onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))}
            />
            <FieldTextarea
              label="Notes"
              className="sm:col-span-2"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setEditorOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving
                ? editorMode === 'create'
                  ? 'Creating…'
                  : 'Saving…'
                : editorMode === 'create'
                  ? 'Create customer'
                  : 'Save changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">{label}</p>
      <p className="mt-1 break-all text-sm font-bold text-[#0F172A]">{value}</p>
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

/** Kept for older pages that still import shared styles. */
export const sharedFieldStyles = ''
