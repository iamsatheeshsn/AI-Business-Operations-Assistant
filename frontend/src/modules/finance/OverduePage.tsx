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
  createPayment,
  fetchInvoice,
  fetchOverdue,
  money,
} from '../../services/business'
import type { Invoice, OverdueSummary } from '../../types/business'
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
import { FilterBar, SearchField } from '../../components/ui/FilterBar'
import Pagination, { DEFAULT_PAGE_SIZE, paginate } from '../../components/ui/Pagination'
import {
  IconAlert,
  IconBot,
  IconInvoice,
  IconLightning,
} from '../../components/icons'
import { openInvoicePrintWindow } from './printInvoice'

type BucketKey = '1_30' | '31_60' | '61_90' | '90_plus'
type BucketFilter = '' | BucketKey

const BUCKET_ORDER: BucketKey[] = ['1_30', '31_60', '61_90', '90_plus']

const bucketMeta: Record<
  BucketKey,
  { label: string; hint: string; tone: string; ring: string }
> = {
  '1_30': {
    label: '1–30 days',
    hint: 'Early collection window',
    tone: 'bg-[#FFFBEB] text-[#B45309]',
    ring: 'ring-[#FDE68A]',
  },
  '31_60': {
    label: '31–60 days',
    hint: 'Escalating follow-up',
    tone: 'bg-[#FFF7ED] text-[#C2410C]',
    ring: 'ring-[#FED7AA]',
  },
  '61_90': {
    label: '61–90 days',
    hint: 'High priority recovery',
    tone: 'bg-[#FEF2F2] text-[#B91C1C]',
    ring: 'ring-[#FECACA]',
  },
  '90_plus': {
    label: '90+ days',
    hint: 'Critical aging',
    tone: 'bg-[#7F1D1D] text-white',
    ring: 'ring-[#991B1B]',
  },
}

const emptyBuckets: OverdueSummary['buckets'] = {
  '1_30': { count: 0, total: 0 },
  '31_60': { count: 0, total: 0 },
  '61_90': { count: 0, total: 0 },
  '90_plus': { count: 0, total: 0 },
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

function daysPastDue(dueDate?: string | null) {
  if (!dueDate) return null
  const due = new Date(dueDate)
  if (Number.isNaN(due.getTime())) return null
  const today = new Date()
  due.setHours(0, 0, 0, 0)
  today.setHours(0, 0, 0, 0)
  return Math.max(0, Math.round((today.getTime() - due.getTime()) / 86400000))
}

function statusTone(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'overdue':
      return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
    case 'partial':
    case 'sent':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    case 'paid':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

function num(value: string | number | null | undefined) {
  return Number(value ?? 0)
}

function bucketLabel(key?: string | null) {
  if (!key) return '—'
  if (key in bucketMeta) return bucketMeta[key as BucketKey].label
  return key.replace(/_/g, ' ')
}

export default function OverduePage() {
  const { user, hasPermission } = useAuth()
  const { confirm, success } = useFeedback()
  const [summary, setSummary] = useState<OverdueSummary | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [bucket, setBucket] = useState<BucketFilter>('')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<Invoice | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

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
  const canPay = hasPermission('finance.payments.manage')
  const issuerName = user?.tenant?.name || 'Aureon'

  const load = useCallback(async () => {
    if (!canView) return
    setLoading(true)
    setError('')
    try {
      const next = await fetchOverdue()
      setSummary(next)
      setSelectedId((current) => {
        if (current && next.data.some((row) => row.id === current)) return current
        return next.data[0]?.id ?? null
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load overdue aging. Check finance view permissions.'))
    } finally {
      setLoading(false)
    }
  }, [canView])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setPage(1)
  }, [query, bucket])

  const invoices = summary?.data ?? []
  const buckets = summary?.buckets ?? emptyBuckets
  const currency = summary?.currency || 'AED'

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices.filter((invoice) => {
      if (bucket && invoice.aging_bucket !== bucket) return false
      if (!q) return true
      const haystack = [
        invoice.number,
        invoice.status,
        invoice.aging_bucket ?? '',
        invoice.customer?.name ?? '',
        invoice.customer?.company_name ?? '',
        invoice.customer?.whatsapp ?? '',
        String(invoice.customer_id),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [invoices, query, bucket])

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
      .catch(() => {
        if (!cancelled) setDetail(selected)
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selected?.id])

  const filteredOutstanding = useMemo(
    () => filtered.reduce((sum, inv) => sum + num(inv.balance_due), 0),
    [filtered],
  )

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
      message: `Apply ${money(amount, selected.currency)} to overdue invoice ${selected.number}?`,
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
      success({ title: 'Payment recorded', message: `Applied to ${selected.number}.` })
    } catch (err) {
      setPayError(apiErrorMessage(err, 'Payment failed. Amount may exceed balance due.'))
    } finally {
      setPaying(false)
    }
  }

  if (!canView) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#FEF2F2] text-[#B91C1C]">
          <IconAlert className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Overdue aging</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">finance.invoices.view</code> permission to view
          aging buckets.
        </p>
      </div>
    )
  }

  const activeDetail = detail ?? selected

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#7F1D1D] px-6 py-7 sm:px-8">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_18%_20%,#F87171_0,transparent_42%),radial-gradient(circle_at_82%_0%,#FBBF24_0,transparent_35%)]" />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                Management · Finance
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Overdue aging
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Aging buckets used by the AI overdue-invoice tool, WhatsApp reminder automations,
                and collection follow-up.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/ai/assistant">
                <Button variant="onDarkSolid">
                  <IconBot className="h-4 w-4" />
                  Ask AI
                </Button>
              </Link>
              <Link to="/app/operations/automations">
                <Button variant="onDark">
                  <IconLightning className="h-4 w-4" />
                  Automations
                </Button>
              </Link>
              <Link to="/app/management/finance/invoices">
                <Button variant="onDark">
                  <IconInvoice className="h-4 w-4" />
                  All invoices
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
          label="Overdue invoices"
          value={String(summary?.count ?? 0)}
          hint="Past-due with open balance"
          emphasize={(summary?.count ?? 0) > 0}
        />
        <StatCard
          icon={<IconInvoice className="h-5 w-5" />}
          label="Total outstanding"
          value={money(summary?.total_outstanding ?? 0, currency)}
          hint="Sum of overdue balances"
          emphasize={(summary?.total_outstanding ?? 0) > 0}
        />
        <StatCard
          icon={<IconAlert className="h-5 w-5" />}
          label="In current filter"
          value={String(filtered.length)}
          hint={bucket ? `${bucketLabel(bucket)} bucket` : 'All aging buckets'}
        />
        <StatCard
          icon={<IconInvoice className="h-5 w-5" />}
          label="Filter outstanding"
          value={money(filteredOutstanding, currency)}
          hint="Balance in the list below"
        />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Aging buckets</h2>
            <p className="mt-0.5 text-sm text-[#64748B]">
              Same buckets the <code className="text-xs">get_overdue_invoices</code> AI tool
              returns. Click a bucket to filter the list.
            </p>
          </div>
          {bucket ? (
            <Button size="sm" variant="secondary" onClick={() => setBucket('')}>
              Clear bucket filter
            </Button>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {BUCKET_ORDER.map((key) => {
            const data = buckets[key] ?? { count: 0, total: 0 }
            const meta = bucketMeta[key]
            const active = bucket === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setBucket((current) => (current === key ? '' : key))}
                className={[
                  'rounded-2xl border bg-white p-5 text-left shadow-sm transition',
                  active
                    ? `border-transparent ring-2 ${meta.ring}`
                    : 'border-[#E5E7EB] hover:border-[#F87171]/50',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${meta.tone} ${meta.ring}`}
                  >
                    {meta.label}
                  </span>
                  <span className="text-xs font-semibold text-[#94A3B8]">{data.count}</span>
                </div>
                <p className="mt-3 text-xl font-bold tracking-tight text-[#0F172A]">
                  {money(data.total, currency)}
                </p>
                <p className="mt-1 text-xs text-[#94A3B8]">{meta.hint}</p>
              </button>
            )
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <FilterBar>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search invoice #, customer, WhatsApp…"
            aria-label="Search overdue invoices"
          />
        </FilterBar>
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {loading ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center text-sm text-[#64748B] shadow-sm">
              Loading overdue aging…
            </div>
          ) : paged.items.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                <IconAlert className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0F172A]">
                {invoices.length === 0 ? 'No overdue invoices' : 'No matches in this filter'}
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {invoices.length === 0
                  ? 'Past-due balances will appear here for AI tools and collection workflows.'
                  : 'Try another bucket or clear the search.'}
              </p>
              {invoices.length > 0 && (bucket || query) ? (
                <div className="mt-4 flex justify-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setBucket('')
                      setQuery('')
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              ) : (
                <div className="mt-4">
                  <Link to="/app/management/finance/invoices">
                    <Button variant="secondary">View all invoices</Button>
                  </Link>
                </div>
              )}
            </div>
          ) : (
            paged.items.map((invoice) => {
              const active = selected?.id === invoice.id
              const days = daysPastDue(invoice.due_date)
              return (
                <article
                  key={invoice.id}
                  className={[
                    'cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition',
                    active
                      ? 'border-[#F87171] ring-2 ring-[#F87171]/20'
                      : 'border-[#E5E7EB] hover:border-[#F87171]/40',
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
                            {bucketLabel(invoice.aging_bucket)}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-[#64748B]">
                        {invoice.customer?.name ?? `Customer #${invoice.customer_id}`} · Due{' '}
                        {formatDate(invoice.due_date)}
                        {days != null ? ` · ${days} day${days === 1 ? '' : 's'} past due` : ''}
                      </p>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">
                        Balance {money(invoice.balance_due, invoice.currency)}
                        {invoice.customer?.whatsapp
                          ? ` · WhatsApp ${invoice.customer.whatsapp}`
                          : ''}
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
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#FEF2F2] text-[#B91C1C]">
                  <IconAlert className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold">Collection detail</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select an overdue invoice to review aging, contact, and take action.
                </p>
              </div>
            ) : detailLoading && !detail ? (
              <p className="py-10 text-center text-sm text-[#64748B]">Loading details…</p>
            ) : (
              <OverdueDetail
                invoice={activeDetail}
                busy={busyId === activeDetail.id}
                canPay={canPay}
                onPrint={() => void onPrint(activeDetail)}
                onPay={() => openPay(activeDetail)}
              />
            )}
          </article>

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#0F172A]">AI & automation</h3>
            <p className="mt-1 text-sm text-[#64748B]">
              These buckets power the overdue AI tool and can trigger WhatsApp reminder
              workflows after approval.
            </p>
            <div className="mt-4 grid gap-2">
              <Link to="/app/ai/assistant">
                <Button variant="secondary" fullWidth>
                  <IconBot className="h-4 w-4" />
                  Ask about overdue invoices
                </Button>
              </Link>
              <Link to="/app/operations/automations">
                <Button variant="secondary" fullWidth>
                  <IconLightning className="h-4 w-4" />
                  Overdue → WhatsApp automation
                </Button>
              </Link>
            </div>
          </article>
        </aside>
      </section>

      <Modal
        open={payOpen}
        title="Record payment"
        description={
          selected
            ? `Apply a payment to overdue invoice ${selected.number}. Balance due ${money(selected.balance_due, selected.currency)}.`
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

function OverdueDetail({
  invoice,
  busy,
  canPay,
  onPrint,
  onPay,
}: {
  invoice: Invoice
  busy: boolean
  canPay: boolean
  onPrint: () => void
  onPay: () => void
}) {
  const days = daysPastDue(invoice.due_date)
  const items = invoice.items ?? []
  const payments = invoice.payments ?? []

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
          Selected overdue invoice
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">{invoice.number}</h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(invoice.status)}`}
          >
            {invoice.status}
          </span>
          {invoice.aging_bucket ? (
            <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#B91C1C] ring-1 ring-[#FECACA]">
              {bucketLabel(invoice.aging_bucket)}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-sm text-[#64748B]">
          {invoice.customer?.name ?? `Customer #${invoice.customer_id}`} · Due{' '}
          {formatDate(invoice.due_date)}
          {days != null ? ` · ${days} days past due` : ''}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MiniStat label="Balance due" value={money(invoice.balance_due, invoice.currency)} />
        <MiniStat label="Invoice total" value={money(invoice.total, invoice.currency)} />
        <MiniStat label="Amount paid" value={money(invoice.amount_paid, invoice.currency)} />
        <MiniStat
          label="Customer WhatsApp"
          value={invoice.customer?.whatsapp || invoice.customer?.phone || '—'}
        />
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">Line items</h3>
        {items.length === 0 ? (
          <p className="mt-2 text-sm text-[#64748B]">No line items loaded.</p>
        ) : (
          <ul className="mt-2 max-h-36 space-y-2 overflow-y-auto">
            {items.map((item, index) => (
              <li
                key={item.id ?? index}
                className="rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-sm"
              >
                <div className="font-semibold text-[#0F172A]">{item.description}</div>
                <div className="mt-0.5 text-xs text-[#64748B]">
                  {item.quantity} × {money(item.unit_price, invoice.currency)} ·{' '}
                  {money(item.line_total ?? 0, invoice.currency)}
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
          <ul className="mt-2 max-h-28 space-y-2 overflow-y-auto">
            {payments.map((payment) => (
              <li
                key={payment.id}
                className="rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm"
              >
                <div className="font-semibold text-[#0F172A]">
                  {money(payment.amount, payment.currency || invoice.currency)}
                </div>
                <div className="text-xs text-[#64748B]">
                  {formatDate(payment.paid_at)} · {(payment.method || '—').replace(/_/g, ' ')}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-2">
        <Button disabled={busy} onClick={onPrint} fullWidth>
          {busy ? 'Preparing…' : 'Print invoice'}
        </Button>
        {canPay && num(invoice.balance_due) > 0 ? (
          <Button variant="secondary" onClick={onPay} fullWidth>
            Record payment
          </Button>
        ) : null}
        <Link to="/app/management/finance/invoices">
          <Button variant="secondary" fullWidth>
            Open invoices
          </Button>
        </Link>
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
        emphasize ? 'border-[#FECACA] ring-1 ring-[#FECACA]/70' : 'border-[#E5E7EB]',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FEF2F2] text-[#B91C1C]">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-xl font-bold tracking-tight text-[#0F172A]">{value}</p>
      <p className="mt-1 text-sm font-semibold text-[#0F172A]">{label}</p>
      {hint ? <p className="mt-0.5 text-xs text-[#94A3B8]">{hint}</p> : null}
    </article>
  )
}
