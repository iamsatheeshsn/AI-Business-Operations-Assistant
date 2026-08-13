import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

type Common = {
  label: string
  required?: boolean
  error?: string
  hint?: string
  className?: string
  children?: ReactNode
}

/**
 * Reserved error/hint slot keeps form rows aligned when validation messages appear.
 * Mandatory fields show a red asterisk next to the label.
 */
export function FieldShell({ label, required, error, hint, className = '', children }: Common) {
  return (
    <label className={`block text-left ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">
        {label}
        {required ? (
          <span className="ml-0.5 text-[#DC2626]" aria-hidden="true">
            *
          </span>
        ) : null}
      </span>
      {children}
      <div
        className="mt-1 min-h-[1.25rem] text-xs leading-5"
        role={error ? 'alert' : undefined}
        aria-live={error ? 'polite' : undefined}
      >
        {error ? (
          <span className="text-[#DC2626]">{error}</span>
        ) : hint ? (
          <span className="text-[#94A3B8]">{hint}</span>
        ) : (
          <span className="invisible select-none" aria-hidden="true">
            .
          </span>
        )}
      </div>
    </label>
  )
}

/** Form-level API/error banner with reserved height so layout does not jump. */
export function FormBanner({ message }: { message?: string }) {
  return (
    <div
      className="min-h-[1.25rem] text-sm leading-5 text-[#B91C1C]"
      role={message ? 'alert' : undefined}
      aria-live={message ? 'polite' : undefined}
    >
      {message ? message : <span className="invisible select-none" aria-hidden="true">.</span>}
    </div>
  )
}

type InputProps = Common & InputHTMLAttributes<HTMLInputElement>

export function FieldInput({
  label,
  required,
  error,
  hint,
  className = '',
  ...inputProps
}: InputProps) {
  return (
    <FieldShell label={label} required={required} error={error} hint={hint} className={className}>
      <input
        className={`ui-input ${error ? 'ui-input-error' : ''}`}
        required={required}
        aria-invalid={Boolean(error)}
        aria-required={required || undefined}
        {...inputProps}
      />
    </FieldShell>
  )
}

type SelectProps = Common & SelectHTMLAttributes<HTMLSelectElement>

export function FieldSelect({
  label,
  required,
  error,
  hint,
  className = '',
  children,
  ...selectProps
}: SelectProps) {
  return (
    <FieldShell label={label} required={required} error={error} hint={hint} className={className}>
      <select
        className={`ui-input ${error ? 'ui-input-error' : ''}`}
        required={required}
        aria-invalid={Boolean(error)}
        aria-required={required || undefined}
        {...selectProps}
      >
        {children}
      </select>
    </FieldShell>
  )
}

type TextareaProps = Common & TextareaHTMLAttributes<HTMLTextAreaElement>

export function FieldTextarea({
  label,
  required,
  error,
  hint,
  className = '',
  ...textareaProps
}: TextareaProps) {
  return (
    <FieldShell label={label} required={required} error={error} hint={hint} className={className}>
      <textarea
        className={`ui-input min-h-[96px] resize-y ${error ? 'ui-input-error' : ''}`}
        required={required}
        aria-invalid={Boolean(error)}
        aria-required={required || undefined}
        {...textareaProps}
      />
    </FieldShell>
  )
}

export function requiredMessage(label: string) {
  return `${label} is required.`
}

export function emailMessage(label = 'Email') {
  return `Enter a valid ${label.toLowerCase()}.`
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(value: string) {
  return EMAIL_RE.test(value.trim())
}

/** Aliases used across existing pages */
export { FieldInput as TextInput, FieldSelect as TextSelect, FieldTextarea as TextTextarea }
