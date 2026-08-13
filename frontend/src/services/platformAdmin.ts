import api from './api'
import type { AuthUser, SubscriptionPlan, Tenant } from '../types/auth'

export type AdminTenant = Tenant & {
  users_count?: number
  created_at?: string | null
  subscription?: Tenant['subscription'] & {
    plan?: SubscriptionPlan & { code?: string }
  }
}

export type AdminPlan = SubscriptionPlan & {
  is_active?: boolean
  subscriptions_count?: number
}

export type AdminRole = {
  id: number
  name: string
  slug: string
  permissions: string[]
  users_count?: number
}

export type PermissionDef = {
  name: string
  slug: string
  group_name: string
}

export type TenantRbacOverview = {
  tenant: { id: number; name: string; slug: string; status: string }
  roles: AdminRole[]
  users: AuthUser[]
  permissions: PermissionDef[]
}

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const inner = (payload as { data: unknown }).data
    if (Array.isArray(inner)) return inner as T[]
  }
  return []
}

function unwrapTenant(payload: AdminTenant | { data: AdminTenant }): AdminTenant {
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data) {
    return payload.data
  }
  return payload as AdminTenant
}

export async function listAdminTenants() {
  const { data } = await api.get('/admin/tenants')
  return unwrapList<AdminTenant>(data.data ?? data)
}

export async function createAdminTenant(payload: Record<string, unknown>) {
  const { data } = await api.post<{ tenant: AdminTenant | { data: AdminTenant } }>(
    '/admin/tenants',
    payload,
  )
  return unwrapTenant(data.tenant)
}

export async function updateAdminTenant(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch<{ tenant: AdminTenant | { data: AdminTenant } }>(
    `/admin/tenants/${id}`,
    payload,
  )
  return unwrapTenant(data.tenant)
}

export async function deleteAdminTenant(id: number) {
  await api.delete(`/admin/tenants/${id}`)
}

export async function suspendAdminTenant(id: number) {
  const { data } = await api.post<{ tenant: AdminTenant | { data: AdminTenant } }>(
    `/admin/tenants/${id}/suspend`,
  )
  return unwrapTenant(data.tenant)
}

export async function activateAdminTenant(id: number) {
  const { data } = await api.post<{ tenant: AdminTenant | { data: AdminTenant } }>(
    `/admin/tenants/${id}/activate`,
  )
  return unwrapTenant(data.tenant)
}

export async function updateAdminTenantSubscription(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch<{ tenant: AdminTenant | { data: AdminTenant } }>(
    `/admin/tenants/${id}/subscription`,
    payload,
  )
  return unwrapTenant(data.tenant)
}

export async function listAdminPlans() {
  const { data } = await api.get('/admin/plans')
  return unwrapList<AdminPlan>(data.data ?? data)
}

export async function createAdminPlan(payload: Record<string, unknown>) {
  const { data } = await api.post<{ plan: AdminPlan }>('/admin/plans', payload)
  return data.plan
}

export async function updateAdminPlan(id: number, payload: Record<string, unknown>) {
  const { data } = await api.patch<{ plan: AdminPlan }>(`/admin/plans/${id}`, payload)
  return data.plan
}

export async function deleteAdminPlan(id: number) {
  await api.delete(`/admin/plans/${id}`)
}

export async function fetchTenantRbac(tenantId: number) {
  const { data } = await api.get<TenantRbacOverview>(`/admin/tenants/${tenantId}/rbac`)
  return {
    ...data,
    roles: unwrapList<AdminRole>(data.roles),
    users: unwrapList<AuthUser>(data.users),
  }
}

export async function syncTenantRolePermissions(
  tenantId: number,
  roleId: number,
  permissionSlugs: string[],
) {
  const { data } = await api.put<{ role: AdminRole | { data: AdminRole } }>(
    `/admin/tenants/${tenantId}/roles/${roleId}/permissions`,
    { permission_slugs: permissionSlugs },
  )
  const role = data.role
  if (role && typeof role === 'object' && 'data' in role && role.data) return role.data
  return role as AdminRole
}

export async function syncTenantUserRoles(tenantId: number, userId: number, roleSlugs: string[]) {
  const { data } = await api.put<{ user: AuthUser | { data: AuthUser } }>(
    `/admin/tenants/${tenantId}/users/${userId}/roles`,
    { role_slugs: roleSlugs },
  )
  const user = data.user
  if (user && typeof user === 'object' && 'data' in user && user.data) return user.data
  return user as AuthUser
}

export async function createTenantUser(
  tenantId: number,
  payload: { name: string; email: string; password: string; role_slugs: string[] },
) {
  const { data } = await api.post<{ user: AuthUser | { data: AuthUser } }>(
    `/admin/tenants/${tenantId}/users`,
    payload,
  )
  const user = data.user
  if (user && typeof user === 'object' && 'data' in user && user.data) return user.data
  return user as AuthUser
}

export async function resetTenantRoles(tenantId: number) {
  const { data } = await api.post<TenantRbacOverview>(`/admin/tenants/${tenantId}/rbac/reset`)
  return {
    ...data,
    roles: unwrapList<AdminRole>(data.roles),
    users: unwrapList<AuthUser>(data.users),
  }
}
