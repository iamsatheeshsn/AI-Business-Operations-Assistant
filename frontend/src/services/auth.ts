import api from './api'
import type { AuthUser, Subscription, SubscriptionPlan, Tenant } from '../types/auth'

type AuthResponse = {
  token: string
  token_type: string
  user: AuthUser
}

export async function login(email: string, password: string) {
  const { data } = await api.post<AuthResponse & { user: AuthUser | { data: AuthUser } }>(
    '/login',
    { email, password },
  )
  return { ...data, user: unwrapUser(data.user) }
}

export async function register(payload: {
  company_name: string
  name: string
  email: string
  password: string
  password_confirmation: string
}) {
  const { data } = await api.post<AuthResponse & { user: AuthUser | { data: AuthUser } }>(
    '/register',
    payload,
  )
  return { ...data, user: unwrapUser(data.user) }
}

function unwrapUser(payload: AuthUser | { data: AuthUser }): AuthUser {
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data) {
    return payload.data
  }
  return payload as AuthUser
}

export async function fetchMe() {
  const { data } = await api.get<AuthUser | { data: AuthUser }>('/me')
  return unwrapUser(data)
}

export async function updateProfile(payload: { name: string; email: string }) {
  const { data } = await api.patch<{
    message: string
    user: AuthUser | { data: AuthUser }
  }>('/me', payload)
  return {
    message: data.message,
    user: unwrapUser(data.user),
  }
}

export async function changePassword(payload: {
  current_password: string
  password: string
  password_confirmation: string
}) {
  const { data } = await api.post<{ message: string }>('/me/password', payload)
  return data
}

export async function logout() {
  await api.post('/logout')
}

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const inner = (payload as { data: unknown }).data
    if (Array.isArray(inner)) return inner as T[]
  }
  return []
}

function unwrapSubscription(
  payload: Subscription | { data: Subscription } | null | undefined,
): Subscription | null {
  if (!payload) return null
  if (typeof payload === 'object' && 'data' in payload && payload.data) {
    return payload.data
  }
  return payload as Subscription
}

export async function fetchPlans() {
  const { data } = await api.get<{ data: SubscriptionPlan[] | { data: SubscriptionPlan[] } }>(
    '/plans',
  )
  return unwrapList<SubscriptionPlan>(data.data ?? data)
}

export async function fetchTenant() {
  const { data } = await api.get<{ data?: Tenant } | Tenant>('/tenant')
  if (data && typeof data === 'object' && 'data' in data && data.data) {
    return data.data
  }
  return data as Tenant
}

export async function updateTenant(payload: {
  name?: string
  timezone?: string
  default_currency?: string
  locale?: string
}) {
  const { data } = await api.patch<{
    tenant: Tenant | { data: Tenant }
  }>('/tenant', payload)

  const tenant = data.tenant
  if (tenant && typeof tenant === 'object' && 'data' in tenant && tenant.data) {
    return tenant.data
  }
  return tenant as Tenant
}

export async function fetchSubscription() {
  const { data } = await api.get<{
    subscription: Subscription | { data: Subscription }
  }>('/subscription')
  const subscription = unwrapSubscription(data.subscription)
  if (!subscription) {
    throw new Error('No subscription found.')
  }
  if (subscription.plan && typeof subscription.plan === 'object' && 'data' in subscription.plan) {
    subscription.plan = (subscription.plan as { data: SubscriptionPlan }).data
  }
  return subscription
}

export async function fetchRoles() {
  const { data } = await api.get('/roles')
  return data.data
}

export async function fetchUsers() {
  const { data } = await api.get('/users')
  return data.data
}

export async function createUser(payload: {
  name: string
  email: string
  password: string
  role_slugs: string[]
}) {
  const { data } = await api.post<{ user: AuthUser | { data: AuthUser } }>('/users', payload)
  return unwrapUser(data.user)
}

export async function updateUser(
  userId: number,
  payload: Partial<{ name: string; email: string; password: string }>,
) {
  const { data } = await api.patch<{ user: AuthUser | { data: AuthUser } }>(
    `/users/${userId}`,
    payload,
  )
  return unwrapUser(data.user)
}

export async function syncUserRoles(userId: number, roleSlugs: string[]) {
  const { data } = await api.put<{ user: AuthUser | { data: AuthUser } }>(
    `/users/${userId}/roles`,
    { role_slugs: roleSlugs },
  )
  return unwrapUser(data.user)
}
