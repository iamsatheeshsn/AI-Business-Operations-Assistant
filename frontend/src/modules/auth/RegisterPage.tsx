import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { homePathFor } from '../../app/homePath'
import { HexLogo, IconArrowRight } from '../../components/icons'
import AuthMarketingShell from './AuthMarketingShell'
import { TextInput, requiredMessage } from '../../components/ui/FormField'
import Button from '../../components/ui/Button'

export default function RegisterPage() {
  const { user, register, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    company_name: '',
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to={homePathFor(user)} replace />
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!form.company_name.trim()) nextErrors.company_name = requiredMessage('Company name')
    if (!form.name.trim()) nextErrors.name = requiredMessage('Your name')
    if (!form.email.trim()) nextErrors.email = requiredMessage('Work email')
    if (!form.password) nextErrors.password = requiredMessage('Password')
    else if (form.password.length < 8) nextErrors.password = 'Password must be at least 8 characters.'
    if (!form.password_confirmation) {
      nextErrors.password_confirmation = requiredMessage('Confirm password')
    } else if (form.password !== form.password_confirmation) {
      nextErrors.password_confirmation = 'Passwords do not match.'
    }
    setErrors(nextErrors)
    setFormError('')
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const nextUser = await register(form)
      navigate(homePathFor(nextUser))
    } catch {
      setFormError('Could not create tenant. Check the form and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthMarketingShell>
      <div className="w-full max-w-[420px] rounded-2xl border border-[#E2E8F0] bg-white px-7 py-8 shadow-xl sm:px-9">
        <div className="flex flex-col items-center text-center">
          <HexLogo className="h-14 w-14" />
          <h2 className="mt-5 text-2xl font-bold tracking-tight text-[#0F172A]">Create workspace</h2>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Start your tenant with Owner access and a Starter trial.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-7 grid gap-0" noValidate>
          <TextInput
            label="Company name"
            required
            value={form.company_name}
            error={errors.company_name}
            onChange={(e) => setForm((prev) => ({ ...prev, company_name: e.target.value }))}
          />
          <TextInput
            label="Your name"
            required
            value={form.name}
            error={errors.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          />
          <TextInput
            label="Work email"
            required
            type="email"
            value={form.email}
            error={errors.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
          />
          <TextInput
            label="Password"
            required
            type="password"
            value={form.password}
            error={errors.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
          />
          <TextInput
            label="Confirm password"
            required
            type="password"
            value={form.password_confirmation}
            error={errors.password_confirmation}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, password_confirmation: e.target.value }))
            }
          />

          <div className="min-h-[1.25rem] text-sm text-[#B91C1C]">{formError || null}</div>

          <Button type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create workspace'}
            {!submitting ? <IconArrowRight className="h-4 w-4" /> : null}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[#64748B]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#10B981] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthMarketingShell>
  )
}
