import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useFeedback } from '../../hooks/useFeedback'
import {
  IconBell,
  IconBuilding,
  IconChevronDown,
  IconCredit,
  IconHelp,
  IconKey,
  IconLogout,
  IconMenu,
  IconPlus,
  IconSearch,
  IconShield,
  IconSpark,
  IconUser,
} from '../../components/icons'
import Button from '../../components/ui/Button'
import { filterNavSections, isNavBranch, isPlatformOnlyUser } from '../navigation'

type Props = {
  collapsed: boolean
  onToggleCollapsed: () => void
  onOpenMobile: () => void
  roleLabel: string
}

type SearchHit = {
  id: string
  label: string
  section: string
  to: string
  hint?: string
}

type Notice = {
  id: string
  title: string
  body: string
  time: string
  to?: string
  read: boolean
}

const PLATFORM_HELP = [
  { label: 'Platform dashboard', to: '/app/platform/dashboard' },
  { label: 'Manage tenants', to: '/app/platform/tenants' },
  { label: 'Subscription plans', to: '/app/platform/plans' },
  { label: 'RBAC overview', to: '/app/settings/rbac' },
  { label: 'Account profile', to: '/app/account/profile' },
]

const TENANT_HELP = [
  { label: 'Workspace dashboard', to: '/app/dashboard' },
  { label: 'AI Assistant', to: '/app/ai/assistant' },
  { label: 'Approvals inbox', to: '/app/operations/approvals' },
  { label: 'Subscription', to: '/app/system/subscription' },
  { label: 'Account profile', to: '/app/account/profile' },
]

function noticeCatalog(platform: boolean): Omit<Notice, 'read'>[] {
  if (platform) {
    return [
      {
        id: 'p1',
        title: 'New tenant registered',
        body: 'Demo Trading LLC is on a Starter trial.',
        time: 'Just now',
        to: '/app/platform/tenants',
      },
      {
        id: 'p2',
        title: 'Plans catalog ready',
        body: 'Review AI quotas before upgrading tenants.',
        time: '1h ago',
        to: '/app/platform/plans',
      },
      {
        id: 'p3',
        title: 'Security tip',
        body: 'Rotate platform credentials periodically.',
        time: 'Yesterday',
        to: '/app/settings/general',
      },
    ]
  }

  return [
    {
      id: 't1',
      title: 'Approvals waiting',
      body: 'Review AI actions that need your approval.',
      time: 'Just now',
      to: '/app/operations/approvals',
    },
    {
      id: 't2',
      title: 'Forecasts updated',
      body: 'Revenue and churn projections are available.',
      time: '2h ago',
      to: '/app/ai/forecasts',
    },
    {
      id: 't3',
      title: 'Welcome to Aureon',
      body: 'Ask the assistant about overdue invoices or policies.',
      time: 'Yesterday',
      to: '/app/ai/assistant',
    },
  ]
}

/** Notices that start as read for first-time users (before any localStorage). */
const DEFAULT_READ_IDS = new Set(['p3', 't3'])

function readStorageKey(userId: number | string | undefined, platform: boolean) {
  return `aureon.notices.read.${platform ? 'platform' : 'tenant'}.${userId ?? 'anon'}`
}

function loadReadIds(userId: number | string | undefined, platform: boolean): Set<string> {
  try {
    const raw = localStorage.getItem(readStorageKey(userId, platform))
    if (!raw) return new Set(DEFAULT_READ_IDS)
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return new Set(DEFAULT_READ_IDS)
    return new Set(parsed.filter((id): id is string => typeof id === 'string'))
  } catch {
    return new Set(DEFAULT_READ_IDS)
  }
}

function saveReadIds(
  userId: number | string | undefined,
  platform: boolean,
  readIds: Iterable<string>,
) {
  try {
    localStorage.setItem(
      readStorageKey(userId, platform),
      JSON.stringify([...new Set(readIds)]),
    )
  } catch {
    // Ignore quota / private mode failures.
  }
}

function buildNotices(platform: boolean, readIds: Set<string>): Notice[] {
  return noticeCatalog(platform).map((notice) => ({
    ...notice,
    read: readIds.has(notice.id),
  }))
}

export default function TopHeader({
  collapsed,
  onToggleCollapsed,
  onOpenMobile,
  roleLabel,
}: Props) {
  const { user, logout, hasPermission } = useAuth()
  const { confirm } = useFeedback()
  const navigate = useNavigate()
  const platform = isPlatformOnlyUser(user)
  const showAskAi = Boolean(user && !platform && hasPermission('ai.chat'))

  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [noticesOpen, setNoticesOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notices, setNotices] = useState<Notice[]>(() =>
    buildNotices(platform, loadReadIds(user?.id, platform)),
  )

  const searchRef = useRef<HTMLDivElement>(null)
  const noticesRef = useRef<HTMLDivElement>(null)
  const helpRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const initials = (user?.name ?? 'U')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const unread = notices.filter((n) => !n.read).length

  const destinations = useMemo(() => {
    const sections = filterNavSections(user)
    const hits: SearchHit[] = []
    for (const section of sections) {
      for (const item of section.items) {
        if (isNavBranch(item)) {
          for (const child of item.children) {
            hits.push({
              id: child.id,
              label: `${item.label} · ${child.label}`,
              section: section.title,
              to: child.to,
            })
          }
        } else {
          hits.push({
            id: item.id,
            label: item.label,
            section: section.title,
            to: item.to,
          })
        }
      }
    }
    hits.push(
      { id: 'acct-profile', label: 'Profile', section: 'Account', to: '/app/account/profile' },
      {
        id: 'acct-password',
        label: 'Change password',
        section: 'Account',
        to: '/app/account/change-password',
      },
    )
    return hits
  }, [user])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return destinations.slice(0, 8)
    return destinations
      .filter(
        (hit) =>
          hit.label.toLowerCase().includes(q) ||
          hit.section.toLowerCase().includes(q) ||
          hit.to.toLowerCase().includes(q),
      )
      .slice(0, 10)
  }, [destinations, query])

  useEffect(() => {
    setNotices(buildNotices(platform, loadReadIds(user?.id, platform)))
  }, [platform, user?.id])

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      const target = event.target as Node
      if (!searchRef.current?.contains(target)) setSearchOpen(false)
      if (!noticesRef.current?.contains(target)) setNoticesOpen(false)
      if (!helpRef.current?.contains(target)) setHelpOpen(false)
      if (!profileRef.current?.contains(target)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
        setNoticesOpen(false)
        setHelpOpen(false)
        setProfileOpen(false)
        window.setTimeout(() => inputRef.current?.focus(), 0)
      }
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setNoticesOpen(false)
        setHelpOpen(false)
        setProfileOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  async function onLogout() {
    setProfileOpen(false)
    const ok = await confirm({
      title: 'Log out?',
      message: 'You will need to sign in again to access Aureon.',
      confirmLabel: 'Log out',
      tone: 'danger',
    })
    if (!ok) return
    await logout()
    navigate('/login')
  }

  function go(to: string) {
    setSearchOpen(false)
    setNoticesOpen(false)
    setHelpOpen(false)
    setProfileOpen(false)
    setQuery('')
    navigate(to)
  }

  function persistReadState(next: Notice[]) {
    const readIds = next.filter((n) => n.read).map((n) => n.id)
    saveReadIds(user?.id, platform, readIds)
  }

  function markNoticeRead(id: string) {
    setNotices((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      persistReadState(next)
      return next
    })
  }

  function markAllRead() {
    setNotices((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }))
      persistReadState(next)
      return next
    })
  }

  const helpLinks = platform ? PLATFORM_HELP : TENANT_HELP
  const searchPlaceholder = platform
    ? 'Search tenants, plans, settings…'
    : 'Search pages, tools, settings…'

  return (
    <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-lg border border-[#E5E7EB] text-[#64748B] lg:hidden"
          onClick={onOpenMobile}
          aria-label="Open menu"
        >
          <IconMenu className="h-4 w-4" />
        </button>

        <button
          type="button"
          className="hidden h-10 w-10 place-items-center rounded-lg text-[#64748B] hover:bg-[#F3F4F6] lg:grid"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <IconMenu className="h-4 w-4" />
        </button>

        {platform ? (
          <div className="hidden min-w-0 flex-col leading-tight md:flex">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#059669]">
              Platform console
            </span>
            <span className="truncate text-sm font-semibold text-[#0F172A]">
              Super Admin control center
            </span>
          </div>
        ) : null}

        <div className="relative hidden min-w-0 flex-1 md:block" ref={searchRef}>
          <label className="relative block max-w-xl">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setSearchOpen(true)
              }}
              onFocus={() => setSearchOpen(true)}
              className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] py-2 pl-10 pr-20 text-sm outline-none focus:border-[#10B981] focus:bg-white focus:ring-2 focus:ring-[#10B981]/20"
              placeholder={searchPlaceholder}
              aria-label="Search"
              aria-expanded={searchOpen}
              aria-controls="header-search-results"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-[#E5E7EB] bg-white px-1.5 py-0.5 text-[11px] text-[#94A3B8]">
              Ctrl + K
            </span>
          </label>

          {searchOpen ? (
            <div
              id="header-search-results"
              className="absolute left-0 right-0 z-30 mt-2 max-w-xl overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xl"
            >
              <div className="border-b border-[#E5E7EB] px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                {query.trim() ? 'Results' : 'Quick jump'}
              </div>
              {results.length === 0 ? (
                <p className="px-3 py-4 text-sm text-[#64748B]">No matching pages.</p>
              ) : (
                <ul className="max-h-80 overflow-y-auto py-1">
                  {results.map((hit) => (
                    <li key={hit.id}>
                      <button
                        type="button"
                        onClick={() => go(hit.to)}
                        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-[#F8FAFC]"
                      >
                        <span>
                          <span className="block text-sm font-medium text-[#0F172A]">{hit.label}</span>
                          <span className="block text-xs text-[#94A3B8]">{hit.section}</span>
                        </span>
                        <span className="truncate text-[11px] text-[#CBD5E1]">{hit.to.replace('/app/', '')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {platform ? (
            <>
              <Button
                size="md"
                onClick={() => go('/app/platform/tenants')}
                className="hidden sm:inline-flex"
              >
                <IconBuilding className="h-4 w-4" />
                Tenants
              </Button>
              <Button
                size="md"
                variant="secondary"
                onClick={() => go('/app/platform/plans')}
                className="hidden md:inline-flex"
              >
                <IconCredit className="h-4 w-4" />
                Plans
              </Button>
            </>
          ) : null}

          {showAskAi ? (
            <>
              <Button
                size="md"
                onClick={() => go('/app/ai/assistant')}
                className="hidden sm:inline-flex"
              >
                <IconPlus className="h-4 w-4" />
                Ask AI
              </Button>
              <button
                type="button"
                onClick={() => go('/app/ai/assistant')}
                className="grid h-10 w-10 place-items-center rounded-lg bg-[#065F46] text-white sm:hidden"
                aria-label="Ask AI"
              >
                <IconSpark className="h-4 w-4" />
              </button>
            </>
          ) : null}

          <div className="relative" ref={noticesRef}>
            <button
              type="button"
              onClick={() => {
                setNoticesOpen((v) => !v)
                setHelpOpen(false)
                setProfileOpen(false)
                setSearchOpen(false)
              }}
              className="relative grid h-10 w-10 place-items-center rounded-lg text-[#64748B] hover:bg-[#F3F4F6]"
              aria-label="Notifications"
              aria-expanded={noticesOpen}
            >
              <IconBell className="h-4 w-4" />
              {unread > 0 ? (
                <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#10B981] px-1 text-[10px] font-bold text-white">
                  {unread}
                </span>
              ) : null}
            </button>

            {noticesOpen ? (
              <div className="absolute right-0 z-30 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] px-3 py-2.5">
                  <div>
                    <div className="text-sm font-semibold">Notifications</div>
                    <div className="text-xs text-[#94A3B8]">
                      {platform ? 'Platform alerts' : 'Workspace alerts'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-xs font-semibold text-[#059669] hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <ul className="max-h-80 overflow-y-auto">
                  {notices.map((notice) => (
                    <li key={notice.id} className="border-b border-[#F1F5F9] last:border-0">
                      <button
                        type="button"
                        onClick={() => {
                          markNoticeRead(notice.id)
                          if (notice.to) go(notice.to)
                          else setNoticesOpen(false)
                        }}
                        className={`w-full px-3 py-3 text-left hover:bg-[#F8FAFC] ${
                          notice.read ? '' : 'bg-[#ECFDF5]/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-[#0F172A]">{notice.title}</span>
                          {!notice.read ? (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#10B981]" />
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">{notice.body}</p>
                        <p className="mt-1 text-[11px] text-[#94A3B8]">{notice.time}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="relative" ref={helpRef}>
            <button
              type="button"
              onClick={() => {
                setHelpOpen((v) => !v)
                setNoticesOpen(false)
                setProfileOpen(false)
                setSearchOpen(false)
              }}
              className="hidden h-10 w-10 place-items-center rounded-lg text-[#64748B] hover:bg-[#F3F4F6] sm:grid"
              aria-label="Help"
              aria-expanded={helpOpen}
            >
              <IconHelp className="h-4 w-4" />
            </button>

            {helpOpen ? (
              <div className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xl">
                <div className="border-b border-[#E5E7EB] px-3 py-2.5">
                  <div className="text-sm font-semibold">Help & shortcuts</div>
                  <div className="text-xs text-[#94A3B8]">Ctrl+K to search · Esc to close</div>
                </div>
                <ul className="py-1">
                  {helpLinks.map((link) => (
                    <li key={link.to}>
                      <button
                        type="button"
                        onClick={() => go(link.to)}
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-[#334155] hover:bg-[#F8FAFC]"
                      >
                        {platform ? (
                          link.to.includes('rbac') ? (
                            <IconShield className="h-4 w-4 text-[#059669]" />
                          ) : link.to.includes('plans') ? (
                            <IconCredit className="h-4 w-4 text-[#059669]" />
                          ) : (
                            <IconBuilding className="h-4 w-4 text-[#059669]" />
                          )
                        ) : (
                          <IconHelp className="h-4 w-4 text-[#059669]" />
                        )}
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="relative border-l border-[#E5E7EB] pl-2 sm:pl-3" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v)
                setNoticesOpen(false)
                setHelpOpen(false)
                setSearchOpen(false)
              }}
              className="flex items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-[#F8FAFC]"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
            >
              <div
                className={`grid h-10 w-10 place-items-center rounded-full text-xs font-bold ${
                  platform
                    ? 'bg-[#0B1220] text-white'
                    : 'bg-[#D1FAE5] text-[#065F46]'
                }`}
              >
                {initials}
              </div>
              <div className="hidden text-left leading-tight sm:block">
                <div className="text-sm font-semibold">{user?.name}</div>
                <div className="text-xs text-[#64748B]">{roleLabel}</div>
              </div>
              <IconChevronDown
                className={`hidden h-4 w-4 text-[#94A3B8] transition sm:block ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {profileOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white py-1 shadow-xl"
              >
                <div className="border-b border-[#E5E7EB] px-3 py-2">
                  <div className="truncate text-sm font-semibold">{user?.name}</div>
                  <div className="truncate text-xs text-[#64748B]">{user?.email}</div>
                  {platform ? (
                    <div className="mt-1 inline-flex rounded-md bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#065F46]">
                      Platform access
                    </div>
                  ) : null}
                </div>
                <MenuLink
                  icon={<IconUser className="h-4 w-4" />}
                  label="Profile"
                  onClick={() => go('/app/account/profile')}
                />
                <MenuLink
                  icon={<IconKey className="h-4 w-4" />}
                  label="Change password"
                  onClick={() => go('/app/account/change-password')}
                />
                <MenuLink
                  icon={<IconLogout className="h-4 w-4" />}
                  label="Logout"
                  danger
                  onClick={() => void onLogout()}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  )
}

function MenuLink({
  icon,
  label,
  onClick,
  danger = false,
}: {
  icon: ReactNode
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm ${
        danger ? 'text-[#DC2626] hover:bg-[#FEF2F2]' : 'text-[#334155] hover:bg-[#F8FAFC]'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}
