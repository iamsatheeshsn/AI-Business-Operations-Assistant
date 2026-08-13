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
  createInvoice,
  createPayment,
  fetchCustomers,
  fetchInvoice,
  fetchInvoices,
  money,
  updateInvoice,
} from '../../services/business'
import type { Customer, Invoice } from '../../types/business'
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
  requiredMessage,
} from '../../components/ui/FormField'
import { FilterBar, FilterSelect, SearchField } from '../../components/ui/FilterBar'
import Pagination, { DEFAULT_PAGE_SIZE, paginate } from '../../components/ui/Pagination'
import {
  IconAlert,
  IconCheck,
  IconInvoice,
  IconPlus,
  IconUsers,
} from '../../components/icons'
import { openInvoicePrintWindow } from './printInvoice'

type StatusFilter = '' | 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'void'

const emptyCreateForm = () => ({
  customer_id: '',
  issue_date: new Date().toISOString().slice(0, 10),
  due_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  description: 'Professional services',
  quantity: '1',
  unit_price: '1000',
  tax_rate: '5',
  notes: '',
})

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

function statusTone(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'paid':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    case 'partial':
    case 'sent':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    case 'overdue':
      return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
    case 'void':
      return 'bg-[#F1F5F9] text-[#64748B] ring-[#E2E8F0]'
    case 'draft':
      return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

function num(value: string | number | null | undefined) {
  return Number(value ?? 0)
}

export default function InvoicesPage() {
  const { user, hasPermission } = useAuth()
  const { confirm, success } = useFeedback()
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<StatusFilter>('')
  const [query, setQuery] = useState('')
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<Invoice | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({})
  const [createForm, setCreateForm] = useState(emptyCreateForm)

  const [payOpen, setPayOpen] = useState(false)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')
  const [payFieldErrors, setPayFieldErrors] = useState<Record<string, string>>({})
  const [payForm, setPayForm] = useState({
    amount: '',
    paid_at: new Date().toISOString().slice(0, 10),
    method: 'bank_transfer',
    reference: '',
  })

  const canView = hasPermission('finance.invoices.view')
  const canManage = hasPermission('finance.invoices.manage')
  const canPay = hasPermission('finance.payments.manage')
  const issuerName = user?.tenant?.name || 'Aureon'

  const load = useCallback(async () => {
    if (!canView) return
    setLoading(true)
    setError('')
    try {
      const [invoiceRows, customerRows] = await Promise.all([
        fetchInvoices({
          status: status || undefined,
          overdue: overdueOnly || undefined,
        }),
        fetchCustomers().catch(() => []),
      ])
      setInvoices(invoiceRows)
      setCustomers(customerRows)
      setSelectedId((current) => {
        if (current && invoiceRows.some((row) => row.id === current)) return current
        return invoiceRows[0]?.id ?? null
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load invoices. Check finance/crm view permissions.'))
    } finally {
      setLoading(false)
    }
  }, [canView, status, overdueOnly])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setPage(1)
  }, [status, overdueOnly, query])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return invoices
    return invoices.filter((invoice) => {
      const haystack = [
        invoice.number,
        invoice.status,
        invoice.customer?.name ?? '',
        invoice.customer?.company_name ?? '',
        String(invoice.customer_id),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [invoices, query])

  const paged = useMemo(
    () => paginate(filtered, page, DEFAULT_PAGE_SIZE),
    [filtered, page],
  )

  const selected =
    invoices.find((invoice) => invoice.id === selectedId) ?? filtered[0] ?? null

  useEffect(() => {
    if (!selected) {
      setDetail(null)
      return
    }
    let cancelled = false
    setDetailLoading(true)
    void fetchInvoice(selected.id)
      .then((invoice) => {
        if (!cancelled) setDetail(invoice)
      })
      .catch((err) => {
        if (!cancelled) {
          setDetail(selected)
          setError(apiErrorMessage(err, 'Unable to load invoice details.'))
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selected?.id])

  const stats = useMemo(() => {
    const outstanding = invoices.reduce((sum, inv) => sum + num(inv.balance_due), 0)
    const overdue = invoices.filter(
      (inv) => inv.status === 'overdue' || (num(inv.balance_due) > 0 && inv.aging_bucket),
    ).length
    const paid = invoices.filter((inv) => inv.status === 'paid').length
    return {
      count: invoices.length,
      outstanding,
      overdue,
      paid,
      currency: invoices[0]?.currency || 'AED',
    }
  }, [invoices])

  const linePreview = useMemo(() => {
    const qty = Number(createForm.quantity) || 0
    const price = Number(createForm.unit_price) || 0
    const tax = Number(createForm.tax_rate) || 0
    const subtotal = qty * price
    const taxAmount = (subtotal * tax) / 100
    return { subtotal, taxAmount, total: subtotal + taxAmount }
  }, [createForm.quantity, createForm.unit_price, createForm.tax_rate])

  function openCreate() {
    setCreateForm({
      ...emptyCreateForm(),
      customer_id: customers[0] ? String(customers[0].id) : '',
    })
    setCreateError('')
    setCreateFieldErrors({})
    setCreateOpen(true)
  }

  function openPay(invoice: Invoice) {
    setSelectedId(invoice.id)
    setPayForm({
      amount: String(num(invoice.balance_due) || ''),
      paid_at: new Date().toISOString().slice(0, 10),
      method: 'bank_transfer',
      reference: '',
    })
    setPayError('')
    setPayFieldErrors({})
    setPayOpen(true)
  }

  async function onPrint(invoice: Invoice) {
    setBusyId(invoice.id)
    setError('')
    try {
      const full = await fetchInvoice(invoice.id)
      openInvoicePrintWindow(full, issuerName)
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to prepare invoice for printing.'))
    } finally {
      setBusyId(null)
    }
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault()
    if (!canManage) return
    setCreateError('')
    const nextErrors: Record<string, string> = {}
    if (!createForm.customer_id) nextErrors.customer_id = requiredMessage('Customer')
    if (!createForm.issue_date) nextErrors.issue_date = requiredMessage('Issue date')
    if (!createForm.due_date) nextErrors.due_date = requiredMessage('Due date')
    if (!createForm.description.trim()) nextErrors.description = requiredMessage('Line description')
    if (!createForm.quantity || Number(createForm.quantity) <= 0) {
      nextErrors.quantity = 'Enter a quantity greater than 0.'
    }
    if (createForm.unit_price === '' || Number(createForm.unit_price) < 0) {
      nextErrors.unit_price = 'Enter a valid unit price.'
    }
    if (createForm.tax_rate === '' || Number(createForm.tax_rate) < 0) {
      nextErrors.tax_rate = 'Enter a valid VAT %.'
    }
    setCreateFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const ok = await confirm({
      title: 'Create invoice?',
      message: `Create AED invoice totaling ${money(linePreview.total, 'AED')} for the selected customer?`,
      confirmLabel: 'Create invoice',
    })
    if (!ok) return

    setCreating(true)
    try {
      const created = await createInvoice({
        customer_id: Number(createForm.customer_id),
        issue_date: createForm.issue_date,
        due_date: createForm.due_date,
        currency: 'AED',
        notes: createForm.notes.trim() || undefined,
        items: [
          {
            description: createForm.description.trim(),
            quantity: Number(createForm.quantity),
            unit_price: Number(createForm.unit_price),
            tax_rate: Number(createForm.tax_rate),
          },
        ],
      })
      setCreateOpen(false)
      await load()
      setSelectedId(created.id)
      success({ title: 'Invoice created', message: `${created.number} was created.` })
    } catch (err) {
      setCreateError(apiErrorMessage(err, 'Could not create invoice.'))
    } finally {
      setCreating(false)
    }
  }

  async function onPaySubmit(event: FormEvent) {
    event.preventDefault()
    if (!selected || !canPay) return
    setPayError('')
    const amount = Number(payForm.amount)
    const nextErrors: Record<string, string> = {}
    if (!amount || amount <= 0) nextErrors.amount = 'Enter a payment amount.'
    if (!payForm.paid_at) nextErrors.paid_at = requiredMessage('Paid date')
    setPayFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const ok = await confirm({
      title: 'Record payment?',
      message: `Apply ${money(amount, selected.currency)} to invoice ${selected.number}?`,
      confirmLabel: 'Record payment',
    })
    if (!ok) return

    setPaying(true)
    try {
      const result = await createPayment(selected.id, {
        amount,
        paid_at: payForm.paid_at,
        method: payForm.method,
        reference: payForm.reference.trim() || undefined,
      })
      setPayOpen(false)
      await load()
      setSelectedId(result.invoice.id)
      setDetail(await fetchInvoice(result.invoice.id).catch(() => result.invoice))
      success({ title: 'Payment recorded', message: `Applied to ${selected.number}.` })
    } catch (err) {
      setPayError(apiErrorMessage(err, 'Payment failed. Amount may exceed balance due.'))
    } finally {
      setPaying(false)
    }
  }

  async function onMarkSent(invoice: Invoice) {
    if (!canManage) return
    const ok = await confirm({
      title: 'Mark invoice as sent?',
      message: `Update ${invoice.number} status to sent?`,
      confirmLabel: 'Mark sent',
    })
    if (!ok) return
    setBusyId(invoice.id)
    setError('')
    try {
      const updated = await updateInvoice(invoice.id, { status: 'sent' })
      await load()
      setSelectedId(updated.id)
      success({ title: 'Status updated', message: `${updated.number} is marked sent.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update invoice status.'))
    } finally {
      setBusyId(null)
    }
  }

  if (!canView) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
          <IconInvoice className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Invoices</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">finance.invoices.view</code> permission to view
          invoices.
        </p>
      </div>
    )
  }

  const activeDetail = detail ?? selected

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#065F46] px-6 py-7 sm:px-8">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_18%_20%,#34D399_0,transparent_42%),radial-gradient(circle_at_82%_0%,#60A5FA_0,transparent_35%)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                Management · Finance
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Invoices</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                AED invoices, VAT lines, payments, and balances — with a professional print layout
                for customer-ready documents.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/management/finance/overdue">
                <Button variant="onDarkSolid">
                  <IconAlert className="h-4 w-4" />
                  Overdue aging
                </Button>
              </Link>
              <Link to="/app/management/customers">
                <Button variant="onDark">
                  <IconUsers className="h-4 w-4" />
                  Customers
                </Button>
              </Link>
              <Button variant="onDark" onClick={() => void load()} disabled={loading}>
                {loading ? 'Refreshing…' : 'Refresh'}
              </Button>
              {canManage ? (
                <Button onClick={openCreate}>
                  <IconPlus className="h-4 w-4" />
                  New invoice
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
        <StatCard
          icon={<IconInvoice className="h-5 w-5" />}
          label="Invoices"
          value={String(stats.count)}
        />
        <StatCard
          icon={<IconAlert className="h-5 w-5" />}
          label="Outstanding"
          value={money(stats.outstanding, stats.currency)}
          hint="Open balance in view"
          emphasize={stats.outstanding > 0}
        />
        <StatCard
          icon={<IconAlert className="h-5 w-5" />}
          label="Overdue / aging"
          value={String(stats.overdue)}
          hint="Needs collection follow-up"
        />
        <StatCard
          icon={<IconCheck className="h-5 w-5" />}
          label="Paid"
          value={String(stats.paid)}
          hint="Fully settled in view"
        />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <FilterBar>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search invoice # or customer…"
            aria-label="Search invoices"
          />
          <FilterSelect
            value={status}
            onChange={(value) => setStatus(value as StatusFilter)}
            aria-label="Filter by invoice status"
          >
            <option value="">All statuses</option>
            {['draft', 'sent', 'partial', 'paid', 'overdue', 'void'].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </FilterSelect>
          <label className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-semibold text-[#334155]">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
            />
            Overdue only
          </label>
        </FilterBar>
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {loading ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center text-sm text-[#64748B] shadow-sm">
              Loading invoices…
            </div>
          ) : paged.items.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                <IconInvoice className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0F172A]">No invoices found</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {canManage
                  ? 'Create an AED invoice with VAT lines to get started.'
                  : 'No invoices match the current filters.'}
              </p>
              {canManage ? (
                <div className="mt-4">
                  <Button onClick={openCreate}>New invoice</Button>
                </div>
              ) : null}
            </div>
          ) : (
            paged.items.map((invoice) => {
              const active = selected?.id === invoice.id
              return (
                <article
                  key={invoice.id}
                  className={[
                    'cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition',
                    active
                      ? 'border-[#10B981] ring-2 ring-[#10B981]/20'
                      : 'border-[#E5E7EB] hover:border-[#10B981]/40',
                  ].join(' ')}
                  onClick={() => setSelectedId(invoice.id)}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                          {invoice.number}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(invoice.status)}`}
                        >
                          {invoice.status}
                        </span>
                        {invoice.aging_bucket ? (
                          <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#B91C1C] ring-1 ring-[#FECACA]">
                            {invoice.aging_bucket}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-[#64748B]">
                        {invoice.customer?.name ?? `Customer #${invoice.customer_id}`} · Due{' '}
                        {formatDate(invoice.due_date)}
                      </p>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">
                        Total {money(invoice.total, invoice.currency)} · Balance{' '}
                        {money(invoice.balance_due, invoice.currency)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === invoice.id}
                        onClick={() => void onPrint(invoice)}
                      >
                        Print
                      </Button>
                      {canPay && num(invoice.balance_due) > 0 ? (
                        <Button size="sm" onClick={() => openPay(invoice)}>
                          Record payment
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </article>
              )
            })
          )}
          <Pagination page={paged.page} total={paged.total} onChange={setPage} />
        </div>

        <aside className="space-y-6 xl:col-span-5">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm xl:sticky xl:top-24">
            {!activeDetail ? (
              <div className="py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                  <IconInvoice className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold">Invoice details</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select an invoice to review VAT lines, payments, and print.
                </p>
              </div>
            ) : detailLoading && !detail ? (
              <p className="py-10 text-center text-sm text-[#64748B]">Loading details…</p>
            ) : (
              <InvoiceDetail
                invoice={activeDetail}
                busy={busyId === activeDetail.id}
                canManage={canManage}
                canPay={canPay}
                onPrint={() => void onPrint(activeDetail)}
                onPay={() => openPay(activeDetail)}
                onMarkSent={() => void onMarkSent(activeDetail)}
              />
            )}
          </article>
        </aside>
      </section>

      <Modal
        open={createOpen}
        title="New invoice"
        description="Create an AED invoice with VAT on line items."
        onClose={() => !creating && setCreateOpen(false)}
        wide
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onCreate(e)}>
          <FormBanner message={createError} />
          <div className="grid gap-x-3 gap-y-1 sm:grid-cols-2">
            <FieldSelect
              label="Customer"
              required
              className="sm:col-span-2"
              error={createFieldErrors.customer_id}
              value={createForm.customer_id}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, customer_id: e.target.value }))
                setCreateFieldErrors((prev) => ({ ...prev, customer_id: '' }))
              }}
            >
              <option value="">Select customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </FieldSelect>
            <FieldInput
              label="Issue date"
              required
              type="date"
              error={createFieldErrors.issue_date}
              value={createForm.issue_date}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, issue_date: e.target.value }))
                setCreateFieldErrors((prev) => ({ ...prev, issue_date: '' }))
              }}
            />
            <FieldInput
              label="Due date"
              required
              type="date"
              error={createFieldErrors.due_date}
              value={createForm.due_date}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, due_date: e.target.value }))
                setCreateFieldErrors((prev) => ({ ...prev, due_date: '' }))
              }}
            />
            <FieldInput
              label="Line description"
              required
              className="sm:col-span-2"
              error={createFieldErrors.description}
              value={createForm.description}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, description: e.target.value }))
                setCreateFieldErrors((prev) => ({ ...prev, description: '' }))
              }}
            />
            <FieldInput
              label="Quantity"
              required
              type="number"
              min={0}
              step="0.01"
              error={createFieldErrors.quantity}
              value={createForm.quantity}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, quantity: e.target.value }))
                setCreateFieldErrors((prev) => ({ ...prev, quantity: '' }))
              }}
            />
            <FieldInput
              label="Unit price (AED)"
              required
              type="number"
              min={0}
              step="0.01"
              error={createFieldErrors.unit_price}
              value={createForm.unit_price}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, unit_price: e.target.value }))
                setCreateFieldErrors((prev) => ({ ...prev, unit_price: '' }))
              }}
            />
            <FieldInput
              label="VAT %"
              required
              type="number"
              min={0}
              max={100}
              step="0.01"
              error={createFieldErrors.tax_rate}
              value={createForm.tax_rate}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, tax_rate: e.target.value }))
                setCreateFieldErrors((prev) => ({ ...prev, tax_rate: '' }))
              }}
            />
            <FieldTextarea
              label="Notes"
              className="sm:col-span-2"
              value={createForm.notes}
              onChange={(e) => setCreateForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>
          <div className="mb-2 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3 text-sm text-[#475569]">
            Preview · Subtotal {money(linePreview.subtotal, 'AED')} · VAT{' '}
            {money(linePreview.taxAmount, 'AED')} · Total {money(linePreview.total, 'AED')}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={creating}
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating…' : 'Create invoice'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={payOpen}
        title="Record payment"
        description={
          selected
            ? `Apply a payment to ${selected.number}. Balance due ${money(selected.balance_due, selected.currency)}.`
            : 'Apply a payment to the selected invoice.'
        }
        onClose={() => !paying && setPayOpen(false)}
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onPaySubmit(e)}>
          <FormBanner message={payError} />
          <FieldInput
            label="Amount"
            required
            type="number"
            min={0}
            step="0.01"
            error={payFieldErrors.amount}
            value={payForm.amount}
            onChange={(e) => {
              setPayForm((f) => ({ ...f, amount: e.target.value }))
              setPayFieldErrors((prev) => ({ ...prev, amount: '' }))
            }}
          />
          <FieldInput
            label="Paid date"
            required
            type="date"
            error={payFieldErrors.paid_at}
            value={payForm.paid_at}
            onChange={(e) => {
              setPayForm((f) => ({ ...f, paid_at: e.target.value }))
              setPayFieldErrors((prev) => ({ ...prev, paid_at: '' }))
            }}
          />
          <FieldSelect
            label="Method"
            value={payForm.method}
            onChange={(e) => setPayForm((f) => ({ ...f, method: e.target.value }))}
          >
            <option value="bank_transfer">Bank transfer</option>
            <option value="card">Card</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
            <option value="other">Other</option>
          </FieldSelect>
          <FieldInput
            label="Reference"
            value={payForm.reference}
            onChange={(e) => setPayForm((f) => ({ ...f, reference: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="secondary"
              disabled={paying}
              onClick={() => setPayOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={paying}>
              {paying ? 'Recording…' : 'Record payment'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function InvoiceDetail({
  invoice,
  busy,
  canManage,
  canPay,
  onPrint,
  onPay,
  onMarkSent,
}: {
  invoice: Invoice
  busy: boolean
  canManage: boolean
  canPay: boolean
  onPrint: () => void
  onPay: () => void
  onMarkSent: () => void
}) {
  const items = invoice.items ?? []
  const payments = invoice.payments ?? []

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
          Selected invoice
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">{invoice.number}</h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(invoice.status)}`}
          >
            {invoice.status}
          </span>
        </div>
        <p className="mt-1 text-sm text-[#64748B]">
          {invoice.customer?.name ?? `Customer #${invoice.customer_id}`} · Issued{' '}
          {formatDate(invoice.issue_date)} · Due {formatDate(invoice.due_date)}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MiniStat label="Subtotal" value={money(invoice.subtotal, invoice.currency)} />
        <MiniStat label="VAT" value={money(invoice.tax_total, invoice.currency)} />
        <MiniStat label="Total" value={money(invoice.total, invoice.currency)} />
        <MiniStat label="Balance due" value={money(invoice.balance_due, invoice.currency)} />
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">Line items</h3>
        {items.length === 0 ? (
          <p className="mt-2 text-sm text-[#64748B]">No line items loaded.</p>
        ) : (
          <ul className="mt-2 max-h-44 space-y-2 overflow-y-auto">
            {items.map((item, index) => (
              <li
                key={item.id ?? index}
                className="rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-sm"
              >
                <div className="font-semibold text-[#0F172A]">{item.description}</div>
                <div className="mt-0.5 text-xs text-[#64748B]">
                  {item.quantity} × {money(item.unit_price, invoice.currency)} · VAT{' '}
                  {item.tax_rate}% · {money(item.line_total ?? 0, invoice.currency)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">Payments</h3>
        {payments.length === 0 ? (
          <p className="mt-2 text-sm text-[#64748B]">No payments recorded yet.</p>
        ) : (
          <ul className="mt-2 max-h-36 space-y-2 overflow-y-auto">
            {payments.map((payment) => (
              <li
                key={payment.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm"
              >
                <div>
                  <div className="font-semibold text-[#0F172A]">
                    {money(payment.amount, payment.currency || invoice.currency)}
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {formatDate(payment.paid_at)} · {(payment.method || '—').replace(/_/g, ' ')}
                    {payment.reference ? ` · ${payment.reference}` : ''}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {invoice.notes ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3 text-sm text-[#475569]">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">Notes</div>
          <p className="mt-1 whitespace-pre-wrap">{invoice.notes}</p>
        </div>
      ) : null}

      <div className="grid gap-2">
        <Button disabled={busy} onClick={onPrint} fullWidth>
          {busy ? 'Preparing…' : 'Print invoice'}
        </Button>
        {canPay && num(invoice.balance_due) > 0 ? (
          <Button variant="secondary" onClick={onPay} fullWidth>
            Record payment
          </Button>
        ) : null}
        {canManage && invoice.status === 'draft' ? (
          <Button variant="secondary" disabled={busy} onClick={onMarkSent} fullWidth>
            Mark as sent
          </Button>
        ) : null}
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
        emphasize ? 'border-[#FDE68A] ring-1 ring-[#FDE68A]/60' : 'border-[#E5E7EB]',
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
