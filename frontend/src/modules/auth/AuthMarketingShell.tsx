import { useEffect, useState, type ReactNode } from 'react'
import {
  AureonWordmark,
  BrandMark,
  IconBot,
  IconCheck,
  IconLightning,
  IconMoon,
  IconShield,
  IconSun,
  IconUsers,
} from '../../components/icons'

export default function AuthMarketingShell({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('auth-dark', dark)
    return () => document.documentElement.classList.remove('auth-dark')
  }, [dark])

  return (
    <div className="auth-page relative min-h-svh overflow-hidden bg-[#F7F8FA] text-[#0F172A]">
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 opacity-70"
        style={{
          background:
            'radial-gradient(ellipse at bottom left, #A7F3D0 0%, transparent 55%), radial-gradient(ellipse at bottom, #6EE7B7 0%, transparent 45%)',
        }}
      />
      <div className="relative mx-auto grid min-h-svh max-w-[1400px] lg:grid-cols-2">
        <aside className="relative hidden flex-col justify-between px-10 py-10 lg:flex xl:px-14">
          <div className="flex items-center gap-3">
            <BrandMark className="h-10 w-10" />
            <AureonWordmark />
          </div>

          <div className="mt-10 max-w-xl">
            <h1 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
              Your Intelligent Partner for{' '}
              <span className="relative inline-block text-[#10B981]">
                Smarter
                <span className="absolute -bottom-1 left-0 h-1 w-full rounded-full bg-[#34D399]" />
              </span>{' '}
              Operations.
            </h1>

            <div className="mt-8 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
              <div className="flex min-h-[210px]">
                <div className="flex w-14 flex-col items-center gap-3 bg-[#064E3B] py-4">
                  {['home', 'chart', 'list', 'users', 'gear'].map((id, index) => (
                    <div
                      key={id}
                      className={`grid h-8 w-8 place-items-center rounded-md ${
                        index === 0 ? 'bg-[#0B7A57] text-white' : 'text-white/70'
                      }`}
                    >
                      <span className="text-xs font-semibold">{index + 1}</span>
                    </div>
                  ))}
                </div>
                <div className="flex-1 space-y-3 p-4">
                  <div className="text-sm font-semibold text-[#0F172A]">Overview</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#E2E8F0] p-3">
                      <div className="text-[11px] text-[#64748B]">Operations Score</div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="grid h-10 w-10 place-items-center rounded-full border-4 border-[#10B981] text-xs font-bold text-[#065F46]">
                          92%
                        </div>
                        <div className="text-xs text-[#64748B]">Healthy</div>
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] p-3">
                      <div className="text-[11px] text-[#64748B]">Tasks Automated</div>
                      <div className="mt-2 text-2xl font-bold text-[#0F172A]">1,248</div>
                    </div>
                  </div>
                  <svg viewBox="0 0 280 70" className="h-16 w-full">
                    <defs>
                      <linearGradient id="perf" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 50 C40 45, 60 20, 100 28 C140 36, 160 12, 200 18 C240 24, 250 35, 280 22 L280 70 L0 70 Z"
                      fill="url(#perf)"
                    />
                    <path
                      d="M0 50 C40 45, 60 20, 100 28 C140 36, 160 12, 200 18 C240 24, 250 35, 280 22"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2.5"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <ul className="mt-8 space-y-4">
              {[
                {
                  icon: <IconBot className="h-4 w-4" />,
                  title: 'AI-Powered Insights',
                  desc: 'Get actionable recommendations from your business data.',
                },
                {
                  icon: <IconLightning className="h-4 w-4" />,
                  title: 'Smart Automation',
                  desc: 'Automate repetitive workflows and save hours every week.',
                },
                {
                  icon: <IconUsers className="h-4 w-4" />,
                  title: 'Team Collaboration',
                  desc: 'Keep everyone aligned with shared tasks and approvals.',
                },
                {
                  icon: <IconShield className="h-4 w-4" />,
                  title: 'Enterprise Security',
                  desc: 'Bank-grade encryption and role-based access control.',
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#D1FAE5] text-[#065F46]">
                    {item.icon}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{item.title}</div>
                    <div className="text-sm text-[#64748B]">{item.desc}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="h-6" />
        </aside>

        <section className="relative flex flex-col px-5 py-6 sm:px-8 lg:px-10">
          <div className="mb-4 flex items-center justify-end gap-3">
            <div className="hidden h-8 w-8 grid-cols-3 gap-0.5 opacity-30 sm:grid">
              {Array.from({ length: 9 }).map((_, i) => (
                <span key={i} className="h-1.5 w-1.5 rounded-full bg-[#94A3B8]" />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDark((v) => !v)}
              className="grid h-9 w-9 place-items-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] shadow-sm"
              aria-label="Toggle theme"
            >
              {dark ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center pb-8">
            {children}

            <div className="mt-10 text-center">
              <div className="inline-flex items-center gap-2 text-sm text-[#64748B]">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-[#D1FAE5] text-[#065F46]">
                  <IconCheck className="h-3 w-3" />
                </span>
                Trusted by businesses worldwide
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold tracking-wide text-[#94A3B8]">
                {['Acme Corp', 'NextGen', 'Startify', 'PeakRise'].map((name) => (
                  <span key={name}>{name}</span>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
