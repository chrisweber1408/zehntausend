import type { ButtonHTMLAttributes, ReactNode } from 'react'

export const ACCENTS = [
  { dot: 'bg-sky-400', bar: 'bg-sky-400', ghost: 'bg-sky-400/35', text: 'text-sky-300', ring: 'ring-sky-400', glow: 'shadow-sky-500/30' },
  { dot: 'bg-amber-400', bar: 'bg-amber-400', ghost: 'bg-amber-400/35', text: 'text-amber-300', ring: 'ring-amber-400', glow: 'shadow-amber-500/30' },
  { dot: 'bg-fuchsia-400', bar: 'bg-fuchsia-400', ghost: 'bg-fuchsia-400/35', text: 'text-fuchsia-300', ring: 'ring-fuchsia-400', glow: 'shadow-fuchsia-500/30' },
  { dot: 'bg-lime-400', bar: 'bg-lime-400', ghost: 'bg-lime-400/35', text: 'text-lime-300', ring: 'ring-lime-400', glow: 'shadow-lime-500/30' },
] as const

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

type Variant = 'primary' | 'danger' | 'neutral' | 'ghost' | 'warn'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-emerald-500 text-emerald-950 hover:bg-emerald-400 disabled:bg-emerald-900/50 disabled:text-emerald-200/40',
  danger: 'bg-rose-600 text-white hover:bg-rose-500 disabled:bg-rose-900/50 disabled:text-rose-200/40',
  neutral: 'bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700 disabled:opacity-40',
  ghost: 'bg-transparent text-slate-300 hover:bg-slate-800 border border-slate-700 disabled:opacity-40',
  warn: 'bg-amber-400 text-amber-950 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500',
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  children: ReactNode
}

export function Btn({ variant = 'neutral', className, children, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[0.97] disabled:active:scale-100',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Modal({ children, onClose, wide }: { children: ReactNode; onClose?: () => void; wide?: boolean }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={cx(
          'flex max-h-full w-full flex-col overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl',
          wide ? 'max-w-3xl' : 'max-w-lg',
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
