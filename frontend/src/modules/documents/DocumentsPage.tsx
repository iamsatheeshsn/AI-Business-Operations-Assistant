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
  deleteDocument,
  downloadDocument,
  fetchDocuments,
  reindexDocument,
  uploadDocument,
} from '../../services/documents'
import type { KnowledgeDocument } from '../../types/documents'
import { apiErrorMessage } from '../../services/apiError'
import { useAuth } from '../../hooks/useAuth'
import { useFeedback } from '../../hooks/useFeedback'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  FieldInput,
  FieldSelect,
  FieldShell,
  FormBanner,
  requiredMessage,
} from '../../components/ui/FormField'
import { FilterBar, FilterSelect, SearchField } from '../../components/ui/FilterBar'
import Pagination, { DEFAULT_PAGE_SIZE, paginate } from '../../components/ui/Pagination'
import {
  IconAlert,
  IconCheck,
  IconDoc,
  IconPlus,
  IconSpark,
} from '../../components/icons'

const DOC_TYPES = ['policy', 'sop', 'contract', 'faq', 'general', 'hr'] as const
const ACCESS_LEVELS = ['public', 'company', 'finance', 'hr', 'management'] as const

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatBytes(bytes?: number) {
  const n = Number(bytes ?? 0)
  if (!n) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function statusTone(status?: string) {
  switch ((status ?? '').toLowerCase()) {
    case 'indexed':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    case 'pending':
    case 'processing':
      return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
    case 'failed':
      return 'bg-[#FEF2F2] text-[#B91C1C] ring-[#FECACA]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

function labelize(value?: string) {
  if (!value) return '—'
  return value.replace(/_/g, ' ')
}

export default function DocumentsPage() {
  const { hasPermission } = useAuth()
  const { confirm, success } = useFeedback()
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [uploading, setUploading] = useState(false)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [accessFilter, setAccessFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    title: '',
    document_type: 'policy',
    access_level: 'company',
  })
  const [file, setFile] = useState<File | null>(null)

  const canManage = hasPermission('ai.documents.manage')

  const load = useCallback(async () => {
    if (!canManage) return
    setLoading(true)
    setError('')
    try {
      const rows = await fetchDocuments()
      setDocuments(rows)
      setSelectedId((current) => {
        if (current && rows.some((row) => row.id === current)) return current
        return rows[0]?.id ?? null
      })
    } catch (err) {
      setError(
        apiErrorMessage(
          err,
          'Unable to load documents. Check ai.documents.manage and rag_documents plan feature.',
        ),
      )
    } finally {
      setLoading(false)
    }
  }, [canManage])

  useEffect(() => {
    void load()
  }, [load])

  const stats = useMemo(() => {
    const indexed = documents.filter((d) => d.status === 'indexed').length
    const failed = documents.filter((d) => d.status === 'failed').length
    const chunks = documents.reduce((sum, d) => sum + (d.chunk_count || 0), 0)
    return {
      total: documents.length,
      indexed,
      failed,
      chunks,
      pending: documents.length - indexed - failed,
    }
  }, [documents])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return documents.filter((doc) => {
      if (typeFilter !== 'all' && doc.document_type !== typeFilter) return false
      if (accessFilter !== 'all' && doc.access_level !== accessFilter) return false
      if (statusFilter !== 'all' && doc.status !== statusFilter) return false
      if (!q) return true
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.original_name?.toLowerCase().includes(q) ||
        doc.document_type.toLowerCase().includes(q) ||
        doc.access_level.toLowerCase().includes(q)
      )
    })
  }, [documents, query, typeFilter, accessFilter, statusFilter])

  useEffect(() => {
    setPage(1)
  }, [query, typeFilter, accessFilter, statusFilter])

  const paged = useMemo(
    () => paginate(filtered, page, DEFAULT_PAGE_SIZE),
    [filtered, page],
  )

  const selected =
    documents.find((doc) => doc.id === selectedId) ?? filtered[0] ?? null

  function openUpload() {
    setFormError('')
    setFieldErrors({})
    setForm({ title: '', document_type: 'policy', access_level: 'company' })
    setFile(null)
    setUploadOpen(true)
  }

  async function onUpload(event: FormEvent) {
    event.preventDefault()
    setFormError('')
    const nextErrors: Record<string, string> = {}
    if (!form.title.trim()) nextErrors.title = requiredMessage('Title')
    if (!file) nextErrors.file = requiredMessage('File')
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const ok = await confirm({
      title: 'Upload & index document?',
      message: `Index “${form.title.trim()}” into the knowledge base with ${form.access_level} access?`,
      confirmLabel: 'Upload & index',
    })
    if (!ok) return

    setUploading(true)
    try {
      const body = new FormData()
      body.append('title', form.title.trim())
      body.append('document_type', form.document_type)
      body.append('access_level', form.access_level)
      body.append('file', file as File)
      const created = await uploadDocument(body)
      setUploadOpen(false)
      setForm({ title: '', document_type: 'policy', access_level: 'company' })
      setFile(null)
      setFieldErrors({})
      await load()
      setSelectedId(created.id)
      success({
        title: 'Document indexed',
        message: `${created.title} is ready for Assistant retrieval.`,
      })
    } catch (err) {
      setFormError(
        apiErrorMessage(err, 'Upload/index failed. Use PDF, DOCX, TXT, MD, or CSV (max 10 MB).'),
      )
    } finally {
      setUploading(false)
    }
  }

  async function onDownload(doc: KnowledgeDocument) {
    setBusyId(doc.id)
    setError('')
    try {
      await downloadDocument(doc)
      success({ title: 'Download started', message: doc.original_name || doc.title })
    } catch (err) {
      setError(apiErrorMessage(err, 'Download failed. The file may be missing from storage.'))
    } finally {
      setBusyId(null)
    }
  }

  async function onDelete(doc: KnowledgeDocument) {
    const ok = await confirm({
      title: 'Delete document?',
      message: `Permanently delete “${doc.title}” and its chunks? This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!ok) return
    setBusyId(doc.id)
    setError('')
    try {
      await deleteDocument(doc.id)
      await load()
      success({ title: 'Document deleted', message: 'Removed from the knowledge base.' })
    } catch (err) {
      setError(apiErrorMessage(err, 'Delete failed.'))
    } finally {
      setBusyId(null)
    }
  }

  async function onReindex(doc: KnowledgeDocument) {
    const ok = await confirm({
      title: 'Reindex document?',
      message: `Rebuild chunks and embeddings for “${doc.title}”?`,
      confirmLabel: 'Reindex',
    })
    if (!ok) return
    setBusyId(doc.id)
    setError('')
    try {
      const updated = await reindexDocument(doc.id)
      await load()
      setSelectedId(updated.id)
      success({ title: 'Reindex complete', message: 'Document embeddings were refreshed.' })
    } catch (err) {
      setError(apiErrorMessage(err, 'Reindex failed.'))
    } finally {
      setBusyId(null)
    }
  }

  if (!canManage) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
          <IconDoc className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Knowledge base</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">ai.documents.manage</code> permission (and the{' '}
          <code className="text-xs">rag_documents</code> plan feature) to manage documents.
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
                AI & Insights · Documents
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Knowledge base
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Upload policies and SOPs. Chunks are embedded and retrieved with tenant +
                access-level guards, then cited in Assistant answers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/ai/assistant">
                <Button variant="onDarkSolid">
                  <IconSpark className="h-4 w-4" />
                  Ask Assistant
                </Button>
              </Link>
              <Button variant="onDark" onClick={() => void load()} disabled={loading}>
                {loading ? 'Refreshing…' : 'Refresh'}
              </Button>
              <Button onClick={openUpload}>
                <IconPlus className="h-4 w-4" />
                Upload document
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
        <StatCard icon={<IconDoc className="h-5 w-5" />} label="Documents" value={stats.total} />
        <StatCard
          icon={<IconCheck className="h-5 w-5" />}
          label="Indexed"
          value={stats.indexed}
          hint={stats.pending ? `${stats.pending} pending/processing` : 'Ready for retrieval'}
        />
        <StatCard
          icon={<IconSpark className="h-5 w-5" />}
          label="Chunks embedded"
          value={stats.chunks}
          hint="Used for RAG citations"
        />
        <StatCard
          icon={<IconAlert className="h-5 w-5" />}
          label="Failed"
          value={stats.failed}
          hint="Need reindex or replace"
          emphasize={stats.failed > 0}
        />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <FilterBar>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search title, filename, type…"
            aria-label="Search documents"
          />
          <FilterSelect
            value={typeFilter}
            onChange={setTypeFilter}
            aria-label="Filter by type"
          >
            <option value="all">All types</option>
            {DOC_TYPES.map((type) => (
              <option key={type} value={type}>
                {labelize(type)}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            value={accessFilter}
            onChange={setAccessFilter}
            aria-label="Filter by access level"
          >
            <option value="all">All access levels</option>
            {ACCESS_LEVELS.map((level) => (
              <option key={level} value={level}>
                {labelize(level)}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            value={statusFilter}
            onChange={setStatusFilter}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="indexed">Indexed</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="failed">Failed</option>
          </FilterSelect>
        </FilterBar>
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {loading ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center text-sm text-[#64748B] shadow-sm">
              Loading knowledge base…
            </div>
          ) : paged.items.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                <IconDoc className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0F172A]">
                {documents.length ? 'No matching documents' : 'No documents yet'}
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {documents.length
                  ? 'Try another filter or clear your search.'
                  : 'Upload a policy or SOP to start building the knowledge base.'}
              </p>
              <div className="mt-4">
                <Button onClick={openUpload}>Upload document</Button>
              </div>
            </div>
          ) : (
            paged.items.map((doc) => {
              const active = selected?.id === doc.id
              return (
                <article
                  key={doc.id}
                  className={[
                    'cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition',
                    active
                      ? 'border-[#10B981] ring-2 ring-[#10B981]/20'
                      : 'border-[#E5E7EB] hover:border-[#10B981]/40',
                  ].join(' ')}
                  onClick={() => setSelectedId(doc.id)}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                          {doc.title}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(doc.status)}`}
                        >
                          {doc.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#64748B]">
                        {labelize(doc.document_type)} · {labelize(doc.access_level)} ·{' '}
                        {doc.chunk_count} chunks · {formatBytes(doc.size_bytes)}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#94A3B8]">
                        {doc.original_name} · {formatDate(doc.created_at)}
                      </p>
                      {doc.error ? (
                        <p className="mt-2 text-xs text-[#B91C1C]">{doc.error}</p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === doc.id}
                        onClick={() => void onDownload(doc)}
                      >
                        Download
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === doc.id}
                        onClick={() => void onReindex(doc)}
                      >
                        Reindex
                      </Button>
                      <Button
                        size="sm"
                        variant="dangerSoft"
                        disabled={busyId === doc.id}
                        onClick={() => void onDelete(doc)}
                      >
                        Delete
                      </Button>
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
            {!selected ? (
              <div className="py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                  <IconDoc className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold">Document details</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select a document to inspect indexing status and download the original file.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                    Selected document
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">
                      {selected.title}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${statusTone(selected.status)}`}
                    >
                      {selected.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#64748B]">
                    #{selected.id} · v{selected.version} · {formatDate(selected.created_at)}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <MiniStat label="Type" value={labelize(selected.document_type)} />
                  <MiniStat label="Access" value={labelize(selected.access_level)} />
                  <MiniStat label="Chunks" value={String(selected.chunk_count)} />
                  <MiniStat label="Size" value={formatBytes(selected.size_bytes)} />
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-3 text-sm text-[#475569]">
                  <div className="font-semibold text-[#0F172A]">Original file</div>
                  <p className="mt-1 break-all text-xs">
                    {selected.original_name}
                    {selected.mime_type ? ` · ${selected.mime_type}` : ''}
                  </p>
                </div>

                {selected.error ? (
                  <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B91C1C]">
                    {selected.error}
                  </div>
                ) : null}

                <div className="rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] p-4 text-sm text-[#065F46]">
                  <div className="flex items-start gap-2">
                    <IconSpark className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      Retrieval is scoped by tenant and access level. Ask the{' '}
                      <Link to="/app/ai/assistant" className="font-semibold underline">
                        Assistant
                      </Link>{' '}
                      about this policy to see citations.
                    </p>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Button
                    disabled={busyId === selected.id}
                    onClick={() => void onDownload(selected)}
                    fullWidth
                  >
                    {busyId === selected.id ? 'Working…' : 'Download original'}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={busyId === selected.id}
                    onClick={() => void onReindex(selected)}
                    fullWidth
                  >
                    Reindex embeddings
                  </Button>
                  <Button
                    variant="dangerSoft"
                    disabled={busyId === selected.id}
                    onClick={() => void onDelete(selected)}
                    fullWidth
                  >
                    Delete document
                  </Button>
                </div>
              </div>
            )}
          </article>
        </aside>
      </section>

      <Modal
        open={uploadOpen}
        title="Upload document"
        description="PDF, DOCX, TXT, MD, or CSV up to 10 MB. Files are chunked, embedded, and gated by access level."
        onClose={() => !uploading && setUploadOpen(false)}
        wide
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onUpload(e)}>
          <FormBanner message={formError} />
          <div className="grid gap-x-3 gap-y-1 sm:grid-cols-2">
            <FieldInput
              label="Title"
              required
              className="sm:col-span-2"
              error={fieldErrors.title}
              value={form.title}
              onChange={(e) => {
                setForm((f) => ({ ...f, title: e.target.value }))
                setFieldErrors((prev) => ({ ...prev, title: '' }))
              }}
              placeholder="e.g. Employee Leave Policy"
            />
            <FieldSelect
              label="Type"
              value={form.document_type}
              onChange={(e) => setForm((f) => ({ ...f, document_type: e.target.value }))}
            >
              {DOC_TYPES.map((type) => (
                <option key={type} value={type}>
                  {labelize(type)}
                </option>
              ))}
            </FieldSelect>
            <FieldSelect
              label="Access level"
              value={form.access_level}
              onChange={(e) => setForm((f) => ({ ...f, access_level: e.target.value }))}
            >
              {ACCESS_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {labelize(level)}
                </option>
              ))}
            </FieldSelect>
            <FieldShell
              label="File"
              required
              error={fieldErrors.file}
              hint="Accepted: .pdf, .docx, .txt, .md, .csv"
              className="sm:col-span-2"
            >
              <input
                className={`ui-input ${fieldErrors.file ? 'ui-input-error' : ''}`}
                type="file"
                accept=".pdf,.docx,.txt,.md,.csv,application/pdf,text/plain"
                onChange={(e) => {
                  const next = e.target.files?.[0] ?? null
                  setFile(next)
                  setFieldErrors((prev) => ({ ...prev, file: '' }))
                  if (next && !form.title.trim()) {
                    setForm((f) => ({
                      ...f,
                      title: next.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
                    }))
                  }
                }}
              />
            </FieldShell>
          </div>

          {file ? (
            <p className="mb-2 text-xs text-[#64748B]">
              Selected: {file.name} · {formatBytes(file.size)}
            </p>
          ) : (
            <div className="min-h-[1.25rem]" />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={uploading}
              onClick={() => setUploadOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={uploading}>
              {uploading ? 'Indexing…' : 'Upload & index'}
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
      <p className="mt-1 text-sm font-bold capitalize text-[#0F172A]">{value}</p>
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
  value: number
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
