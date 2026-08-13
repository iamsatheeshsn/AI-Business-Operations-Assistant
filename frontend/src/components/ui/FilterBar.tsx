import type { ReactNode } from 'react'
import { IconSearch } from '../icons'

type FilterBarProps = {
  children?: ReactNode
  className?: string
}

/** Horizontal toolbar: search + filters/chips, consistently aligned. */
export function FilterBar({ children, className = '' }: FilterBarProps) {
  return (
    <div className={`ui-filter-bar ${className}`.trim()}>
      {children}
    </div>
  )
}

type SearchFieldProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  'aria-label'?: string
  className?: string
}

export function SearchField({
  value,
  onChange,
  placeholder = 'Search…',
  'aria-label': ariaLabel = 'Search',
  className = '',
}: SearchFieldProps) {
  return (
    <label className={`ui-search-field ${className}`.trim()}>
      <IconSearch className="ui-search-field__icon" aria-hidden />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="ui-input ui-search-field__input"
        aria-label={ariaLabel}
      />
    </label>
  )
}

type FilterSelectProps = {
  value: string
  onChange: (value: string) => void
  'aria-label'?: string
  children: ReactNode
  className?: string
  disabled?: boolean
}

export function FilterSelect({
  value,
  onChange,
  'aria-label': ariaLabel,
  children,
  className = '',
  disabled = false,
}: FilterSelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`ui-input ui-filter-select ${className}`.trim()}
      aria-label={ariaLabel}
      disabled={disabled}
    >
      {children}
    </select>
  )
}
