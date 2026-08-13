import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { fetchRoles, fetchUsers, syncUserRoles } from '../../services/auth'
import type { AuthUser } from '../../types/auth'
import { useAuth } from '../../hooks/useAuth'
import { homePathFor } from '../../app/homePath'
import { hasRole, isPlatformOnlyUser } from '../../app/navigation'
import { apiErrorMessage } from '../../services/apiError'
import { useFeedback } from '../../hooks/useFeedback'
import Button from '../../components/ui/Button'
import { FilterBar, FilterSelect, SearchField } from '../../components/ui/FilterBar'
import Pagination, { DEFAULT_PAGE_SIZE, paginate } from '../../components/ui/Pagination'
import {
  IconBuilding,
  IconCredit,
  IconShield,
  IconTeam,
  IconUsers,
} from '../../components/icons'
import PlatformRbacView from './PlatformRbacView'

type Role = { id: number; name: string; slug: string; permissions?: string[] }

const ROLE_ORDER = ['owner', 'business_admin', 'finance_manager', 'viewer'] as const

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

const rolePermissionMap: Record<string, string[]> = {
  owner: [
    'tenant.view',
    'tenant.update',
    'users.view',
    'users.create',
    'users.update',
    'users.assign_roles',
    'billing.view',
    'billing.manage',
    'crm.customers.view',
    'crm.customers.manage',
    'finance.invoices.view',
    'finance.invoices.manage',
    'finance.payments.manage',
    'ai.chat',
    'ai.actions.approve',
    'ai.documents.manage',
  ],
  business_admin: [
    'tenant.view',
    'tenant.update',
    'users.view',
    'users.create',
    'users.update',
    'users.assign_roles',
    'billing.view',
    'crm.customers.view',
    'crm.customers.manage',
    'finance.invoices.view',
    'finance.invoices.manage',
    'finance.payments.manage',
    'ai.chat',
    'ai.actions.approve',
    'ai.documents.manage',
  ],
  finance_manager: [
    'tenant.view',
    'crm.customers.view',
    'finance.invoices.view',
    'finance.invoices.manage',
    'finance.payments.manage',
    'ai.chat',
    'ai.actions.approve',
  ],
  viewer: ['tenant.view', 'crm.customers.view', 'finance.invoices.view', 'ai.chat'],
}

const roleBlurb: Record<string, string> = {
  owner: 'Full tenant control including Settings and role assignment.',
  business_admin: 'Day-to-day operations across CRM, finance, AI, and team management.',
  finance_manager: 'Finance-focused access with AI assistants and approvals.',
  viewer: 'Read-oriented access for dashboards, customers, invoices, and AI chat.',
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

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function groupPermissions(permissions: string[]) {
  const groups = new Map<string, string[]>()
  for (const permission of permissions) {
    const group = permission.split('.')[0] ?? 'other'
    const rows = groups.get(group) ?? []
    rows.push(permission)
    groups.set(group, rows)
  }
  return [...groups.entries()]
}

export default function RbacPage() {
  const { user } = useAuth()
  const allowed = Boolean(user?.is_platform_admin || hasRole(user, 'owner'))

  if (!allowed) {
    return <Navigate to={homePathFor(user)} replace />
  }

  if (isPlatformOnlyUser(user)) {
    return <PlatformRbacView />
  }

  return <TenantRbacView />
}

function TenantRbacView() {
  const { user, hasPermission, refreshUser } = useAuth()
  const { success, confirm } = useFeedback()
  const [users, setUsers] = useState<AuthUser[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const [selectedRole, setSelectedRole] = useState('owner')
  const [savingUserId, setSavingUserId] = useState<number | null>(null)

  const canView = hasPermission('users.view')
  const canAssign = hasPermission('users.assign_roles')

  const load = useCallback(async () => {
    if (!canView) return
    setLoading(true)
    setError('')
    try {
      const [userRows, roleRows] = await Promise.all([fetchUsers(), fetchRoles()])
      const nextUsers = unwrapList<AuthUser>(userRows)
      const nextRoles = unwrapList<Role>(roleRows)
      setUsers(nextUsers)
      setRoles(nextRoles)
      setSelectedUserId((current) => {
        if (current && nextUsers.some((row) => row.id === current)) return current
        return nextUsers[0]?.id ?? null
      })
      setSelectedRole((current) => {
        if (nextRoles.some((role) => role.slug === current)) return current
        return nextRoles[0]?.slug ?? 'owner'
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load RBAC data. Need Owner access / users.view.'))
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

  const filteredUsers = useMemo(() => {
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
    () => paginate(filteredUsers, page, DEFAULT_PAGE_SIZE),
    [filteredUsers, page],
  )

  const selectedUser =
    users.find((row) => row.id === selectedUserId) ?? filteredUsers[0] ?? null

  const selectedRoleRow =
    orderedRoles.find((role) => role.slug === selectedRole) ?? orderedRoles[0] ?? null

  const selectedMenus = roleMenus[selectedRole] ?? ['Custom role menus']
  const selectedPermissions =
    selectedRoleRow?.permissions?.length
      ? selectedRoleRow.permissions
      : (rolePermissionMap[selectedRole] ?? [])

  const owners = users.filter((row) => (row.roles ?? []).includes('owner')).length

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
        message: `Assign ${roleTitle(slug)} to ${target.name}? Their sidebar menus and permissions will update immediately.`,
        confirmLabel: 'Assign role',
      })
      if (!ok) return
    }

    setSavingUserId(target.id)
    setError('')
    try {
      const updated = await syncUserRoles(target.id, [slug])
      setUsers((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)))
      if (updated.id === user?.id) await refreshUser()
      success({ title: 'Role updated', message: `${target.name} is now ${roleTitle(slug)}.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to assign role.'))
    } finally {
      setSavingUserId(null)
    }
  }

  if (!canView) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
          <IconShield className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0F172A]">RBAC</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          You need the <code className="text-xs">users.view</code> permission to inspect roles and
          assignments.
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
                Settings · RBAC
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">RBAC</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Roles, permissions, and sidebar menu access for your tenant. Assign roles to control
                what teammates can see and do.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/management/team">
                <Button variant="onDarkSolid">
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
              <Link to="/app/settings/general">
                <Button variant="onDark">General</Button>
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

      {!canAssign ? (
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
          You can inspect roles and menus. Assigning roles requires{' '}
          <code className="text-xs">users.assign_roles</code>.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<IconUsers className="h-5 w-5" />} label="Team members" value={users.length} />
        <StatCard icon={<IconShield className="h-5 w-5" />} label="Role templates" value={roles.length} />
        <StatCard icon={<IconTeam className="h-5 w-5" />} label="Owners" value={owners} />
        <StatCard
          icon={<IconBuilding className="h-5 w-5" />}
          label="Workspace"
          value={user?.tenant?.name ?? 'Tenant'}
        />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <FilterBar>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search name, email, or role…"
            aria-label="Search users"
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
              Loading RBAC…
            </div>
          ) : paged.items.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                <IconUsers className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0F172A]">
                {users.length === 0 ? 'No team members' : 'No matches'}
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {users.length === 0
                  ? 'Add users from Team, then assign roles here.'
                  : 'Try another search or role filter.'}
              </p>
              <div className="mt-4">
                <Link to="/app/management/team">
                  <Button variant="secondary">Open Team</Button>
                </Link>
              </div>
            </div>
          ) : (
            paged.items.map((row) => {
              const current = (row.roles ?? [])[0] ?? ''
              const active = selectedUser?.id === row.id
              return (
                <article
                  key={row.id}
                  className={[
                    'cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition',
                    active
                      ? 'border-[#10B981] ring-2 ring-[#10B981]/20'
                      : 'border-[#E5E7EB] hover:border-[#10B981]/40',
                  ].join(' ')}
                  onClick={() => setSelectedUserId(row.id)}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-sm font-bold text-[#065F46]">
                        {initials(row.name) || 'U'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                            {row.name}
                          </h2>
                          {row.id === user?.id ? (
                            <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#047857]">
                              You
                            </span>
                          ) : null}
                          {current ? (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${roleTone(current)}`}
                            >
                              {roleTitle(current)}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate text-sm text-[#64748B]">{row.email}</p>
                        <p className="mt-0.5 text-xs text-[#94A3B8]">
                          {(row.permissions ?? []).length} effective permissions
                        </p>
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      {canAssign ? (
                        <select
                          className="ui-input ui-filter-select min-w-[10rem] text-sm"
                          value={current}
                          disabled={savingUserId === row.id || orderedRoles.length === 0}
                          onChange={(e) => void onAssignRole(row, e.target.value)}
                          aria-label={`Role for ${row.name}`}
                        >
                          {orderedRoles.map((role) => (
                            <option key={role.id} value={role.slug}>
                              {role.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${roleTone(current)}`}
                        >
                          {current ? roleTitle(current) : '—'}
                        </span>
                      )}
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
            {!selectedUser ? (
              <div className="py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#065F46]">
                  <IconUsers className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-semibold">Member access</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select a teammate to inspect their effective permissions.
                </p>
              </div>
            ) : (
              <MemberAccessDetail
                member={selectedUser}
                isSelf={selectedUser.id === user?.id}
                canAssign={canAssign}
                busy={savingUserId === selectedUser.id}
                roles={orderedRoles}
                onAssign={(slug) => void onAssignRole(selectedUser, slug)}
                onInspectRole={(slug) => setSelectedRole(slug)}
              />
            )}
          </article>

          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Role templates</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Provisioned at registration. Select one to review menus.
                </p>
              </div>
              {roleFilter !== 'all' ? (
                <Button size="sm" variant="secondary" onClick={() => setRoleFilter('all')}>
                  Clear filter
                </Button>
              ) : null}
            </div>
            <div className="mt-4 space-y-2">
              {orderedRoles.map((role) => {
                const active = selectedRole === role.slug
                const count = users.filter((row) => (row.roles ?? []).includes(role.slug)).length
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => {
                      setSelectedRole(role.slug)
                      setRoleFilter(role.slug)
                    }}
                    className={[
                      'w-full rounded-xl border px-4 py-3 text-left transition',
                      active
                        ? 'border-[#10B981] bg-[#ECFDF5]/70 ring-2 ring-[#10B981]/15'
                        : 'border-[#E5E7EB] hover:bg-[#F8FAFC]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F172A]">{role.name}</span>
                      <span className="text-[11px] font-semibold text-[#059669]">
                        {count} · {(role.permissions ?? []).length} perms
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {roleBlurb[role.slug] ?? 'Custom tenant role.'}
                    </p>
                  </button>
                )
              })}
            </div>
          </article>

          <RoleDetailCard
            title={selectedRoleRow?.name ?? roleTitle(selectedRole)}
            blurb={roleBlurb[selectedRole] ?? 'Permissions for this tenant role.'}
            menus={selectedMenus}
            permissions={selectedPermissions}
          />
        </aside>
      </section>
    </div>
  )
}

function MemberAccessDetail({
  member,
  isSelf,
  canAssign,
  busy,
  roles,
  onAssign,
  onInspectRole,
}: {
  member: AuthUser
  isSelf: boolean
  canAssign: boolean
  busy: boolean
  roles: Role[]
  onAssign: (slug: string) => void
  onInspectRole: (slug: string) => void
}) {
  const primaryRole = (member.roles ?? [])[0] ?? ''
  const permissions = member.permissions ?? []
  const grouped = groupPermissions(permissions)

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
        <MiniStat label="Role" value={primaryRole ? roleTitle(primaryRole) : '—'} />
        <MiniStat label="Permissions" value={String(permissions.length)} />
      </div>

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

      {primaryRole ? (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onInspectRole(primaryRole)}
          fullWidth
        >
          Inspect {roleTitle(primaryRole)} template
        </Button>
      ) : null}

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
          Effective permissions
        </h3>
        <div className="mt-2 max-h-56 space-y-3 overflow-y-auto pr-1">
          {grouped.map(([group, rows]) => (
            <div key={group}>
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                {group}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {rows.map((permission) => (
                  <code
                    key={permission}
                    className="rounded-md bg-[#F1F5F9] px-2 py-1 text-[11px] text-[#334155]"
                  >
                    {permission}
                  </code>
                ))}
              </div>
            </div>
          ))}
          {!permissions.length ? (
            <p className="text-sm text-[#64748B]">No permissions loaded for this user.</p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function RoleDetailCard({
  title,
  blurb,
  menus,
  permissions,
}: {
  title: string
  blurb?: string
  menus: string[]
  permissions: string[]
}) {
  const grouped = groupPermissions(permissions)

  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#ECFDF5] text-[#065F46]">
          <IconShield className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">{title}</h2>
          {blurb ? <p className="mt-1 text-sm text-[#64748B]">{blurb}</p> : null}
        </div>
      </div>

      <div className="mt-5 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">Sidebar menus</h3>
          <ul className="mt-3 space-y-2">
            {menus.map((line) => (
              <li
                key={line}
                className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-xs text-[#334155]"
              >
                {line}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Permissions ({permissions.length})
          </h3>
          <div className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
            {grouped.map(([group, rows]) => (
              <div key={group}>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                  {group}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {rows.map((permission) => (
                    <code
                      key={permission}
                      className="rounded-md bg-[#F1F5F9] px-2 py-1 text-[11px] text-[#334155]"
                    >
                      {permission}
                    </code>
                  ))}
                </div>
              </div>
            ))}
            {!permissions.length ? (
              <p className="text-sm text-[#64748B]">No permissions listed for this role.</p>
            ) : null}
          </div>
        </div>
      </div>
    </article>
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
