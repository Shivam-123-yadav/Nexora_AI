import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { clsx } from 'clsx'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
  iconRight?: ReactNode
}

const variants = {
  primary:
    'bg-nova text-white hover:bg-nova-dim shadow-[0_0_0_1px_#7c5cfc4d,0_8px_24px_-8px_#7c5cfc80] hover:shadow-[0_0_0_1px_#7c5cfc80,0_10px_30px_-6px_#7c5cfca6]',
  secondary: 'bg-surface-2 text-text hover:bg-[#252637] border border-border',
  ghost: 'bg-transparent text-text-muted hover:text-text hover:bg-white/5',
  outline: 'bg-transparent text-text border border-border hover:border-nova/60 hover:text-white',
}

const sizes = {
  sm: 'text-sm px-3 py-1.5 rounded-lg gap-1.5',
  md: 'text-sm px-4 py-2.5 rounded-xl gap-2',
  lg: 'text-base px-6 py-3.5 rounded-xl gap-2.5',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nova',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {icon}
      {children}
      {iconRight}
    </button>
  )
}
