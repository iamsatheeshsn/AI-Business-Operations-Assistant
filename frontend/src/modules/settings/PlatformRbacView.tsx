import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  createTenantUser,
  fetchTenantRbac,
  listAdminTenants,
  resetTenantRoles,
  syncTenantRolePermissions,
  syncTenantUserRoles,
  type AdminRole,
  type AdminTenant,
  type PermissionDef,
} from '../../services/platformAdmin'
import type { AuthUser } from '../../types/auth'
import { apiErrorMessage } from '../../services/apiError'
import { useFeedback } from '../../hooks/useFeedback'
import Button from '../../components/ui/Button'
import { FilterBar, SearchField } from '../../components/ui/FilterBar'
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
import { IconBuilding, IconShield, IconTeam, IconUsers } from '../../components/icons'

const ROLE_ORDER = ['owner', 'business_admin', 'finance_manager', 'viewer'] as const

function roleTitle(slug: string) {
  return slug.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function groupPermissions(permissions: PermissionDef[]) {
  const groups = new Map<string, PermissionDef[]>()
  for (const permission of permissions) {
    const group = permission.group_name || permission.slug.split('.')[0] || 'other'
    const rows = groups.get(group) ?? []
    rows.push(permission)
    groups.set(group, rows)
  }
  return [...groups.entries()]
}

export default function PlatformRbacView() {
  const { success, confirm } = useFeedback()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tenants, setTenants] = useState<AdminTenant[]>([])
  const [tenantId, setTenantId] = useState<number | null>(null)
  const [roles, setRoles] = useState<AdminRole[]>([])
  const [users, setUsers] = useState<AuthUser[]>([])
  const [permissions, setPermissions] = useState<PermissionDef[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null)
  const [draftPerms, setDraftPerms] = useState<string[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [rbacLoading, setRbacLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [addUserOpen, setAddUserOpen] = useState(false)
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: 'password',
    role_slug: 'viewer',
  })
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const loadTenants = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const rows = await listAdminTenants()
      setTenants(rows)
      const fromQuery = Number(searchParams.get('tenant') || 0)
      const initial =
        (fromQuery && rows.find((t) => t.id === fromQuery)?.id) ||
        rows[0]?.id ||
        null
      setTenantId((current) => current ?? initial)
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load tenants.'))
    } finally {
      setLoading(false)
    }
  }, [searchParams])

  useEffect(() => {
    void loadTenants()
  }, [loadTenants])

  const loadRbac = useCallback(async (id: number) => {
    setRbacLoading(true)
    setError('')
    try {
      const data = await fetchTenantRbac(id)
      setRoles(data.roles)
      setUsers(data.users)
      setPermissions(data.permissions)
      const preferred =
        data.roles.find((r) => r.slug === 'owner') ?? data.roles[0] ?? null
      setSelectedRoleId(preferred?.id ?? null)
      setDraftPerms(preferred?.permissions ?? [])
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load tenant RBAC.'))
      setRoles([])
      setUsers([])
      setPermissions([])
    } finally {
      setRbacLoading(false)
    }
  }, [])

  useEffect(() => {
    if (tenantId == null) return
    void loadRbac(tenantId)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('tenant', String(tenantId))
        return next
      },
      { replace: true },
    )
  }, [tenantId, loadRbac, setSearchParams])

  const selectedTenant = useMemo(
    () => tenants.find((t) => t.id === tenantId) ?? null,
    [tenants, tenantId],
  )

  const orderedRoles = useMemo(() => {
    return [...roles].sort((a, b) => {
      const ai = ROLE_ORDER.indexOf(a.slug as (typeof ROLE_ORDER)[number])
      const bi = ROLE_ORDER.indexOf(b.slug as (typeof ROLE_ORDER)[number])
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
    })
  }, [roles])

  const selectedRole = orderedRoles.find((r) => r.id === selectedRoleId) ?? null

  useEffect(() => {
    if (!selectedRole) return
    setDraftPerms(selectedRole.permissions ?? [])
  }, [selectedRole?.id])

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return users
    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        (user.roles ?? []).join(' ').toLowerCase().includes(q),
    )
  }, [users, query])

  useEffect(() => {
    setPage(1)
  }, [query, tenantId])

  const paged = useMemo(
    () => paginate(filteredUsers, page, DEFAULT_PAGE_SIZE),
    [filteredUsers, page],
  )

  const permissionGroups = useMemo(() => groupPermissions(permissions), [permissions])

  const dirty = useMemo(() => {
    if (!selectedRole) return false
    const current = new Set(selectedRole.permissions ?? [])
    if (current.size !== draftPerms.length) return true
    return draftPerms.some((slug) => !current.has(slug))
  }, [selectedRole, draftPerms])

  function togglePerm(slug: string) {
    setDraftPerms((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug],
    )
  }

  async function saveRolePermissions() {
    if (!tenantId || !selectedRole) return
    setSaving(true)
    setError('')
    try {
      const role = await syncTenantRolePermissions(tenantId, selectedRole.id, draftPerms)
      setRoles((prev) => prev.map((row) => (row.id === role.id ? { ...row, ...role } : row)))
      success({
        title: 'Permissions saved',
        message: `${role.name} permissions updated for ${selectedTenant?.name ?? 'tenant'}.`,
      })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to save role permissions.'))
    } finally {
      setSaving(false)
    }
  }

  async function onAssignRole(target: AuthUser, slug: string) {
    if (!tenantId) return
    if ((target.roles ?? [])[0] === slug) return
    setSaving(true)
    setError('')
    try {
      const updated = await syncTenantUserRoles(tenantId, target.id, [slug])
      setUsers((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)))
      success({ title: 'Role assigned', message: `${target.name} is now ${roleTitle(slug)}.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to assign role.'))
    } finally {
      setSaving(false)
    }
  }

  async function onResetRoles() {
    if (!tenantId || !selectedTenant) return
    const ok = await confirm({
      title: 'Reset tenant roles?',
      message: `Restore default role packs and permissions for ${selectedTenant.name}. User role assignments stay, but permission sets reset.`,
      confirmLabel: 'Reset roles',
      tone: 'danger',
    })
    if (!ok) return
    setSaving(true)
    try {
      const data = await resetTenantRoles(tenantId)
      setRoles(data.roles)
      setUsers(data.users)
      setPermissions(data.permissions)
      const preferred = data.roles.find((r) => r.slug === 'owner') ?? data.roles[0]
      setSelectedRoleId(preferred?.id ?? null)
      setDraftPerms(preferred?.permissions ?? [])
      success({ title: 'Roles reset', message: `Defaults restored for ${selectedTenant.name}.` })
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to reset roles.'))
    } finally {
      setSaving(false)
    }
  }

  function validateUserForm() {
    const next: Record<string, string> = {}
    if (!userForm.name.trim()) next.name = requiredMessage('Name')
    if (!userForm.email.trim()) next.email = requiredMessage('Email')
    else if (!isValidEmail(userForm.email)) next.email = emailMessage('Email')
    if (!userForm.password) next.password = requiredMessage('Password')
    else if (userForm.password.length < 8) {
      next.password = 'Password must be at least 8 characters.'
    }
    if (!userForm.role_slug) next.role_slug = requiredMessage('Role')
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  async function onCreateUser(e: FormEvent) {
    e.preventDefault()
    if (!tenantId) return
    setFormError('')
    if (!validateUserForm()) return
    setSaving(true)
    try {
      const user = await createTenantUser(tenantId, {
        name: userForm.name,
        email: userForm.email,
        password: userForm.password,
        role_slugs: [userForm.role_slug],
      })
      setUsers((prev) => [...prev, user].sort((a, b) => a.name.localeCompare(b.name)))
      setAddUserOpen(false)
      setFieldErrors({})
      setUserForm({ name: '', email: '', password: 'password', role_slug: 'viewer' })
      success({ title: 'User created', message: `${user.name} added to the tenant.` })
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Unable to create user.'))
    } finally {
      setSaving(false)
    }
  }

  const totalUsers = tenants.reduce((sum, tenant) => sum + (tenant.users_count ?? 0), 0)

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
              <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Tenant owner RBAC
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Manage roles, permissions, and user assignments for any tenant workspace.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/app/platform/tenants">
                <Button variant="onDarkSolid">
                  <IconBuilding className="h-4 w-4" />
                  Tenants
                </Button>
              </Link>
              <Button
                variant="onDark"
                onClick={() => tenantId && void loadRbac(tenantId)}
                disabled={rbacLoading || !tenantId}
              >
                {rbacLoading ? 'Refreshing…' : 'Refresh'}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {error ? (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<IconShield className="h-5 w-5" />} label="Platform role" value="Super Admin" />
        <StatCard icon={<IconBuilding className="h-5 w-5" />} label="Tenants" value={tenants.length} />
        <StatCard icon={<IconUsers className="h-5 w-5" />} label="Workspace users" value={totalUsers} />
        <StatCard icon={<IconTeam className="h-5 w-5" />} label="Roles in tenant" value={roles.length} />
      </section>

      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        <label className="block max-w-xl space-y-1.5 text-sm">
          <span className="font-medium text-[#334155]">Manage RBAC for tenant</span>
          <select
            className="ui-input"
            value={tenantId ?? ''}
            disabled={loading}
            onChange={(e) => setTenantId(Number(e.target.value) || null)}
            aria-label="Select tenant"
          >
            {tenants.length === 0 ? <option value="">No tenants</option> : null}
            {tenants.map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.name} ({tenant.slug}) · {tenant.status}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-4">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">Roles</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Select a role, then edit its permissions.
                </p>
              </div>
              <Button size="sm" variant="secondary" disabled={saving || !tenantId} onClick={() => void onResetRoles()}>
                Reset
              </Button>
            </div>
            <div className="mt-4 space-y-2">
              {rbacLoading ? (
                <p className="py-6 text-center text-sm text-[#64748B]">Loading roles…</p>
              ) : orderedRoles.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#64748B]">No roles for this tenant.</p>
              ) : (
                orderedRoles.map((role) => {
                  const active = selectedRoleId === role.id
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setSelectedRoleId(role.id)}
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
                          {(role.permissions ?? []).length} perms
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {role.users_count ?? 0} user{(role.users_count ?? 0) === 1 ? '' : 's'} ·{' '}
                        {role.slug}
                      </p>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-8">
          <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            {!selectedRole ? (
              <p className="py-10 text-center text-sm text-[#64748B]">Select a role to edit permissions.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
                      {selectedRole.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#64748B]">
                      Toggle permissions for this role in {selectedTenant?.name ?? 'the tenant'}.
                    </p>
                  </div>
                  <Button disabled={!dirty || saving} onClick={() => void saveRolePermissions()}>
                    {saving ? 'Saving…' : 'Save permissions'}
                  </Button>
                </div>

                <div className="mt-5 max-h-[28rem] space-y-4 overflow-y-auto pr-1">
                  {permissionGroups.map(([group, rows]) => (
                    <div key={group}>
                      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                        {group}
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {rows.map((permission) => {
                          const checked = draftPerms.includes(permission.slug)
                          return (
                            <label
                              key={permission.slug}
                              className="flex items-start gap-2 rounded-lg border border-[#E5E7EB] px-3 py-2 text-sm"
                            >
                              <input
                                type="checkbox"
                                className="mt-0.5"
                                checked={checked}
                                onChange={() => togglePerm(permission.slug)}
                              />
                              <span>
                                <span className="font-medium text-[#0F172A]">{permission.name}</span>
                                <code className="mt-0.5 block text-[11px] text-[#94A3B8]">
                                  {permission.slug}
                                </code>
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </article>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="space-y-3 border-b border-[#E5E7EB] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">Users & role assignment</h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Assign Owner / Admin / Finance / Viewer roles for this tenant.
            </p>
          </div>
          <FilterBar>
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Search users…"
              aria-label="Search users"
            />
            <Button
              disabled={!tenantId}
              onClick={() => {
                setFormError('')
                setFieldErrors({})
                setAddUserOpen(true)
              }}
            >
              Add user
            </Button>
          </FilterBar>
        </div>

        <div className="divide-y divide-[#E5E7EB]">
          {rbacLoading ? (
            <p className="px-5 py-10 text-center text-sm text-[#64748B]">Loading users…</p>
          ) : paged.items.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#64748B]">
              {users.length === 0 ? 'No users in this tenant.' : 'No users match your search.'}
            </p>
          ) : (
            paged.items.map((row) => {
              const current = (row.roles ?? [])[0] ?? ''
              return (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F172A]">{row.name}</div>
                    <div className="truncate text-sm text-[#64748B]">{row.email}</div>
                  </div>
                  <select
                    className="ui-input ui-filter-select min-w-[10rem]"
                    value={current}
                    disabled={saving}
                    onChange={(e) => void onAssignRole(row, e.target.value)}
                    aria-label={`Role for ${row.name}`}
                  >
                    {orderedRoles.map((role) => (
                      <option key={role.id} value={role.slug}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>
              )
            })
          )}
        </div>
        <div className="px-5 pb-4">
          <Pagination page={paged.page} total={paged.total} onChange={setPage} />
        </div>
      </section>

      <Modal
        open={addUserOpen}
        title="Add tenant user"
        description={`Create a user inside ${selectedTenant?.name ?? 'this tenant'} and assign a role.`}
        onClose={() => !saving && setAddUserOpen(false)}
      >
        <form className="space-y-1" noValidate onSubmit={(e) => void onCreateUser(e)}>
          <FormBanner message={formError} />
          <FieldInput
            label="Name"
            required
            error={fieldErrors.name}
            value={userForm.name}
            onChange={(e) => {
              setUserForm((f) => ({ ...f, name: e.target.value }))
              setFieldErrors((prev) => ({ ...prev, name: '' }))
            }}
          />
          <FieldInput
            label="Email"
            required
            type="email"
            error={fieldErrors.email}
            value={userForm.email}
            onChange={(e) => {
              setUserForm((f) => ({ ...f, email: e.target.value }))
              setFieldErrors((prev) => ({ ...prev, email: '' }))
            }}
          />
          <FieldInput
            label="Password"
            required
            type="password"
            error={fieldErrors.password}
            value={userForm.password}
            onChange={(e) => {
              setUserForm((f) => ({ ...f, password: e.target.value }))
              setFieldErrors((prev) => ({ ...prev, password: '' }))
            }}
          />
          <FieldSelect
            label="Role"
            required
            error={fieldErrors.role_slug}
            value={userForm.role_slug}
            onChange={(e) => {
              setUserForm((f) => ({ ...f, role_slug: e.target.value }))
              setFieldErrors((prev) => ({ ...prev, role_slug: '' }))
            }}
          >
            {orderedRoles.map((role) => (
              <option key={role.id} value={role.slug}>
                {role.name}
              </option>
            ))}
          </FieldSelect>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => setAddUserOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Creating…' : 'Create user'}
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
  value: string | number
}) {
  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#ECFDF5] text-[#065F46]">
          {icon}
        </span>
        <span className="max-w-[60%] truncate text-right text-2xl font-bold tracking-tight text-[#0F172A]">
          {value}
        </span>
      </div>
      <p className="mt-3 text-sm font-semibold text-[#0F172A]">{label}</p>
    </article>
  )
}
