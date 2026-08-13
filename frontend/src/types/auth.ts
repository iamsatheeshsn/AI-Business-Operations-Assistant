export type PlanFeature = {
  key: string
  enabled: boolean
  limit_value: string | null
}

export type SubscriptionPlan = {
  id: number
  code: string
  name: string
  max_users: number
  ai_requests_monthly: number
  price_monthly: string
  currency: string
  features?: PlanFeature[]
}

export type Subscription = {
  id: number
  status: string
  starts_at: string | null
  ends_at: string | null
  trial_ends_at: string | null
  ai_requests_used: number
  ai_requests_remaining?: number
  plan?: SubscriptionPlan
}

export type Tenant = {
  id: number
  uuid: string
  name: string
  slug: string
  timezone: string
  default_currency: string
  locale: string
  status: string
  subscription?: Subscription | null
}

export type AuthUser = {
  id: number
  tenant_id: number | null
  name: string
  email: string
  is_platform_admin: boolean
  roles?: string[]
  permissions?: string[]
  tenant?: Tenant | null
}
