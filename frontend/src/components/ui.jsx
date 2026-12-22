import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border border-line bg-surface text-ink hover:bg-surface-2',
  ghost: 'text-ink hover:bg-surface-2',
  danger: 'bg-loss text-on-loss hover:opacity-90',
}

export function Button({ variant = 'primary', loading = false, className = '', children, disabled, type = 'button', ...rest }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function Card({ as: Tag = 'section', className = '', children, ...rest }) {
  return (
    <Tag className={`rounded-2xl border border-line bg-surface p-4 shadow-card md:p-6 ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

const TONES = { neutral: 'text-ink', profit: 'text-profit', loss: 'text-loss' }

export function StatTile({ label, value, hint, tone = 'neutral', icon: Icon }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted">{label}</p>
        {Icon && (
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-on-primary-soft">
            <Icon className="size-5" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className={`mt-2 text-2xl font-bold tracking-tight md:text-3xl ${TONES[tone]}`}>{value}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  )
}

const BADGES = {
  neutral: 'bg-surface-2 text-muted',
  success: 'bg-primary-soft text-on-primary-soft',
  danger: 'bg-loss-soft text-on-loss-soft',
  warning: 'bg-warn-soft text-on-warn-soft',
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${BADGES[tone]}`}>{children}</span>
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-10 text-center">
      {Icon && (
        <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-on-primary-soft">
          <Icon className="size-6" aria-hidden="true" />
        </span>
      )}
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <p className="mt-1 max-w-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-surface-2 ${className}`} />
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {actions}
    </div>
  )
}

export function ErrorNotice({ children }) {
  return (
    <p role="alert" className="rounded-xl bg-loss-soft px-4 py-3 text-sm font-medium text-on-loss-soft">
      {children}
    </p>
  )
}

export function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 font-bold tracking-tight ${className}`}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-on-primary">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 17l6-6 4 4 8-8" />
          <path d="M15 7h6v6" />
        </svg>
      </span>
      <span className="text-xl">Reselly</span>
    </span>
  )
}
