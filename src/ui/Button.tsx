import type { ButtonHTMLAttributes } from 'react'
import { IcArrowRight as ArrowRight } from './icons'
import s from './Button.module.css'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  color?: 'pink' | 'yellow' | 'blue' | 'purple'
  size?: 'lg' | 'sm'
  arrow?: boolean
}

export function Button({ color = 'pink', size = 'lg', arrow, className, children, ...rest }: Props) {
  return (
    <button
      className={`${s.btn} ${s[size]} ${className ?? ''}`}
      style={{ background: `var(--${color})` }}
      {...rest}
    >
      {children}
      {arrow && <ArrowRight size={16} strokeWidth={2.2} />}
    </button>
  )
}
