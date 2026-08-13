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
  createUser,
  fetchRoles,
  fetchSubscription,
  fetchUsers,
  syncUserRoles,
  updateUser,
} from '../../services/auth'
import type { AuthUser, Subscription } from '../../types/auth'
import { apiErrorMessage } from '../../services/apiError'
import { useAuth } from '../../hooks/useAuth'
import { useFeedback } from '../../hooks/useFeedback'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  FieldInput,
  FieldSelect,
  FormBanner,
  emailMessage,
  isValidEmail,
  requiredMessage,
} from '../../components/ui/FormField'
import { FilterBar, FilterSelect, SearchField } from '../../components/ui/FilterBar'
import Pagination, { DEFAULT_PAGE_SIZE, paginate } from '../../components/ui/Pagination'
import {
  IconCredit,
  IconPlus,
  IconShield,
  IconTeam,
  IconUsers,
} from '../../components/icons'

type Role = { id: number; name: string; slug: string; permissions?: string[] }

const ROLE_ORDER = ['owner', 'business_admin', 'finance_manager', 'viewer'] as const

const roleBlurb: Record<string, string> = {
  owner: 'Full tenant control including Settings and role assignment.',
  business_admin: 'Day-to-day operations across CRM, finance, AI, and team management.',
  finance_manager: 'Finance-focused access with AI assistants and approvals.',
  viewer: 'Read-oriented access for dashboards, customers, invoices, and AI chat.',
}

const roleMenus: Record<string, string[]> = {
  owner: [
    'Workspace → Dashboard',
    'Operations → Automations, Approvals',
    'AI & Insights → Assistant, Forecasts, Documents',
    'Management → Customers, Finance, Team',
    'System → Subscription',
    'Settings → RBAC, General',
  ],
  business_admin: [
    'Workspace → Dashboard',
    'Operations → Automations, Approvals',
    'AI & Insights → Assistant, Forecasts, Documents',
    'Management → Customers, Finance, Team',
    'System → Subscription',
  ],
  finance_manager: [
    'Workspace → Dashboard',
    'Operations → Approvals',
    'AI & Insights → Assistant, Forecasts',
    'Management → Customers, Finance (Invoices, Overdue)',
  ],
  viewer: [
    'Workspace → Dashboard',
    'AI & Insights → Assistant, Forecasts',
    'Management → Customers, Finance (view)',
  ],
}

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const inner = (payload as { data: unknown }).data
    if (Array.isArray(inner)) return inner as T[]
  }
  return []
}

function roleTitle(slug: string) {
  return slug.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function roleTone(slug?: string) {
  switch (slug) {
    case 'owner':
      return 'bg-[#ECFDF5] text-[#047857] ring-[#A7F3D0]'
    case 'business_admin':
      return 'bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]'
    case 'finance_manager':
      return 'bg-[#FFFBEB] text-[#B45309] ring-[#FDE68A]'
    case 'viewer':
      return 'bg-[#F1F5F9] text-[#475569] ring-[#E2E8F0]'
    default:
      return 'bg-[#F8FAFC] text-[#475569] ring-[#E2E8F0]'
  }
}

type CreateForm = {
  name: string
  email: string
  password: string
  role_slug: string
}

type EditForm = {
  name: string
  email: string
  password: string
}

const emptyCreate = (roleSlug = 'viewer'): CreateForm => ({
  name: '',
  email: '',
  password: 'password',
  role_slug: roleSlug,
})

export default function TeamPage() {
  const { user, hasPermission, refreshUser } = useAuth()
  const { confirm, success } = useFeedback()
  const [users, setUsers] = useState<AuthUser[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [selectedRoleSlug, setSelectedRoleSlug] = useState('owner')
  const [busyId, setBusyId] = useState<number | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({})
  const [createForm, setCreateForm] = useState<CreateForm>(emptyCreate())

  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editError, setEditError] = useState('')
  const [editFieldErrors, setEditFieldErrors] = useState<Record<string, string>>({})
  const [editForm, setEditForm] = useState<EditForm>({ name: '', email: '', password: '' })
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null)

  const canView = hasPermission('users.view')
  const canCreate = hasPermission('users.create')
  const canUpdate = hasPermission('users.update')
  const canAssign = hasPermission('users.assign_roles')

  const load = useCallback(async () => {
    if (!canView) return
    setLoading(true)
    setError('')
    try {
      const [userRows, roleRows, sub] = await Promise.all([
        fetchUsers(),
        fetchRoles(),
        fetchSubscription().catch(() => null),
      ])
      const nextUsers = unwrapList<AuthUser>(userRows)
      const nextRoles = unwrapList<Role>(roleRows)
      setUsers(nextUsers)
      setRoles(nextRoles)
      setSubscription(sub)
      setSelectedId((current) => {
        if (current && nextUsers.some((row) => row.id === current)) return current
        return nextUsers[0]?.id ?? null
      })
      setSelectedRoleSlug((current) => {
        if (nextRoles.some((role) => role.slug === current)) return current
        return nextRoles[0]?.slug ?? 'owner'
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load team data. Check users.view permission.'))
    } finally {
      setLoading(false)
    }
  }, [canView])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setPage(1)
  }, [query, roleFilter])

  const orderedRoles = useMemo(() => {
    return [...roles].sort((a, b) => {
      const ai = ROLE_ORDER.indexOf(a.slug as (typeof ROLE_ORDER)[number])
      const bi = ROLE_ORDER.indexOf(b.slug as (typeof ROLE_ORDER)[number])
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
    })
  }, [roles])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return users.filter((row) => {
      if (roleFilter !== 'all' && !(row.roles ?? []).includes(roleFilter)) return false
      if (!q) return true
      return (
        row.name.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        (row.roles ?? []).join(' ').toLowerCase().includes(q)
      )
    })
  }, [users, query, roleFilter])

  const paged = useMemo(
    () => paginate(filtered, page, DEFAULT_PAGE_SIZE),
    [filtered, page],
  )

  const selected =
    users.find((row) => row.id === selectedId) ?? filtered[0] ?? null

  const selectedRole =
    orderedRoles.find((role) => role.slug === selectedRoleSlug) ?? orderedRoles[0] ?? null

  const maxUsers = subscription?.plan?.max_users ?? null
  const atUserLimit = maxUsers != null && users.length >= maxUsers
  const owners = users.filter((row) => (row.roles ?? []).includes('owner')).length

  function openCreate() {
    setCreateForm(
      emptyCreate(
        orderedRoles.find((r) => r.slug === 'viewer')?.slug ?? orderedRoles[0]?.slug ?? 'viewer',
      ),
    )
    setCreateError('')
    setCreateFieldErrors({})
    setCreateOpen(true)
  }

  function openEdit(target: AuthUser) {
    setEditingUser(target)
    setEditForm({ name: target.name, email: target.email, password: '' })
    setEditError('')
    setEditFieldErrors({})
    setEditOpen(true)
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault()
    if (!canCreate) return
    setCreateError('')
    const nextErrors: Record<string, string> = {}
    if (!createForm.name.trim()) nextErrors.name = requiredMessage('Name')
    if (!createForm.email.trim()) nextErrors.email = requiredMessage('Email')
    else if (!isValidEmail(createForm.email)) nextErrors.email = emailMessage('Email')
    if (!createForm.password) nextErrors.password = requiredMessage('Password')
    else if (createForm.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.'
    }
    if (!createForm.role_slug) nextErrors.role_slug = requiredMessage('Role')
    setCreateFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    if (atUserLimit) {
      setCreateError(
        `Plan limit reached (${maxUsers} users). Upgrade the subscription to add more teammates.`,
      )
      return
    }

    const ok = await confirm({
      title: 'Add team member?',
      message: `Create ${createForm.name.trim()} as ${roleTitle(createForm.role_slug)}?`,
      confirmLabel: 'Create user',
    })
    if (!ok) return

    setCreating(true)
    try {
      const created = await createUser({
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role_slugs: [createForm.role_slug],
      })
      setCreateOpen(false)
      await load()
      setSelectedId(created.id)
      success({ title: 'User created', message: `${created.name} was added to the workspace.` })
    } catch (err) {
      setCreateError(apiErrorMessage(err, 'Could not create user.'))
    } finally {
      setCreating(false)
    }
  }

  async function onEdit(event: FormEvent) {
    event.preventDefault()
    if (!canUpdate || !editingUser) return
    setEditError('')
    const nextErrors: Record<string, string> = {}
    if (!editForm.name.trim()) nextErrors.name = requiredMessage('Name')
    if (!editForm.email.trim()) nextErrors.email = requiredMessage('Email')
    else if (!isValidEmail(editForm.email)) nextErrors.email = emailMessage('Email')
    if (editForm.password && editForm.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.'
    }
    setEditFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const ok = await confirm({
      title: 'Save user changes?',
      message: `Update profile details for ${editingUser.name}?`,
      confirmLabel: 'Save changes',
    })
    if (!ok) return

    setEditing(true)
    try {
      const payload: Partial<{ name: string; email: string; password: string }> = {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
      }
      if (editForm.password.trim()) payload.password = editForm.password
      const updated = await updateUser(editingUser.id, payload)
      setUsers((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)))
      setEditOpen(false)
      if (updated.id === user?.id) await refreshUser()
      success({ title: 'User updated', message: `${updated.name} was saved.` })
    } catch (err) {
      setEditError(apiErrorMessage(err, 'Could not update user.'))
    } finally {
      setEditing(false)
    }
  }

  async function onAssignRole(target: AuthUser, slug: string) {
    if (!canAssign) return
    if ((target.roles ?? [])[0] === slug) return
    if (target.id === user?.id && slug !== 'owner') {
      const ok = await confirm({
        title: 'Change your own role?',
        message: 'You may lose Owner access to Settings and role management.',
        confirmLabel: 'Change role',
        tone: 'danger',
      })
      if (!ok) return
    } else {
      const ok = await confirm({
        title: 'Change role?',
        message: `Assign ${roleTitle(slug)} to ${target.name}?`,
        confirmLabel: 'Assign role',
      })
      if (!ok) return
    }

    setBusyId(target.id)
    setError('')
    try {
      const updated = await syncUserRoles(target.id, [slug])
      setUsers((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)))
      if (updated.id === user?.id) await refreshUser()
      success({ title: 'Role updated', message: `${target.name} is now ${roleTitle(slug)}.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to assign role.'))
    } finally {
      setBusyId(null)
    }
  }

  if (!canView) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
          <IconTeam className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Team</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">users.view</code> permission to view team members.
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
                Management · Team
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Team</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Tenant-scoped users and role templates provisioned at registration — invite
                teammates, update profiles, and assign roles.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/settings/rbac">
                <Button variant="onDarkSolid">
                  <IconShield className="h-4 w-4" />
                  RBAC
                </Button>
              </Link>
              <Link to="/app/system/subscription">
                <Button variant="onDark">
                  <IconCredit className="h-4 w-4" />
                  Subscription
                </Button>
              </Link>
              <Button variant="onDark" onClick={() => void load()} disabled={loading}>
                {loading ? 'Refreshing…' : 'Refresh'}
              </Button>
              {canCreate ? (
                <Button onClick={openCreate} disabled={atUserLimit}>
                  <IconPlus className="h-4 w-4" />
                  Add user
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

      {atUserLimit ? (
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
          Plan user limit reached ({users.length}/{maxUsers}).{' '}
          <Link to="/app/system/subscription" className="font-semibold underline">
            Review subscription
          </Link>{' '}
          to add more teammates.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<IconUsers className="h-5 w-5" />} label="Team members" value={String(users.length)} />
        <StatCard icon={<IconShield className="h-5 w-5" />} label="Role templates" value={String(roles.length)} />
        <StatCard icon={<IconTeam className="h-5 w-5" />} label="Owners" value={String(owners)} />
        <StatCard
          icon={<IconCredit className="h-5 w-5" />}
          label="Plan seats"
          value={maxUsers != null ? `${users.length}/${maxUsers}` : '—'}
          hint={subscription?.plan?.name ?? 'Subscription seats'}
        />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <FilterBar>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search name, email, or role…"
            aria-label="Search team members"
          />
          <FilterSelect
            value={roleFilter}
            onChange={setRoleFilter}
            aria-label="Filter by role"
          >
            <option value="all">All roles</option>
            {orderedRoles.map((role) => (
              <option key={role.id} value={role.slug}>
                {role.name}
              </option>
            ))}
          </FilterSelect>
        </FilterBar>
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {loading ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center text-sm text-[#64748B] shadow-sm">
              Loading team…
            </div>
          ) : paged.items.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                <IconUsers className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0F172A]">
                {users.length === 0 ? 'No team members yet' : 'No matches'}
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {users.length === 0
                  ? 'Add a user with a role template to get started.'
                  : 'Try another search or role filter.'}
              </p>
              {canCreate && users.length === 0 ? (
                <div className="mt-4">
                  <Button onClick={openCreate}>Add user</Button>
                </div>
              ) : null}
            </div>
          ) : (
            paged.items.map((member) => {
              const active = selected?.id === member.id
              const primaryRole = (member.roles ?? [])[0] ?? ''
              return (
                <article
                  key={member.id}
                  className={[
                    'cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition',
                    active
                      ? 'border-[#10B981] ring-2 ring-[#10B981]/20'
                      : 'border-[#E5E7EB] hover:border-[#10B981]/40',
                  ].join(' ')}
                  onClick={() => setSelectedId(member.id)}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-sm font-bold text-[#065F46]">
                        {initials(member.name) || 'U'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                            {member.name}
                          </h2>
                          {member.id === user?.id ? (
                            <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#047857]">
                              You
                            </span>
                          ) : null}
                          {primaryRole ? (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${roleTone(primaryRole)}`}
                            >
                              {roleTitle(primaryRole)}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate text-sm text-[#64748B]">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                      {canUpdate ? (
                        <Button size="sm" variant="secondary" onClick={() => openEdit(member)}>
                          Edit
                        </Button>
                      ) : null}
                      {canAssign ? (
                        <select
                          className="ui-input ui-filter-select min-w-[10rem] text-sm"
                          value={primaryRole}
                          disabled={busyId === member.id || orderedRoles.length === 0}
                          onChange={(e) => void onAssignRole(member, e.target.value)}
                          aria-label={`Role for ${member.name}`}
                        >
                          {orderedRoles.map((role) => (
                            <option key={role.id} value={role.slug}>
                              {role.name}
                            </option>
                          ))}
                        </select>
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
            {!selected ? (
              <div className="py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                  <IconUsers className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold">Member details</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select a teammate to review roles and take action.
                </p>
              </div>
            ) : (
              <MemberDetail
                member={selected}
                isSelf={selected.id === user?.id}
                canUpdate={canUpdate}
                canAssign={canAssign}
                busy={busyId === selected.id}
                roles={orderedRoles}
                onEdit={() => openEdit(selected)}
                onAssign={(slug) => void onAssignRole(selected, slug)}
              />
            )}
          </article>

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Role templates</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Provisioned for this tenant at registration.
                </p>
              </div>
              <Link to="/app/settings/rbac" className="text-sm font-semibold text-[#065F46]">
                Manage RBAC →
              </Link>
            </div>
            <div className="mt-4 space-y-2">
              {orderedRoles.map((role) => {
                const active = selectedRole?.slug === role.slug
                const count = users.filter((row) => (row.roles ?? []).includes(role.slug)).length
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRoleSlug(role.slug)}
                    className={[
                      'flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-3 text-left transition',
                      active
                        ? 'border-[#10B981] bg-[#ECFDF5]/50 ring-1 ring-[#10B981]/30'
                        : 'border-[#E5E7EB] hover:border-[#10B981]/40',
                    ].join(' ')}
                  >
                    <div>
                      <div className="font-semibold text-[#0F172A]">{role.name}</div>
                      <div className="text-xs text-[#64748B]">{role.slug}</div>
                    </div>
                    <span className="text-xs font-semibold text-[#94A3B8]">{count}</span>
                  </button>
                )
              })}
            </div>
            {selectedRole ? (
              <div className="mt-4 space-y-3 border-t border-[#E5E7EB] pt-4">
                <p className="text-sm text-[#475569]">
                  {roleBlurb[selectedRole.slug] ?? 'Custom tenant role template.'}
                </p>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                    Typical menus
                  </p>
                  <ul className="mt-2 space-y-1 text-sm text-[#475569]">
                    {(roleMenus[selectedRole.slug] ?? ['Custom menus']).map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                    Permissions ({selectedRole.permissions?.length ?? 0})
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    {(selectedRole.permissions ?? []).slice(0, 10).join(' · ') || '—'}
                    {(selectedRole.permissions?.length ?? 0) > 10 ? '…' : ''}
                  </p>
                </div>
              </div>
            ) : null}
          </article>
        </aside>
      </section>

      <Modal
        open={createOpen}
        title="Add team member"
        description="Create a tenant user and assign a role template."
        onClose={() => !creating && setCreateOpen(false)}
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onCreate(e)}>
          <FormBanner message={createError} />
          <FieldInput
            label="Name"
            required
            error={createFieldErrors.name}
            value={createForm.name}
            onChange={(e) => {
              setCreateForm((f) => ({ ...f, name: e.target.value }))
              setCreateFieldErrors((prev) => ({ ...prev, name: '' }))
            }}
          />
          <FieldInput
            label="Email"
            required
            type="email"
            error={createFieldErrors.email}
            value={createForm.email}
            onChange={(e) => {
              setCreateForm((f) => ({ ...f, email: e.target.value }))
              setCreateFieldErrors((prev) => ({ ...prev, email: '' }))
            }}
          />
          <FieldInput
            label="Temporary password"
            required
            type="password"
            error={createFieldErrors.password}
            value={createForm.password}
            onChange={(e) => {
              setCreateForm((f) => ({ ...f, password: e.target.value }))
              setCreateFieldErrors((prev) => ({ ...prev, password: '' }))
            }}
          />
          <FieldSelect
            label="Role"
            required
            error={createFieldErrors.role_slug}
            value={createForm.role_slug}
            onChange={(e) => {
              setCreateForm((f) => ({ ...f, role_slug: e.target.value }))
              setCreateFieldErrors((prev) => ({ ...prev, role_slug: '' }))
            }}
          >
            {orderedRoles.map((role) => (
              <option key={role.id} value={role.slug}>
                {role.name}
              </option>
            ))}
          </FieldSelect>
          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="secondary"
              disabled={creating}
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating…' : 'Create user'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={editOpen}
        title="Edit team member"
        description={
          editingUser
            ? `Update profile details for ${editingUser.name}. Leave password blank to keep the current one.`
            : 'Update profile details.'
        }
        onClose={() => !editing && setEditOpen(false)}
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onEdit(e)}>
          <FormBanner message={editError} />
          <FieldInput
            label="Name"
            required
            error={editFieldErrors.name}
            value={editForm.name}
            onChange={(e) => {
              setEditForm((f) => ({ ...f, name: e.target.value }))
              setEditFieldErrors((prev) => ({ ...prev, name: '' }))
            }}
          />
          <FieldInput
            label="Email"
            required
            type="email"
            error={editFieldErrors.email}
            value={editForm.email}
            onChange={(e) => {
              setEditForm((f) => ({ ...f, email: e.target.value }))
              setEditFieldErrors((prev) => ({ ...prev, email: '' }))
            }}
          />
          <FieldInput
            label="New password"
            type="password"
            error={editFieldErrors.password}
            value={editForm.password}
            onChange={(e) => {
              setEditForm((f) => ({ ...f, password: e.target.value }))
              setEditFieldErrors((prev) => ({ ...prev, password: '' }))
            }}
          />
          <div className="flex justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="secondary"
              disabled={editing}
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={editing}>
              {editing ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function MemberDetail({
  member,
  isSelf,
  canUpdate,
  canAssign,
  busy,
  roles,
  onEdit,
  onAssign,
}: {
  member: AuthUser
  isSelf: boolean
  canUpdate: boolean
  canAssign: boolean
  busy: boolean
  roles: Role[]
  onEdit: () => void
  onAssign: (slug: string) => void
}) {
  const primaryRole = (member.roles ?? [])[0] ?? ''

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-sm font-bold text-[#065F46]">
          {initials(member.name) || 'U'}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
            Selected member
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">{member.name}</h2>
            {isSelf ? (
              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#047857]">
                You
              </span>
            ) : null}
          </div>
          <p className="mt-1 truncate text-sm text-[#64748B]">{member.email}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MiniStat
          label="Role"
          value={primaryRole ? roleTitle(primaryRole) : '—'}
        />
        <MiniStat
          label="Permissions"
          value={String(member.permissions?.length ?? 0)}
        />
      </div>

      {(member.roles ?? []).length > 1 ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">All roles</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(member.roles ?? []).map((slug) => (
              <span
                key={slug}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${roleTone(slug)}`}
              >
                {roleTitle(slug)}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
          Permission sample
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
          {(member.permissions ?? []).slice(0, 12).join(' · ') || 'No permissions loaded.'}
          {(member.permissions?.length ?? 0) > 12 ? '…' : ''}
        </p>
      </div>

      <div className="grid gap-2">
        {canUpdate ? (
          <Button onClick={onEdit} fullWidth>
            Edit profile
          </Button>
        ) : null}
        {canAssign ? (
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium text-[#334155]">Assign role</span>
            <select
              className="ui-input"
              value={primaryRole}
              disabled={busy || roles.length === 0}
              onChange={(e) => onAssign(e.target.value)}
              aria-label={`Assign role for ${member.name}`}
            >
              {roles.map((role) => (
                <option key={role.id} value={role.slug}>
                  {role.name}
                </option>
              ))}
            </select>
          </label>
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
}: {
  icon: ReactNode
  label: string
  value: string
  hint?: string
}) {
  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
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
