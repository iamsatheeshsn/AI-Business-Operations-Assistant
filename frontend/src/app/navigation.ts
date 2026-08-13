import type { ComponentType, SVGProps } from 'react'
import type { AuthUser } from '../types/auth'
import {
  IconAlert,
  IconBot,
  IconBuilding,
  IconChart,
  IconClipboard,
  IconCredit,
  IconDoc,
  IconHome,
  IconInvoice,
  IconSettings,
  IconShield,
  IconSpark,
  IconTeam,
  IconUsers,
} from '../components/icons'

export type NavIcon = ComponentType<SVGProps<SVGSVGElement>>

export type NavAccess = {
  /** User needs any of these permissions (tenant users). */
  permissions?: string[]
  /** User needs any of these role slugs. */
  roles?: string[]
  /** Only Super Admin / platform admin. */
  platformOnly?: boolean
  /** Owner role or platform admin (Settings → RBAC). */
  ownerOrPlatform?: boolean
}

export type NavLeaf = {
  id: string
  label: string
  to: string
  icon: NavIcon
  badge?: string
  access?: NavAccess
}

export type NavBranch = {
  id: string
  label: string
  icon: NavIcon
  children: NavLeaf[]
  access?: NavAccess
}

export type NavSection = {
  id: string
  title: string
  items: Array<NavLeaf | NavBranch>
  access?: NavAccess
}

export function isNavBranch(item: NavLeaf | NavBranch): item is NavBranch {
  return 'children' in item
}

export function isPlatformOnlyUser(user: AuthUser | null | undefined): boolean {
  return Boolean(user?.is_platform_admin && !user?.tenant_id)
}

export function hasRole(user: AuthUser | null | undefined, role: string): boolean {
  return (user?.roles ?? []).includes(role)
}

export function canAccessNav(user: AuthUser | null | undefined, access?: NavAccess): boolean {
  if (!user) return false

  if (access?.platformOnly) {
    return Boolean(user.is_platform_admin)
  }

  if (access?.ownerOrPlatform) {
    return Boolean(user.is_platform_admin || hasRole(user, 'owner'))
  }

  // Pure platform admins do not see tenant menus.
  if (isPlatformOnlyUser(user)) {
    return false
  }

  if (access?.roles?.length) {
    const roles = user.roles ?? []
    if (!access.roles.some((role) => roles.includes(role))) {
      return false
    }
  }

  if (access?.permissions?.length) {
    // Tenant-scoped platform admins (rare) get all; else check permission list.
    if (user.is_platform_admin && user.tenant_id) return true
    const perms = user.permissions ?? []
    return access.permissions.some((permission) => perms.includes(permission))
  }

  return true
}

/**
 * Unique leaf paths — exact match for active highlight.
 * Visibility is filtered per role/permission in `filterNavSections`.
 */
export const navSections: NavSection[] = [
  {
    id: 'platform',
    title: 'Platform',
    access: { platformOnly: true },
    items: [
      {
        id: 'nav-platform-dashboard',
        label: 'Dashboard',
        to: '/app/platform/dashboard',
        icon: IconHome,
        access: { platformOnly: true },
      },
      {
        id: 'nav-platform-tenants',
        label: 'Tenants',
        to: '/app/platform/tenants',
        icon: IconBuilding,
        access: { platformOnly: true },
      },
      {
        id: 'nav-platform-plans',
        label: 'Plans',
        to: '/app/platform/plans',
        icon: IconCredit,
        access: { platformOnly: true },
      },
    ],
  },
  {
    id: 'workspace',
    title: 'Workspace',
    items: [
      {
        id: 'nav-dashboard',
        label: 'Dashboard',
        to: '/app/dashboard',
        icon: IconHome,
        access: { permissions: ['tenant.view'] },
      },
    ],
  },
  {
    id: 'operations',
    title: 'Operations',
    items: [
      {
        id: 'nav-automations',
        label: 'Automations',
        to: '/app/operations/automations',
        icon: IconBot,
        access: { permissions: ['ai.actions.approve'] },
      },
      {
        id: 'nav-approvals',
        label: 'Approvals',
        to: '/app/operations/approvals',
        icon: IconClipboard,
        access: { permissions: ['ai.actions.approve'] },
      },
    ],
  },
  {
    id: 'ai-insights',
    title: 'AI & Insights',
    items: [
      {
        id: 'nav-ai-assistant',
        label: 'AI Assistant',
        to: '/app/ai/assistant',
        icon: IconSpark,
        badge: 'New',
        access: { permissions: ['ai.chat'] },
      },
      {
        id: 'nav-forecasts',
        label: 'Forecasts',
        to: '/app/ai/forecasts',
        icon: IconChart,
        access: { permissions: ['finance.invoices.view'] },
      },
      {
        id: 'nav-documents',
        label: 'Documents',
        to: '/app/ai/documents',
        icon: IconDoc,
        access: { permissions: ['ai.documents.manage'] },
      },
    ],
  },
  {
    id: 'management',
    title: 'Management',
    items: [
      {
        id: 'nav-customers',
        label: 'Customers',
        to: '/app/management/customers',
        icon: IconUsers,
        access: { permissions: ['crm.customers.view'] },
      },
      {
        id: 'nav-finance',
        label: 'Finance',
        icon: IconInvoice,
        access: { permissions: ['finance.invoices.view'] },
        children: [
          {
            id: 'nav-invoices',
            label: 'Invoices',
            to: '/app/management/finance/invoices',
            icon: IconInvoice,
            access: { permissions: ['finance.invoices.view'] },
          },
          {
            id: 'nav-overdue',
            label: 'Overdue',
            to: '/app/management/finance/overdue',
            icon: IconAlert,
            access: { permissions: ['finance.invoices.view'] },
          },
        ],
      },
      {
        id: 'nav-team',
        label: 'Team',
        to: '/app/management/team',
        icon: IconTeam,
        access: { permissions: ['users.view'] },
      },
    ],
  },
  {
    id: 'system',
    title: 'System',
    items: [
      {
        id: 'nav-subscription',
        label: 'Subscription',
        to: '/app/system/subscription',
        icon: IconCredit,
        access: { permissions: ['billing.view'] },
      },
    ],
  },
  {
    id: 'settings',
    title: 'Settings',
    access: { ownerOrPlatform: true },
    items: [
      {
        id: 'nav-settings-rbac',
        label: 'RBAC',
        to: '/app/settings/rbac',
        icon: IconShield,
        access: { ownerOrPlatform: true },
      },
      {
        id: 'nav-settings-general',
        label: 'General',
        to: '/app/settings/general',
        icon: IconSettings,
        access: { ownerOrPlatform: true },
      },
    ],
  },
]

export function filterNavSections(user: AuthUser | null | undefined): NavSection[] {
  return navSections
    .filter((section) => !section.access || canAccessNav(user, section.access))
    .map((section) => {
      const items = section.items
        .map((item) => {
          if (isNavBranch(item)) {
            if (item.access && !canAccessNav(user, item.access)) return null
            const children = item.children.filter(
              (child) => !child.access || canAccessNav(user, child.access),
            )
            if (!children.length) return null
            return { ...item, children }
          }
          if (item.access && !canAccessNav(user, item.access)) return null
          return item
        })
        .filter(Boolean) as Array<NavLeaf | NavBranch>

      if (!items.length) return null
      return { ...section, items }
    })
    .filter(Boolean) as NavSection[]
}

export function findActiveNav(pathname: string, sections: NavSection[] = navSections) {
  type Match = {
    sectionId: string
    branchId: string | null
    leafId: string
    path: string
    score: number
  }

  let best: Match | null = null

  for (const section of sections) {
    for (const item of section.items) {
      if (isNavBranch(item)) {
        for (const child of item.children) {
          const score = pathMatchScore(pathname, child.to)
          if (score > 0 && (!best || score > best.score)) {
            best = {
              sectionId: section.id,
              branchId: item.id,
              leafId: child.id,
              path: child.to,
              score,
            }
          }
        }
      } else {
        const score = pathMatchScore(pathname, item.to)
        if (score > 0 && (!best || score > best.score)) {
          best = {
            sectionId: section.id,
            branchId: null,
            leafId: item.id,
            path: item.to,
            score,
          }
        }
      }
    }
  }

  return best
    ? {
        sectionId: best.sectionId,
        branchId: best.branchId,
        leafId: best.leafId,
        path: best.path,
      }
    : null
}

/** Exact path wins; otherwise longest prefix match (for nested routes). */
function pathMatchScore(pathname: string, target: string): number {
  if (pathname === target) return 10_000 + target.length
  if (target !== '/' && pathname.startsWith(`${target}/`)) return target.length
  return 0
}
