import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { changePassword } from '../../services/auth'
import { apiErrorMessage, apiFieldErrors } from '../../services/apiError'
import { FieldShell, requiredMessage } from '../../components/ui/FormField'
import Button from '../../components/ui/Button'
import { useFeedback } from '../../hooks/useFeedback'
import AccountShell from './AccountShell'
import { IconEye, IconEyeOff } from '../../components/icons'

type Visibility = {
  current: boolean
  next: boolean
  confirm: boolean
}

function passwordScore(password: string) {
  let score = 0
  if (password.length >= 8) score += 1
  if (password.length >= 12) score += 1
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1
  return Math.min(score, 4)
}

const STRENGTH_LABELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'] as const
const STRENGTH_COLORS = ['#DC2626', '#EA580C', '#CA8A04', '#059669', '#047857'] as const

export default function ChangePasswordPage() {
  const { success } = useFeedback()
  const [form, setForm] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState<Visibility>({
    current: false,
    next: false,
    confirm: false,
  })

  const score = useMemo(() => passwordScore(form.password), [form.password])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!form.current_password) nextErrors.current_password = requiredMessage('Current password')
    if (!form.password) nextErrors.password = requiredMessage('New password')
    else if (form.password.length < 8) nextErrors.password = 'Password must be at least 8 characters.'
    else if (form.password === form.current_password) {
      nextErrors.password = 'New password must be different from the current password.'
    }
    if (!form.password_confirmation) {
      nextErrors.password_confirmation = requiredMessage('Confirm password')
    } else if (form.password !== form.password_confirmation) {
      nextErrors.password_confirmation = 'Passwords do not match.'
    }
    setErrors(nextErrors)
    setFormError('')
    if (Object.keys(nextErrors).length) return

    setBusy(true)
    try {
      await changePassword(form)
      setForm({ current_password: '', password: '', password_confirmation: '' })
      setErrors({})
      setShow({ current: false, next: false, confirm: false })
      success({ title: 'Password changed', message: 'Your password was updated successfully.' })
    } catch (err) {
      const fieldErrors = apiFieldErrors(err)
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors)
      else {
        setFormError(
          apiErrorMessage(err, 'Current password is incorrect or the new password is invalid.'),
        )
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <AccountShell
      title="Change password"
      description="Choose a strong password you do not reuse elsewhere. You will stay signed in after updating."
      aside={
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Password checklist</h3>
          <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
            <Check ok={form.password.length >= 8} label="At least 8 characters" />
            <Check
              ok={/[a-z]/.test(form.password) && /[A-Z]/.test(form.password)}
              label="Upper and lowercase letters"
            />
            <Check ok={/\d/.test(form.password)} label="At least one number" />
            <Check ok={/[^A-Za-z0-9]/.test(form.password)} label="A symbol (recommended)" />
            <Check
              ok={
                form.password.length > 0 &&
                form.password_confirmation.length > 0 &&
                form.password === form.password_confirmation
              }
              label="Confirmation matches"
            />
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-[#94A3B8]">
            Back to{' '}
            <Link to="/app/account/profile" className="font-semibold text-[#059669] hover:underline">
              profile settings
            </Link>
            .
          </p>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="grid gap-1" noValidate>
        {formError ? (
          <div className="mb-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#B91C1C]">
            {formError}
          </div>
        ) : null}

        <PasswordField
          label="Current password"
          required
          autoComplete="current-password"
          value={form.current_password}
          error={errors.current_password}
          visible={show.current}
          onToggle={() => setShow((prev) => ({ ...prev, current: !prev.current }))}
          onChange={(value) => setForm((prev) => ({ ...prev, current_password: value }))}
        />

        <PasswordField
          label="New password"
          required
          autoComplete="new-password"
          value={form.password}
          error={errors.password}
          hint="Minimum 8 characters. Mix letters, numbers, and symbols."
          visible={show.next}
          onToggle={() => setShow((prev) => ({ ...prev, next: !prev.next }))}
          onChange={(value) => setForm((prev) => ({ ...prev, password: value }))}
        />

        {form.password ? (
          <div className="-mt-1 mb-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Strength</span>
              <span className="font-semibold" style={{ color: STRENGTH_COLORS[score] }}>
                {STRENGTH_LABELS[score]}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-1.5 rounded-full bg-[#E5E7EB]"
                  style={{
                    backgroundColor: index < score ? STRENGTH_COLORS[score] : undefined,
                  }}
                />
              ))}
            </div>
          </div>
        ) : null}

        <PasswordField
          label="Confirm new password"
          required
          autoComplete="new-password"
          value={form.password_confirmation}
          error={errors.password_confirmation}
          visible={show.confirm}
          onToggle={() => setShow((prev) => ({ ...prev, confirm: !prev.confirm }))}
          onChange={(value) => setForm((prev) => ({ ...prev, password_confirmation: value }))}
        />

        <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-5">
          <Button type="submit" disabled={busy}>
            {busy ? 'Updating…' : 'Update password'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setForm({ current_password: '', password: '', password_confirmation: '' })
              setErrors({})
              setFormError('')
            }}
          >
            Clear
          </Button>
        </div>
      </form>
    </AccountShell>
  )
}

function PasswordField({
  label,
  required,
  value,
  error,
  hint,
  visible,
  autoComplete,
  onToggle,
  onChange,
}: {
  label: string
  required?: boolean
  value: string
  error?: string
  hint?: string
  visible: boolean
  autoComplete?: string
  onToggle: () => void
  onChange: (value: string) => void
}) {
  return (
    <FieldShell label={label} required={required} error={error} hint={hint}>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          className={`ui-input pr-11 ${error ? 'ui-input-error' : ''}`}
          required={required}
          autoComplete={autoComplete}
          value={value}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#475569]"
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        >
          {visible ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
        </button>
      </div>
    </FieldShell>
  )
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-start gap-2">
      <span
        className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold ${
          ok ? 'bg-[#D1FAE5] text-[#065F46]' : 'bg-[#E2E8F0] text-[#94A3B8]'
        }`}
      >
        {ok ? '✓' : ''}
      </span>
      <span className={ok ? 'text-[#334155]' : undefined}>{label}</span>
    </li>
  )
}
