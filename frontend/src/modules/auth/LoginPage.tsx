import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { homePathFor } from '../../app/homePath'
import {
  HexLogo,
  IconArrowRight,
  IconEye,
  IconEyeOff,
  IconLock,
  IconMail,
} from '../../components/icons'
import AuthMarketingShell from './AuthMarketingShell'
import { FieldShell, requiredMessage } from '../../components/ui/FormField'
import Button from '../../components/ui/Button'

export default function LoginPage() {
  const { user, login, loading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('owner@demo.local')
  const [password, setPassword] = useState('password')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to={homePathFor(user)} replace />
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!email.trim()) nextErrors.email = requiredMessage('Email address')
    if (!password) nextErrors.password = requiredMessage('Password')
    setErrors(nextErrors)
    setFormError('')
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const nextUser = await login(email, password)
      navigate(homePathFor(nextUser))
    } catch {
      setFormError('Invalid credentials. Try the demo owner account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthMarketingShell>
      <div className="w-full max-w-[420px] rounded-2xl border border-[#E2E8F0] bg-white px-7 py-8 shadow-xl sm:px-9">
        <div className="flex flex-col items-center text-center">
          <HexLogo className="h-14 w-14" />
          <h2 className="mt-5 text-2xl font-bold tracking-tight text-[#0F172A]">Welcome Back!</h2>
          <p className="mt-1.5 text-sm text-[#64748B]">Sign in to continue to your account</p>
        </div>

        <form onSubmit={onSubmit} className="mt-7 space-y-1" noValidate>
          <FieldShell label="Email Address" required error={errors.email}>
            <div className="relative">
              <IconMail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                className={`auth-field ${errors.email ? 'ui-input-error' : ''}`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>
          </FieldShell>

          <FieldShell label="Password" required error={errors.password}>
            <div className="relative">
              <IconLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                className={`auth-field auth-field-password ${errors.password ? 'ui-input-error' : ''}`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
              </button>
            </div>
          </FieldShell>

          <div className="min-h-[1.25rem] text-sm text-[#B91C1C]">{formError || null}</div>

          <Button type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign In'}
            {!submitting ? <IconArrowRight className="h-4 w-4" /> : null}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[#64748B]">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-[#10B981] hover:underline">
            Sign up
          </Link>
        </p>
        <p className="mt-3 text-center text-xs text-[#94A3B8]">Demo: owner@demo.local / password</p>
      </div>

      <style>{`
        .auth-field {
          width: 100%;
          height: 2.5rem;
          border: 1px solid #E2E8F0;
          border-radius: 0.5rem;
          padding: 0 0.9rem 0 2.4rem;
          background: #fff;
          color: #0F172A;
          outline: none;
        }
        .auth-field:focus {
          border-color: #10B981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
        }
        .auth-field-password {
          padding-right: 2.6rem;
        }
      `}</style>
    </AuthMarketingShell>
  )
}
