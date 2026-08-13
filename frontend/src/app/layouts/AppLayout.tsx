import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { AureonWordmark, BrandMark, IconCollapse } from '../../components/icons'
import SidebarNav from './SidebarNav'
import TopHeader from './TopHeader'
import { homePathFor } from '../homePath'
import { isPlatformOnlyUser } from '../navigation'

const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  business_admin: 'Business Admin',
  finance_manager: 'Finance Manager',
  viewer: 'Viewer',
}

export default function AppLayout() {
  const { user } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const platform = isPlatformOnlyUser(user)

  const roleLabel = (() => {
    if (platform) return 'Super Admin'
    const slug = user?.roles?.[0]
    if (!slug) return 'Member'
    return ROLE_LABELS[slug] ?? slug.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  })()

  return (
    <div className="flex min-h-svh bg-[#F3F4F6] text-[#0F172A]">
      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-[#0B1220] text-white transition-all duration-200 lg:static ${
          collapsed ? 'w-[84px]' : 'w-[272px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <Link
          to={homePathFor(user)}
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-3 border-b border-white/10 px-4 py-5 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <BrandMark className="h-9 w-9 shrink-0" />
          {!collapsed ? <AureonWordmark light className="min-w-0" /> : null}
        </Link>

        <SidebarNav collapsed={collapsed} onNavigate={() => setMobileOpen(false)} />

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 hover:bg-white/5 hover:text-white"
          >
            <IconCollapse className={`h-4 w-4 ${collapsed ? 'rotate-180' : ''}`} />
            {!collapsed ? <span>Collapse sidebar</span> : null}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((v) => !v)}
          onOpenMobile={() => setMobileOpen(true)}
          roleLabel={roleLabel}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>

        <footer className="px-6 pb-4 text-xs text-[#94A3B8]">
          <Link to={homePathFor(user)} className="hover:text-[#065F46]">
            {platform ? 'Aureon Platform' : (user?.tenant?.name ?? 'Aureon')}
          </Link>
          <span className="mx-2">·</span>
          Powered by Aureon
        </footer>
      </div>
    </div>
  )
}
