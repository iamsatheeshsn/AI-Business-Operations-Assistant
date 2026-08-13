import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'dangerSoft'
  | 'ghost'
  | 'onDark'
  | 'onDarkSolid'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary:
    'bg-[#065F46] text-white hover:bg-[#047857] border border-transparent shadow-sm [&_svg]:text-white',
  secondary:
    'bg-white text-[#334155] border border-[#E5E7EB] hover:bg-[#F8FAFC] shadow-sm [&_svg]:text-[#065F46]',
  danger:
    'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent shadow-sm [&_svg]:text-white',
  dangerSoft:
    'bg-white text-[#B91C1C] border border-[#FECACA] hover:bg-[#FEF2F2] shadow-sm [&_svg]:text-[#B91C1C]',
  ghost: 'bg-transparent text-[#64748B] border border-transparent hover:bg-[#F3F4F6]',
  /** Secondary control on dark/hero backgrounds */
  onDark:
    'bg-white/10 text-white border border-white/20 hover:bg-white/15 shadow-none [&_svg]:text-white',
  /** Solid light control on dark/hero backgrounds */
  onDarkSolid:
    'bg-white text-[#0F172A] border border-transparent hover:bg-[#F8FAFC] shadow-sm [&_svg]:text-[#065F46]',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 min-h-9 px-3 text-xs leading-none',
  md: 'h-10 min-h-10 px-4 text-sm leading-none',
  lg: 'h-11 min-h-11 px-5 text-sm leading-none',
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  fullWidth?: boolean
  children: ReactNode
}

export default function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={[
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold transition',
        'disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </button>
  )
}
