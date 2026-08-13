import { useEffect, useMemo, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { IconChevronDown } from '../../components/icons'
import { useAuth } from '../../hooks/useAuth'
import {
  findActiveNav,
  filterNavSections,
  isNavBranch,
  type NavBranch,
  type NavLeaf,
  type NavSection,
} from '../navigation'

type Props = {
  collapsed: boolean
  onNavigate?: () => void
}

export default function SidebarNav({ collapsed, onNavigate }: Props) {
  const { user } = useAuth()
  const location = useLocation()
  const sections = useMemo(() => filterNavSections(user), [user])
  const active = useMemo(
    () => findActiveNav(location.pathname, sections),
    [location.pathname, sections],
  )

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({})
  const [openBranches, setOpenBranches] = useState<Record<string, boolean>>({})

  useEffect(() => {
    setOpenSections((prev) => {
      const next = { ...prev }
      for (const section of sections) {
        if (next[section.id] === undefined) next[section.id] = true
      }
      return next
    })
  }, [sections])

  useEffect(() => {
    if (!active) return
    setOpenSections((prev) => ({ ...prev, [active.sectionId]: true }))
    if (active.branchId) {
      setOpenBranches((prev) => ({ ...prev, [active.branchId as string]: true }))
    }
  }, [active])

  if (!sections.length) {
    return (
      <nav className="flex-1 px-3 py-4 text-sm text-white/50" aria-label="Main">
        No menus available for this role.
      </nav>
    )
  }

  if (collapsed) {
    return (
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-4" aria-label="Main">
        {sections.flatMap((section) =>
          section.items.flatMap((item) => {
            if (isNavBranch(item)) {
              return item.children.map((leaf) => (
                <LeafLink
                  key={leaf.id}
                  item={leaf}
                  active={active?.leafId === leaf.id}
                  collapsed
                  onNavigate={onNavigate}
                />
              ))
            }
            return [
              <LeafLink
                key={item.id}
                item={item}
                active={active?.leafId === item.id}
                collapsed
                onNavigate={onNavigate}
              />,
            ]
          }),
        )}
      </nav>
    )
  }

  return (
    <nav className="flex-1 space-y-2 overflow-y-auto px-3 pb-4" aria-label="Main">
      {sections.map((section: NavSection) => {
        const sectionOpen = openSections[section.id] !== false

        return (
          <div key={section.id}>
            <button
              type="button"
              onClick={() =>
                setOpenSections((prev) => ({ ...prev, [section.id]: !sectionOpen }))
              }
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-white/40 transition hover:text-white/70"
              aria-expanded={sectionOpen}
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                {section.title}
              </span>
              <IconChevronDown
                className={`h-3.5 w-3.5 transition ${sectionOpen ? 'rotate-0' : '-rotate-90'}`}
              />
            </button>

            {sectionOpen ? (
              <div className="mt-1 space-y-0.5">
                {section.items.map((item) =>
                  isNavBranch(item) ? (
                    <BranchBlock
                      key={item.id}
                      branch={item}
                      open={Boolean(openBranches[item.id] ?? active?.branchId === item.id)}
                      containsActive={active?.branchId === item.id}
                      activeLeafId={active?.leafId}
                      onToggle={() =>
                        setOpenBranches((prev) => ({
                          ...prev,
                          [item.id]: !(prev[item.id] ?? active?.branchId === item.id),
                        }))
                      }
                      onNavigate={onNavigate}
                    />
                  ) : (
                    <LeafLink
                      key={item.id}
                      item={item}
                      active={active?.leafId === item.id}
                      onNavigate={onNavigate}
                    />
                  ),
                )}
              </div>
            ) : null}
          </div>
        )
      })}
    </nav>
  )
}

function BranchBlock({
  branch,
  open,
  containsActive,
  activeLeafId,
  onToggle,
  onNavigate,
}: {
  branch: NavBranch
  open: boolean
  containsActive: boolean
  activeLeafId?: string
  onToggle: () => void
  onNavigate?: () => void
}) {
  const Icon = branch.icon

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className={[
          'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition',
          containsActive
            ? 'font-medium text-white'
            : 'text-white/65 hover:bg-white/5 hover:text-white',
        ].join(' ')}
        aria-expanded={open}
      >
        <Icon
          className={[
            'h-[18px] w-[18px] shrink-0',
            containsActive ? 'text-[#34D399]' : 'opacity-90',
          ].join(' ')}
        />
        <span className="flex-1 truncate text-left">{branch.label}</span>
        <IconChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-0' : '-rotate-90'}`} />
      </button>

      {open ? (
        <div className="relative ml-4 mt-0.5 space-y-0.5 border-l border-white/10 pl-3">
          {branch.children.map((child) => (
            <LeafLink
              key={child.id}
              item={child}
              active={activeLeafId === child.id}
              nested
              onNavigate={onNavigate}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

function LeafLink({
  item,
  active,
  collapsed = false,
  nested = false,
  onNavigate,
}: {
  item: NavLeaf
  active: boolean
  collapsed?: boolean
  nested?: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.to}
      end
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-current={active ? 'page' : undefined}
      className={() =>
        [
          'relative flex items-center gap-3 rounded-lg text-sm transition',
          collapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5',
          nested ? 'py-2' : '',
          active
            ? 'bg-[#064E3B] font-semibold text-white shadow-[inset_3px_0_0_0_#10B981]'
            : 'text-white/65 hover:bg-white/5 hover:text-white',
        ].join(' ')
      }
    >
      <Icon className={`shrink-0 ${nested ? 'h-4 w-4' : 'h-[18px] w-[18px]'}`} />
      {!collapsed ? (
        <>
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge && !active ? (
            <span className="rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-semibold text-white">
              {item.badge}
            </span>
          ) : null}
        </>
      ) : null}
    </NavLink>
  )
}
