import Button from './Button'

export const DEFAULT_PAGE_SIZE = 10

export function paginate<T>(items: T[], page: number, pageSize = DEFAULT_PAGE_SIZE) {
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  const current = Math.min(Math.max(page, 1), totalPages)
  const start = (current - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    page: current,
    pageSize,
    total,
    totalPages,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, total),
  }
}

type Props = {
  page: number
  total: number
  pageSize?: number
  onChange: (page: number) => void
}

export default function Pagination({
  page,
  total,
  pageSize = DEFAULT_PAGE_SIZE,
  onChange,
}: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  const current = Math.min(Math.max(page, 1), totalPages)
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1
  const to = Math.min(current * pageSize, total)

  if (total <= pageSize) {
    return (
      <div className="flex items-center justify-between gap-3 pt-4 text-sm text-[#64748B]">
        <span>
          Showing {from}-{to} of {total}
        </span>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
      <span className="text-sm text-[#64748B]">
        Showing {from}-{to} of {total}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={current <= 1}
          onClick={() => onChange(current - 1)}
        >
          Previous
        </Button>
        <span className="min-w-[5.5rem] text-center text-sm font-medium text-[#334155]">
          Page {current} / {totalPages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={current >= totalPages}
          onClick={() => onChange(current + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  )
}
