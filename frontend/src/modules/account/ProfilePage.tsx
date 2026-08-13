import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { updateProfile } from '../../services/auth'
import { apiErrorMessage, apiFieldErrors } from '../../services/apiError'
import { TextInput, requiredMessage } from '../../components/ui/FormField'
import Button from '../../components/ui/Button'
import { useFeedback } from '../../hooks/useFeedback'
import AccountShell from './AccountShell'
import { isPlatformOnlyUser } from '../../app/navigation'

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const { success } = useFeedback()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setName(user?.name ?? '')
    setEmail(user?.email ?? '')
  }, [user?.id, user?.name, user?.email])

  const dirty =
    name.trim() !== (user?.name ?? '').trim() || email.trim() !== (user?.email ?? '').trim()

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!name.trim()) nextErrors.name = requiredMessage('Full name')
    if (!email.trim()) nextErrors.email = requiredMessage('Email address')
    else if (!isValidEmail(email.trim())) nextErrors.email = 'Enter a valid email address.'
    setErrors(nextErrors)
    setFormError('')
    if (Object.keys(nextErrors).length) return
    if (!dirty) {
      success({ title: 'No changes', message: 'Your profile is already up to date.' })
      return
    }

    setBusy(true)
    try {
      const data = await updateProfile({ name: name.trim(), email: email.trim() })
      setUser(data.user)
      setErrors({})
      success({ title: 'Profile updated', message: 'Your profile details were saved successfully.' })
    } catch (err) {
      const fieldErrors = apiFieldErrors(err)
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors)
      else setFormError(apiErrorMessage(err, 'Unable to update profile. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  function onReset() {
    setName(user?.name ?? '')
    setEmail(user?.email ?? '')
    setErrors({})
    setFormError('')
  }

  const platform = isPlatformOnlyUser(user)

  return (
    <AccountShell
      title="Profile information"
      description="Update the name and email used across Aureon. These details appear in your workspace and audit trail."
      aside={
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Tips</h3>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#64748B]">
            <li>Use your work email so teammates can recognize you.</li>
            <li>Email must be unique across the platform.</li>
            <li>
              Need a new password?{' '}
              <Link to="/app/account/change-password" className="font-semibold text-[#059669] hover:underline">
                Change password
              </Link>
            </li>
            {!platform && user?.tenant ? (
              <li>
                Workspace timezone: <span className="font-medium text-[#334155]">{user.tenant.timezone}</span>
              </li>
            ) : null}
          </ul>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="grid gap-1" noValidate>
        {formError ? (
          <div className="mb-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#B91C1C]">
            {formError}
          </div>
        ) : null}

        <TextInput
          label="Full name"
          required
          autoComplete="name"
          value={name}
          error={errors.name}
          hint="Shown in the header and activity logs."
          onChange={(e) => setName(e.target.value)}
        />
        <TextInput
          label="Email address"
          required
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          hint="Used for sign-in and account recovery."
          onChange={(e) => setEmail(e.target.value)}
        />

        <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-5">
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </Button>
          <Button type="button" variant="secondary" disabled={busy || !dirty} onClick={onReset}>
            Reset
          </Button>
          {!dirty ? (
            <span className="text-xs text-[#94A3B8]">No unsaved changes</span>
          ) : (
            <span className="text-xs font-medium text-[#059669]">Unsaved changes</span>
          )}
        </div>
      </form>
    </AccountShell>
  )
}
