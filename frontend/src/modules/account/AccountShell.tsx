import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { isPlatformOnlyUser } from '../../app/navigation'
import { IconKey, IconShield, IconUser } from '../../components/icons'

const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  business_admin: 'Business Admin',
  finance_manager: 'Finance Manager',
  viewer: 'Viewer',
}

type Props = {
  title: string
  description: string
  children: ReactNode
  aside?: ReactNode
}

export default function AccountShell({ title, description, children, aside }: Props) {
  const { user } = useAuth()
  const platform = isPlatformOnlyUser(user)

  const roleLabel = platform
    ? 'Super Admin'
    : ROLE_LABELS[user?.roles?.[0] ?? ''] ??
      (user?.roles?.[0]
        ? user.roles[0].replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Member')

  const initials = (user?.name ?? 'U')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="relative bg-gradient-to-br from-[#0B1220] via-[#102033] to-[#065F46] px-6 py-7 sm:px-8">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background:radial-gradient(circle_at_20%_20%,#34D399_0,transparent_40%),radial-gradient(circle_at_80%_0%,#60A5FA_0,transparent_35%)]" />
          <div className="relative flex flex-wrap items-center gap-5">
            <div
              className={`grid h-16 w-16 place-items-center rounded-2xl text-lg font-bold shadow-lg ${
                platform ? 'bg-white text-[#0B1220]' : 'bg-[#D1FAE5] text-[#065F46]'
              }`}
            >
              {initials}
            </div>
            <div className="min-w-0 text-white">
              <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">
                {user?.name ?? 'Account'}
              </h1>
              <p className="mt-1 truncate text-sm text-white/75">{user?.email}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white ring-1 ring-white/15">
                  <IconShield className="h-3.5 w-3.5" />
                  {roleLabel}
                </span>
                {platform ? (
                  <span className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white ring-1 ring-white/15">
                    Platform
                  </span>
                ) : user?.tenant?.name ? (
                  <span className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/15">
                    {user.tenant.name}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <nav className="flex gap-1 border-b border-[#E5E7EB] px-3 sm:px-4" aria-label="Account">
          <TabLink to="/app/account/profile" icon={<IconUser className="h-4 w-4" />} label="Profile" />
          <TabLink
            to="/app/account/change-password"
            icon={<IconKey className="h-4 w-4" />}
            label="Password"
          />
        </nav>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 border-b border-[#E5E7EB] pb-5">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A]">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">{description}</p>
          </div>
          {children}
        </section>

        <aside className="space-y-4">
          {aside}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-[#0F172A]">Account details</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <Detail label="Name" value={user?.name ?? '—'} />
              <Detail label="Email" value={user?.email ?? '—'} />
              <Detail label="Role" value={roleLabel} />
              <Detail
                label={platform ? 'Scope' : 'Workspace'}
                value={platform ? 'Aureon Platform' : (user?.tenant?.name ?? '—')}
              />
            </dl>
          </div>
        </aside>
      </div>
    </div>
  )
}

function TabLink({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        [
          'relative flex items-center gap-2 px-4 py-3.5 text-sm font-semibold transition',
          isActive
            ? 'text-[#065F46] after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#10B981]'
            : 'text-[#64748B] hover:text-[#0F172A]',
        ].join(' ')
      }
    >
      {icon}
      {label}
    </NavLink>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-[#94A3B8]">{label}</dt>
      <dd className="mt-0.5 break-all font-medium text-[#0F172A]">{value}</dd>
    </div>
  )
}
