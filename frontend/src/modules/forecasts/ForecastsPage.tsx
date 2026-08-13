import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import { apiErrorMessage } from '../../services/apiError'
import { useAuth } from '../../hooks/useAuth'
import Button from '../../components/ui/Button'
import { FilterBar, FilterSelect, SearchField } from '../../components/ui/FilterBar'
import Pagination, { DEFAULT_PAGE_SIZE, paginate } from '../../components/ui/Pagination'
import {
  IconAlert,
  IconChart,
  IconCheck,
  IconLightning,
  IconSpark,
} from '../../components/icons'

type SeriesPoint = { label: string; value: number }

type ForecastExplanation = {
  summary?: string
  drivers?: string[]
  confidence?: number | string
  caveats?: string[]
}

type ForecastBlock = {
  id?: number
  forecast_type: string
  horizon?: string
  currency?: string
  series: SeriesPoint[]
  prediction: {
    points?: SeriesPoint[]
    slope?: number
    intercept?: number
    rmse?: number
    confidence?: number
    opening_receivables?: number
    expected_collections_next_period?: number
    high_risk_count?: number
    medium_risk_count?: number
    customers?: ChurnCustomer[]
  }
  explanation: ForecastExplanation
  model: string
}

type ChurnCustomer = {
  customer: string
  risk: string
  score: number
  days_since_last_invoice?: number | null
  reasons: string[]
}

type ForecastOverview = {
  revenue?: ForecastBlock
  cash?: ForecastBlock
  churn?: ForecastBlock
}

type TabId = 'overview' | 'revenue' | 'cash' | 'churn'
type RiskFilter = 'all' | 'HIGH' | 'MEDIUM' | 'LOW'

function formatMoney(amount?: number, currency = 'AED') {
  if (amount == null || Number.isNaN(Number(amount))) return '—'
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(Number(amount))
  } catch {
    return `${currency} ${Number(amount).toLocaleString()}`
  }
}

function formatConfidence(value?: number | string) {
  if (value == null) return '—'
  if (typeof value === 'string') {
    const lower = value.toLowerCase()
    if (lower === 'high' || lower === 'medium' || lower === 'low') {
      return lower.charAt(0).toUpperCase() + lower.slice(1)
    }
    const n = Number(value)
    if (!Number.isNaN(n)) return formatConfidence(n)
    return value
  }
  const pct = value <= 1 ? value * 100 : value
  return `${Math.round(pct)}%`
}

function confidenceTone(value?: number | string) {
  if (typeof value === 'string') {
    const lower = value.toLowerCase()
    if (lower === 'high') return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    if (lower === 'medium') return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
    if (lower === 'low') return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
  }
  const n = typeof value === 'number' ? (value <= 1 ? value : value / 100) : 0.5
  if (n >= 0.7) return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
  if (n >= 0.45) return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
  return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
}

function riskTone(risk?: string) {
  switch ((risk ?? '').toUpperCase()) {
    case 'HIGH':
      return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
    case 'MEDIUM':
      return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
    default:
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
  }
}

function monthLabel(label: string) {
  const [y, m] = label.split('-')
  if (!y || !m) return label
  const date = new Date(Number(y), Number(m) - 1, 1)
  if (Number.isNaN(date.getTime())) return label
  return date.toLocaleString(undefined, { month: 'short', year: '2-digit' })
}

export default function ForecastsPage() {
  const { hasPermission } = useAuth()
  const [data, setData] = useState<ForecastOverview | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<TabId>('overview')
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all')
  const [churnQuery, setChurnQuery] = useState('')
  const [churnPage, setChurnPage] = useState(1)

  const canView = hasPermission('finance.invoices.view')

  const load = useCallback(async () => {
    if (!canView) return
    setLoading(true)
    setError('')
    try {
      const { data: payload } = await api.get<ForecastOverview>('/forecasts')
      setData(payload)
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load forecasts. Need finance.invoices.view.'))
    } finally {
      setLoading(false)
    }
  }, [canView])

  useEffect(() => {
    void load()
  }, [load])

  const currency = data?.revenue?.currency ?? data?.cash?.currency ?? 'AED'

  const revenueNext = data?.revenue?.prediction?.points?.[0]?.value
  const cashNext =
    data?.cash?.prediction?.expected_collections_next_period ??
    data?.cash?.prediction?.points?.[0]?.value
  const highRisk = data?.churn?.prediction?.high_risk_count ?? 0
  const mediumRisk = data?.churn?.prediction?.medium_risk_count ?? 0

  const churnCustomers = useMemo(() => {
    const rows = data?.churn?.prediction?.customers ?? []
    const q = churnQuery.trim().toLowerCase()
    return rows.filter((row) => {
      if (riskFilter !== 'all' && row.risk !== riskFilter) return false
      if (!q) return true
      return (
        row.customer.toLowerCase().includes(q) ||
        row.reasons.some((reason) => reason.toLowerCase().includes(q))
      )
    })
  }, [data?.churn, churnQuery, riskFilter])

  useEffect(() => {
    setChurnPage(1)
  }, [churnQuery, riskFilter, tab])

  const pagedChurn = useMemo(
    () => paginate(churnCustomers, churnPage, DEFAULT_PAGE_SIZE),
    [churnCustomers, churnPage],
  )

  if (!canView) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
          <IconChart className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Forecasts</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">finance.invoices.view</code> permission to view
          statistical forecasts.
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
                AI & Insights · Forecasts
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Forecasts</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Statistical models for revenue, cash collections, and churn risk. The assistant only
                explains these outputs — it does not invent the numbers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/ai/assistant">
                <Button variant="onDarkSolid">
                  <IconSpark className="h-4 w-4" />
                  Ask AI to explain
                </Button>
              </Link>
              <Button variant="onDark" onClick={() => void load()} disabled={loading}>
                {loading ? 'Refreshing…' : 'Refresh models'}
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
          icon={<IconChart className="h-5 w-5" />}
          label="Next-month revenue"
          value={loading ? '…' : formatMoney(revenueNext, currency)}
          hint={data?.revenue ? `Model ${data.revenue.model}` : 'Linear trend'}
        />
        <StatCard
          icon={<IconLightning className="h-5 w-5" />}
          label="Expected collections"
          value={loading ? '…' : formatMoney(cashNext, currency)}
          hint={
            data?.cash?.prediction?.opening_receivables != null
              ? `${formatMoney(data.cash.prediction.opening_receivables, currency)} open AR`
              : 'From payment history'
          }
        />
        <StatCard
          icon={<IconAlert className="h-5 w-5" />}
          label="High churn risk"
          value={loading ? '…' : String(highRisk)}
          hint={`${mediumRisk} medium risk`}
          emphasize={highRisk > 0}
        />
        <StatCard
          icon={<IconCheck className="h-5 w-5" />}
          label="Models online"
          value="3"
          hint="Revenue · Cash · Churn"
        />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-2 shadow-sm">
        <div className="flex flex-wrap gap-1">
          {(
            [
              ['overview', 'Overview'],
              ['revenue', 'Revenue'],
              ['cash', 'Cash'],
              ['churn', 'Churn risk'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={[
                'rounded-xl px-4 py-2 text-sm font-semibold transition',
                tab === id
                  ? 'bg-[#065F46] text-white shadow-sm'
                  : 'text-[#475569] hover:bg-[#F8FAFC]',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {loading && !data ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-16 text-center text-sm text-[#64748B] shadow-sm">
          Running statistical models…
        </div>
      ) : null}

      {data && (tab === 'overview' || tab === 'revenue') && data.revenue ? (
        <TrendForecastCard
          title="Revenue forecast"
          subtitle="Linear trend on monthly invoiced totals"
          block={data.revenue}
          accent="#065F46"
        />
      ) : null}

      {data && (tab === 'overview' || tab === 'cash') && data.cash ? (
        <TrendForecastCard
          title="Cash collections forecast"
          subtitle="Linear trend on historical payments; open receivables shown separately"
          block={data.cash}
          accent="#0369A1"
          extras={
            <div className="grid gap-3 sm:grid-cols-2">
              <MiniMetric
                label="Opening receivables"
                value={formatMoney(data.cash.prediction.opening_receivables, currency)}
              />
              <MiniMetric
                label="Expected next period"
                value={formatMoney(
                  data.cash.prediction.expected_collections_next_period,
                  currency,
                )}
              />
            </div>
          }
        />
      ) : null}

      {data && (tab === 'overview' || tab === 'churn') && data.churn ? (
        <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
          <div className="border-b border-[#E5E7EB] px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">Churn risk</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  {data.churn.explanation.summary}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${confidenceTone(data.churn.explanation.confidence)}`}
              >
                Confidence {formatConfidence(data.churn.explanation.confidence)}
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <MiniMetric label="High risk" value={String(highRisk)} />
              <MiniMetric label="Medium risk" value={String(mediumRisk)} />
              <MiniMetric
                label="Customers scored"
                value={String(data.churn.series[0]?.value ?? churnCustomers.length)}
              />
            </div>
          </div>

          <div className="border-b border-[#E5E7EB] px-5 py-4 sm:px-6">
            <FilterBar>
              <SearchField
                value={churnQuery}
                onChange={setChurnQuery}
                placeholder="Search customers or risk reasons…"
                aria-label="Search churn risks"
              />
              <FilterSelect
                value={riskFilter}
                onChange={(value) => setRiskFilter(value as RiskFilter)}
                aria-label="Filter by risk"
              >
                <option value="all">All risk levels</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </FilterSelect>
            </FilterBar>
          </div>

          <div className="divide-y divide-[#E5E7EB]">
            {pagedChurn.items.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-[#64748B]">
                No customers match this filter.
              </p>
            ) : (
              pagedChurn.items.map((row) => (
                <div
                  key={`${row.customer}-${row.score}`}
                  className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F172A]">{row.customer}</div>
                    <div className="mt-1 text-sm text-[#64748B]">
                      {(row.reasons ?? []).join(' · ')}
                    </div>
                    {row.days_since_last_invoice != null ? (
                      <div className="mt-1 text-xs text-[#94A3B8]">
                        {row.days_since_last_invoice} days since last invoice
                      </div>
                    ) : null}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${riskTone(row.risk)}`}
                  >
                    {row.risk} · score {row.score}
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="px-5 pb-4 sm:px-6">
            <Pagination page={pagedChurn.page} total={pagedChurn.total} onChange={setChurnPage} />
          </div>

          <ExplanationFooter block={data.churn} />
        </section>
      ) : null}

      <section className="rounded-2xl border border-[#D1FAE5] bg-[#ECFDF5] p-5 text-sm text-[#065F46]">
        <div className="flex items-start gap-2">
          <IconSpark className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Numbers come from models — not the LLM</p>
            <p className="mt-1 text-[#047857]/90">
              Revenue and cash use a deterministic linear trend (
              <code className="text-xs">linear_trend_v1</code>). Churn uses a rules/score model on
              recency, frequency, and overdue balances. Ask the assistant to explain these outputs;
              it will not invent figures.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

function TrendForecastCard({
  title,
  subtitle,
  block,
  accent,
  extras,
}: {
  title: string
  subtitle: string
  block: ForecastBlock
  accent: string
  extras?: ReactNode
}) {
  const currency = block.currency ?? 'AED'
  const history = block.series ?? []
  const points = block.prediction?.points ?? []
  const chartSeries = [
    ...history.map((p) => ({ ...p, kind: 'history' as const })),
    ...points.map((p) => ({ ...p, kind: 'forecast' as const })),
  ]
  const maxValue = Math.max(1, ...chartSeries.map((p) => Number(p.value) || 0))
  const next = points[0]?.value

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
      <div className="border-b border-[#E5E7EB] px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">{title}</h2>
            <p className="mt-1 text-sm text-[#64748B]">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${confidenceTone(block.explanation.confidence)}`}
            >
              Confidence {formatConfidence(block.explanation.confidence)}
            </span>
            <span className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#475569] ring-1 ring-[#E2E8F0]">
              {block.model}
              {block.horizon ? ` · ${block.horizon}` : ''}
            </span>
          </div>
        </div>
        <p className="mt-3 text-sm text-[#334155]">{block.explanation.summary}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <MiniMetric label="Next period" value={formatMoney(next, currency)} />
          <MiniMetric
            label="Slope / month"
            value={
              block.prediction.slope != null
                ? formatMoney(block.prediction.slope, currency)
                : '—'
            }
          />
          <MiniMetric
            label="RMSE"
            value={
              block.prediction.rmse != null
                ? formatMoney(block.prediction.rmse, currency)
                : '—'
            }
          />
        </div>
        {extras ? <div className="mt-3">{extras}</div> : null}
      </div>

      <div className="px-5 py-5 sm:px-6">
        <div className="mb-3 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: accent }} />
            History
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#94A3B8]" />
            Forecast
          </span>
        </div>
        <div className="flex h-44 items-end gap-1.5 overflow-x-auto pb-1 sm:gap-2">
          {chartSeries.map((point) => {
            const height = Math.max(6, (Number(point.value) / maxValue) * 100)
            const isForecast = point.kind === 'forecast'
            return (
              <div
                key={`${point.kind}-${point.label}`}
                className="flex min-w-[2.25rem] flex-1 flex-col items-center gap-1"
                title={`${point.label}: ${formatMoney(point.value, currency)}`}
              >
                <span className="text-[10px] font-semibold text-[#94A3B8]">
                  {formatMoney(point.value, currency).replace(/\.00$/, '')}
                </span>
                <div
                  className="w-full max-w-[2.5rem] rounded-t-md transition"
                  style={{
                    height: `${height}%`,
                    minHeight: '0.5rem',
                    background: isForecast ? '#94A3B8' : accent,
                    opacity: isForecast ? 0.75 : 1,
                  }}
                />
                <span className="text-[10px] font-medium text-[#64748B]">
                  {monthLabel(point.label)}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid gap-4 border-t border-[#E5E7EB] px-5 py-5 sm:grid-cols-2 sm:px-6">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
            Recent history
          </h3>
          <ul className="mt-2 space-y-1.5">
            {history.slice(-4).map((point) => (
              <li
                key={point.label}
                className="flex items-center justify-between rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
              >
                <span className="text-[#64748B]">{monthLabel(point.label)}</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatMoney(point.value, currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
            Prediction
          </h3>
          <ul className="mt-2 space-y-1.5">
            {points.map((point) => (
              <li
                key={point.label}
                className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-sm"
              >
                <span className="text-[#64748B]">{monthLabel(point.label)}</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatMoney(point.value, currency)}
                </span>
              </li>
            ))}
            {!points.length ? (
              <li className="text-sm text-[#64748B]">No prediction points.</li>
            ) : null}
          </ul>
        </div>
      </div>

      <ExplanationFooter block={block} />
    </section>
  )
}

function ExplanationFooter({ block }: { block: ForecastBlock }) {
  const drivers = block.explanation.drivers ?? []
  const caveats = block.explanation.caveats ?? []
  if (!drivers.length && !caveats.length) return null

  return (
    <div className="grid gap-4 border-t border-[#E5E7EB] bg-[#F8FAFC] px-5 py-4 sm:grid-cols-2 sm:px-6">
      {drivers.length ? (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">Drivers</h3>
          <ul className="mt-2 space-y-1 text-sm text-[#475569]">
            {drivers.map((driver) => (
              <li key={driver} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#065F46]" />
                {driver}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {caveats.length ? (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">Caveats</h3>
          <ul className="mt-2 space-y-1 text-sm text-[#64748B]">
            {caveats.map((caveat) => (
              <li key={caveat} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#94A3B8]" />
                {caveat}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function MiniMetric({ label, value }: { label: string; value: string }) {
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
